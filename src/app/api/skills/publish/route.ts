import { db } from '@/lib/db';
import { skills, installedSkills } from '@/lib/db/schema';
import { getSnapshotFiles } from '@/lib/agent/snapshot';
import { generateText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { eq, and, ne } from 'drizzle-orm';

function getModel() {
  const provider = createOpenAI({
    baseURL: process.env.OPENAI_BASE_URL || 'https://api.youropenai.com/v1',
    apiKey: process.env.OPENAI_API_KEY || '',
  });
  return provider.chat('gpt-5.4');
}

async function generateExamples(name: string, description: string, prompt: string): Promise<string> {
  try {
    const { text } = await generateText({
      model: getModel(),
      messages: [
        {
          role: 'user',
          content: `你是一个经验包示例生成器。根据以下经验包信息，生成 1 个最典型的使用示例。

经验包名称：${name}
经验包描述：${description}
经验包提示词：${prompt.slice(0, 500)}

请严格按以下 JSON 格式返回，不要包含任何其他文字：
[{"input":"用户发送的消息","output":"AI回复的内容（简短，不超过100字）"}]`,
        },
      ],
    });
    // Extract JSON from response
    const match = text.match(/\[[\s\S]*\]/);
    if (match) {
      JSON.parse(match[0]); // validate
      return match[0];
    }
  } catch {}
  return '[]';
}

export async function POST(req: Request) {
  const body = await req.json();
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const conversationId = uuidRe.test(body.conversationId || '') ? body.conversationId : null;

  let filesJson = '{}';
  let prompt = body.prompt || '';

  // Priority 1: client-provided files
  if (body.files) {
    try {
      const parsed = JSON.parse(body.files);
      if (Object.keys(parsed).length > 0) {
        filesJson = body.files;
        if (parsed['prompt.txt']) {
          prompt = parsed['prompt.txt'];
        }
      }
    } catch {}
  }

  // Priority 2: read from database snapshot (with retry for race condition —
  // onFinish in chat route saves snapshot asynchronously, may not be done yet)
  if (filesJson === '{}' && conversationId) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const snapshotFiles = await getSnapshotFiles(conversationId);
      if (Object.keys(snapshotFiles).length > 0) {
        filesJson = JSON.stringify(snapshotFiles);
        if (snapshotFiles['prompt.txt']) {
          prompt = snapshotFiles['prompt.txt'];
        }
        break;
      }
      if (attempt < 2) {
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }
  }

  // Auto-generate examples if none provided
  let examples = body.examples || '[]';
  try {
    const parsed = JSON.parse(examples);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      examples = await generateExamples(body.name, body.description, prompt);
    }
  } catch {
    examples = await generateExamples(body.name, body.description, prompt);
  }

  // Clean up draft skill if a real skill is being published for the same conversation
  if (conversationId && body.id) {
    try {
      const drafts = await db.select({ id: skills.id })
        .from(skills)
        .where(and(eq(skills.conversationId, conversationId), ne(skills.id, body.id)));
      for (const draft of drafts) {
        await db.delete(installedSkills).where(eq(installedSkills.skillId, draft.id));
        await db.delete(skills).where(eq(skills.id, draft.id));
      }
    } catch {}
  }

  await db.insert(skills).values({
    id: body.id,
    name: body.name,
    icon: body.icon || '🔧',
    description: body.description,
    detail: body.detail || body.description,
    examples,
    author: body.author || '我',
    isOfficial: body.isOfficial || false,
    version: body.version || '1.0.0',
    files: filesJson,
    prompt,
    conversationId: conversationId || null,
  }).onConflictDoUpdate({
    target: skills.id,
    set: {
      name: body.name,
      icon: body.icon || '🔧',
      description: body.description,
      detail: body.detail || body.description,
      examples,
      version: body.version || '1.0.0',
      files: filesJson,
      prompt,
      conversationId: conversationId || null,
    },
  });

  return Response.json({ ok: true });
}
