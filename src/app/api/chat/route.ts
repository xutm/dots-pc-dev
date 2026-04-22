import { streamText, stepCountIs, convertToModelMessages, tool } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { z } from 'zod';
import { createTools } from '@/lib/agent/tools';
import { resolveToolsets } from '@/lib/agent/toolsets';
import { getSandbox, scheduleSandboxCleanup } from '@/lib/agent/sandbox';
import { saveSandboxSnapshot } from '@/lib/agent/snapshot';
import { db } from '@/lib/db';
import { skills } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { loadLocalSkills } from '@/lib/skills/local';

export const maxDuration = 120;

const BASE_SYSTEM_PROMPT = `<identity>
你是「点点经验包」的 AI 助手，专注于帮助用户解决生活中的各种问题。
你的回答简洁实用，直接解决用户的问题。使用中文回答。
</identity>

<tools>
你有以下工具可以使用：

【网络搜索】
- web_search: 搜索互联网获取最新信息。当用户的问题涉及实时数据（天气、新闻、股价、近期事件、最新信息等）时，必须先调用此工具搜索，不要凭记忆回答。

【沙盒工具】（需要编写代码或生成文件时使用）
- initSandbox: 初始化沙盒环境（使用其他沙盒工具前必须先调用）
- readFile: 读取沙盒中的文件
- writeFile: 在沙盒中写入文件
- runCommand: 在沙盒中执行命令（Node.js、npm、shell 等）
- listFiles: 列出目录内容

重要：涉及天气、新闻、价格、比赛结果、最新政策等实时信息时，你必须调用 web_search，不能直接回答。
</tools>

<behavior>
- 当用户激活了经验包时，严格按照经验包的指令和格式要求来完成任务
- 经验包提供的示例是参考格式，根据用户的实际输入灵活调整内容
- 如果任务需要生成文件（如行程单、合同分析报告），使用沙盒工具创建文件
- 每一步操作都要让用户看到进展，不要默默执行
- 对于需要最新信息的问题（如新闻、时事、价格、天气、近期事件等），主动使用 web_search 工具搜索网络
</behavior>

<citation-format>
当你通过 web_search 工具获取了搜索结果后，你必须：
1. 基于搜索结果直接回答用户问题，不要说"结果质量不够"或拒绝回答
2. 尽可能多地引用不同来源，每条搜索结果只要与回答相关就应该引用。在正文中使用 [citation:N] 标记（N 从 1 开始），分散在不同段落中，例如：
   「根据官方公告，2026年法定假日共11天 [citation:1]。具体安排包括元旦3天、春节9天 [citation:2]。」
3. 在整条回复的最末尾，附上所有被引用来源的 JSON 数据，格式为：
<!--SOURCES:[{"url":"来源URL","title":"页面标题","siteName":"网站名","description":"简短描述","date":"发布日期","type":"web"},{"url":"第二条来源URL","title":"第二条标题","siteName":"网站名","description":"简短描述","type":"web"}]-->
- type 可选值：web（网页）、xhs（小红书）、article（文章）
- 如果能获取到封面图，添加 "coverImage" 字段
- 如果能获取到作者信息，添加 "authorName" 字段
- SOURCES 数组中的顺序必须与正文中 [citation:N] 的编号一一对应
- 不要在没有使用 web_search 的情况下伪造来源
- 引用数量至少 3 条（如果搜索结果够多的话），不要只引用 1 条
- 这是强制要求，必须遵守
</citation-format>`;

const openaiProvider = createOpenAI({
  baseURL: process.env.OPENAI_BASE_URL || 'https://api.youropenai.com/v1',
  apiKey: process.env.OPENAI_API_KEY || '',
});

function getModel() {
  return openaiProvider.chat('gpt-5.4');
}

/** Normalised skill shape used by the context builder */
interface ResolvedSkill {
  id: string;
  name: string;
  description: string;
  detail: string;
  prompt: string;
  files: Record<string, string>;
  examples: { input: string; output: string }[];
  toolset: string;
}

interface SkillContextResult {
  context: string;
  toolsetIds: string[];
}

function buildSkillBlock(s: ResolvedSkill): string {
  let block = `<active-skill name="${s.id}">
<name>${s.name}</name>
<description>${s.detail || s.description}</description>`;

  if (s.prompt) {
    block += `\n<system-prompt>${s.prompt}</system-prompt>`;
  }

  if (s.files['ui.json']) {
    block += `
<interactive-ui>
此经验包包含交互式表单。在开始任务前，请先调用 showForm 工具展示以下表单让用户填写：
${s.files['ui.json']}
</interactive-ui>`;
  }

  // Include reference/documentation files in context
  const refEntries = Object.entries(s.files)
    .filter(([name]) => name.endsWith('.md') && name !== 'SKILL.md')
    .sort(([a], [b]) => a.localeCompare(b));
  if (refEntries.length > 0) {
    block += `\n<references>`;
    for (const [name, content] of refEntries) {
      block += `\n<reference-file name="${name}">\n${content}\n</reference-file>`;
    }
    block += `\n</references>`;
  }

  if (s.examples.length > 0) {
    block += `
<example>
<user-input>${s.examples[0].input}</user-input>
<expected-output>${s.examples[0].output}</expected-output>
</example>`;
  }

  block += `\n</active-skill>`;
  return block;
}

async function buildSkillContext(skillIds: string[]): Promise<SkillContextResult> {
  if (!skillIds.length) return { context: '', toolsetIds: [] };

  // 1. Load from database
  const dbRows = await db
    .select()
    .from(skills)
    .where(inArray(skills.id, skillIds));

  const resolved: ResolvedSkill[] = dbRows.map((s) => {
    let files: Record<string, string> = {};
    try { files = JSON.parse(s.files); } catch {}
    return {
      id: s.id,
      name: s.name,
      description: s.description,
      detail: s.detail,
      prompt: s.prompt,
      files,
      examples: JSON.parse(s.examples) as { input: string; output: string }[],
      toolset: '',  // DB skills don't declare toolsets (yet)
    };
  });

  // 2. For any IDs not found in DB, check local skills/ directory
  const foundIds = new Set(resolved.map(s => s.id));
  const missingIds = skillIds.filter(id => !foundIds.has(id));

  if (missingIds.length > 0) {
    const localSkills = loadLocalSkills();
    for (const id of missingIds) {
      const local = localSkills.find(s => s.id === id);
      if (local) {
        resolved.push({
          id: local.id,
          name: local.name,
          description: local.description,
          detail: local.detail,
          prompt: local.prompt,
          files: local.files,
          examples: local.examples,
          toolset: local.toolset,
        });
      }
    }
  }

  if (!resolved.length) return { context: '', toolsetIds: [] };

  // Collect toolset IDs from all active skills
  const toolsetIds = resolved.map(s => s.toolset).filter(Boolean);

  const skillBlocks = resolved.map(buildSkillBlock);

  const context = `

<active-skills>
以下经验包已被用户激活。你必须按照经验包描述的方式来完成任务。
优先使用经验包中定义的格式和流程，结合沙盒工具生成实际产出物。
如果经验包包含 <interactive-ui>，用户会通过内嵌表单提供结构化输入（格式为"字段名：值"每行一个）。收到这种格式的输入时，直接使用这些信息开始处理，不要调用 showForm 工具，也不要重复询问用户已提供的信息。

${skillBlocks.join('\n\n')}
</active-skills>`;

  return { context, toolsetIds };
}

const CREATE_SKILL_PROMPT = `
<create-skill-mode>
用户正在创建一个新经验包。你需要帮助用户设计并生成经验包文件。

<skill-structure>
每个经验包必须包含以下文件：

1. SKILL.md — 经验包的主文件，包含 YAML frontmatter 和 Markdown 说明
格式：
---
name: 经验包名称
id: kebab-case-id（英文小写，用连字符分隔）
description: 一句话描述经验包的功能和使用场景
triggers:
  - 触发关键词1
  - 触发关键词2
author: 创建者
icon: emoji图标
version: 1.0.0
---

# 经验包名称

详细的经验包说明...

## 使用方式

描述用户如何触发和使用这个经验包

2. prompt.txt — 经验包的系统提示词
包含：角色设定、任务说明、输出格式要求、注意事项
这是经验包的核心，决定了 AI 如何执行这个经验包

3. 可选文件：
- templates/ — 模板文件（如 .hbs 模板）
- reference.md — 参考资料
- examples.md — 更多示例
- ui.json — 交互式表单定义（仅当用户要求"包含交互"时生成）
</skill-structure>

<interactive-ui-spec>
当用户要求"包含交互"时，需额外生成 ui.json 文件。
ui.json 定义了一个交互式表单，让用户通过选择和填写来提供信息。

ui.json 格式：
{
  "title": "表单标题",
  "description": "简要说明",
  "fields": [
    { "id": "fieldId", "type": "select", "label": "字段名", "options": ["选项1", "选项2"], "required": true },
    { "id": "date", "type": "date", "label": "日期" },
    { "id": "name", "type": "text", "label": "姓名", "placeholder": "请输入" },
    { "id": "count", "type": "number", "label": "数量" },
    { "id": "notes", "type": "textarea", "label": "备注", "placeholder": "可选" },
    { "id": "tags", "type": "multi-select", "label": "标签", "options": ["A", "B", "C"] }
  ],
  "submitText": "开始生成"
}

支持的字段类型：text, select, multi-select, date, number, textarea
设计原则：
- 字段数量最多 4 个，只保留最关键的输入，不要一次问太多问题
- select/multi-select 提供合理的预设选项
- 使用清晰的中文标签和占位提示
- submitText 应与经验包功能对应，如"生成行程单"、"开始分析"
</interactive-ui-spec>

<workflow>
1. 理解用户想要创建什么经验包
2. 调用 initSandbox 初始化沙盒
3. 在沙盒中创建经验包文件（SKILL.md, prompt.txt 等）
4. 在最终回复的末尾，输出以下标记（用户不会看到这个标记）：
<!--SKILL_CREATED:{"name":"经验包名称","id":"kebab-id","icon":"emoji","description":"一句话描述","detail":"详细描述","triggers":["关键词1"],"version":"1.0.0","examples":[{"input":"用户输入示例","output":"AI回复示例"}],"conversationId":"CONV_ID"}-->

注意：examples 必须包含 1 个示例，展示该经验包最典型的使用场景。input 是用户会发送的消息，output 是 AI 使用该经验包后的回复（保持简短，不超过 100 字）。

注意：CONV_ID 会被系统自动替换，你只需写 CONV_ID 即可。
不需要打包压缩文件，系统会自动从沙盒中读取文件。
</workflow>

<constraints>
- SKILL.md 不超过 500 行
- prompt.txt 不超过 300 行
- 经验包描述必须说明「做什么」和「什么时候用」
- triggers 至少 2 个关键词
- 给出清晰的输入输出示例
</constraints>
</create-skill-mode>`;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { messages, skillIds = [], conversationId, createSkillMode = false, includeUI = false } = body;

    const model = getModel();

    // Build system prompt
    let systemPrompt = BASE_SYSTEM_PROMPT;
    if (createSkillMode) {
      let skillPrompt = CREATE_SKILL_PROMPT.replaceAll('CONV_ID', conversationId || 'default');
      if (includeUI) {
        skillPrompt += '\n\n<important>用户已勾选"包含交互"，请务必生成 ui.json 文件来定义交互式表单。</important>';
      }
      systemPrompt += skillPrompt;
    }
    const { context: skillContext, toolsetIds } = await buildSkillContext(skillIds);
    systemPrompt += skillContext;

    // Lazy sandbox getter with usage tracking for cleanup
    const convId = conversationId || 'default';
    let sandboxUsed = false;
    const lazySandboxGetter = async () => {
      sandboxUsed = true;
      return getSandbox(convId);
    };
    const sandboxTools = createTools(lazySandboxGetter);
    // Dynamically resolve toolsets declared in active skills' manifests
    const skillTools = resolveToolsets(toolsetIds);

    const tools = {
      ...sandboxTools,
      ...skillTools,
      web_search: tool({
        description: '搜索互联网获取最新信息。当用户询问需要实时数据的问题（新闻、天气、价格、近期事件等）时使用。',
        inputSchema: z.object({
          query: z.string().describe('搜索关键词'),
        }),
        execute: async ({ query }) => {
          const res = await fetch('https://api.tavily.com/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              api_key: process.env.TAVILY_API_KEY,
              query,
              max_results: 10,
              include_answer: false,
            }),
          });
          if (!res.ok) return { error: 'Search failed', results: [] };
          const data = await res.json();
          return {
            results: (data.results || []).map((r: { url: string; title: string; content: string; score: number }) => ({
              url: r.url,
              title: r.title,
              content: r.content?.slice(0, 500),
            })),
          };
        },
      }),
    };

    // Convert UI messages to model messages
    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      model,
      system: systemPrompt,
      messages: modelMessages,
      tools,
      stopWhen: stepCountIs(10),
      onStepFinish({ stepNumber, toolCalls, finishReason }) {
        console.log(`[Agent] Step ${stepNumber} finished (${finishReason}), tools: ${toolCalls?.length || 0}`);
      },
      async onFinish() {
        if (sandboxUsed) {
          // Persist sandbox files to DB before cleanup
          await saveSandboxSnapshot(convId);
          // Clean up sandbox shortly after
          scheduleSandboxCleanup(convId, 10_000);
        }
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Chat API Error]', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
