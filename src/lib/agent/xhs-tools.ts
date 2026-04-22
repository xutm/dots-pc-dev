/**
 * Job-hunting-pack skill tools — TypeScript port of the Python toolkit.
 *
 * 7 tools:
 *   scope_resolver, xhs_query_builder, xhs_search,
 *   company_reputation_signals, opinion_share_chart,
 *   distribution_chart, markdown_report_writer
 */

import { tool } from 'ai';
import { z } from 'zod';

// ─── Sentiment rules (ported from process_company_reputation.py) ──────────

const POSITIVE_RULES: [string, number][] = [
  ['值得投', 4], ['值得去', 4], ['推荐', 2], ['不错', 1], ['还可以', 1],
  ['能学到', 2], ['成长快', 3], ['成长', 1], ['平台', 1], ['竞争力', 2],
  ['薪资高', 3], ['高薪', 2], ['房补', 1], ['食堂', 1], ['补贴', 1],
  ['福利', 1], ['上岸', 1], ['赚钱', 1], ['稳定', 1], ['有收获', 2],
  ['执行力强', 1],
];

const NEGATIVE_RULES: [string, number][] = [
  ['不值得投', -5], ['不建议', -3], ['劝退', -5], ['离谱', -2], ['恶心', -3],
  ['高压', -3], ['995', -4], ['996', -4], ['单休', -3], ['加班', -2],
  ['周六上班', -3], ['奋斗时间', -3], ['追缴', -4], ['仲裁', -4], ['裁员', -3],
  ['拉黑', -3], ['服从', -2], ['无语', -2], ['糟糕', -2], ['压力大', -2],
  ['压榨', -4], ['管理混乱', -3], ['低信任', -3], ['地狱', -4], ['坑', -2],
  ['跑路', -2],
];

const THEME_KEYWORDS: Record<string, string[]> = {
  business: ['业务', '产品', '项目', '平台', 'IP', '赚钱', '前景', '方向'],
  salary: ['薪资', '工资', '年包', '总包', '月薪', '补贴', '房补', '食堂', '奖金', '福利'],
  overtime: ['加班', '995', '996', '单休', '周六', '奋斗时间', '晚十一', '下班晚', '高强度'],
  atmosphere: ['氛围', '文化', '高压', '卷', '成长快', '流程重', '沟通', '同事', '执行力', '低信任', '服从'],
  leadership: ['领导', '老板', '管理', '上级', '汇报', 'CEO', '总监', '治理'],
  hiring_process: ['测评', '网申', '笔试', '面试', '校招', '社招', '价值观', '开摄像头', '题目'],
  labor_risk: ['仲裁', '餐费', '追缴', '赔偿', '离职', '裁员', '劳动', '合同', '摩擦'],
};

const NOTE_TYPE_KEYWORDS: Record<string, string[]> = {
  '在职体验': ['在职', '工作体验', '上班', '日常', '公司体验'],
  '离职复盘': ['离职', '复盘', '跑路', '退坑', '仲裁', '裁员'],
  '面试经历': ['面试', '面经', '笔试', '测评', '八股'],
  'offer 分享': ['offer', '开奖', '薪资', '总包', '年包'],
};

const COMPANY_SUFFIXES = ['有限公司', '有限责任公司', '股份有限公司', '集团', '控股', '网络', '科技', '信息', '软件'];

// ─── Internal helpers ─────────────────────────────────────────────────────

function countRuleHits(text: string, rules: [string, number][]): number {
  let total = 0;
  for (const [pattern, score] of rules) {
    let idx = -1;
    while ((idx = text.indexOf(pattern, idx + 1)) !== -1) total += score;
  }
  return total;
}

function classifySentiment(text: string): { sentiment: string; score: number } {
  const normalized = text.replace(/\s/g, '').toLowerCase();
  const score = countRuleHits(normalized, POSITIVE_RULES) + countRuleHits(normalized, NEGATIVE_RULES);
  if (score >= 2) return { sentiment: '正向', score };
  if (score <= -2) return { sentiment: '负向', score };
  return { sentiment: '中性', score };
}

function detectThemes(text: string): string[] {
  const normalized = text.replace(/\s/g, '');
  const themes: string[] = [];
  for (const [theme, keywords] of Object.entries(THEME_KEYWORDS)) {
    if (keywords.some(kw => normalized.includes(kw))) themes.push(theme);
  }
  return themes;
}

function classifyNoteType(text: string): string {
  const normalized = text.replace(/\s/g, '');
  for (const [noteType, keywords] of Object.entries(NOTE_TYPE_KEYWORDS)) {
    if (keywords.some(kw => normalized.includes(kw))) return noteType;
  }
  return '评论区补充评价';
}

function buildCompanyAliases(company: string, extra: string[]): string[] {
  const aliases = new Set<string>([company.trim()]);
  for (const a of extra) if (a.trim()) aliases.add(a.trim());

  const queue = [...aliases];
  for (const item of queue) {
    const compact = item.replace(/\s/g, '');
    aliases.add(compact);
    let stripped = compact;
    for (const suffix of COMPANY_SUFFIXES) {
      if (stripped.endsWith(suffix) && stripped.length > suffix.length + 1) {
        stripped = stripped.slice(0, -suffix.length);
        aliases.add(stripped);
      }
    }
    if (stripped.length >= 2) aliases.add(`${stripped}公司`);
  }
  return [...aliases].filter(Boolean).sort();
}

function extractSalaryValues(text: string): number[] {
  const normalized = text.replace(/\s/g, '');
  const values: number[] = [];
  const seen = new Set<number>();

  // Range patterns: 20-30k
  for (const m of normalized.matchAll(/(\d{1,2}(?:\.\d+)?)\s*[-~到]\s*(\d{1,2}(?:\.\d+)?)\s*[kK]/g)) {
    values.push((parseFloat(m[1]) + parseFloat(m[2])) / 2);
  }
  // Single patterns: 25k
  for (const m of normalized.matchAll(/(?<!\d)(\d{1,2}(?:\.\d+)?)\s*[kK](?![A-Za-z])/g)) {
    values.push(parseFloat(m[1]));
  }
  // Wan patterns: 30-40万
  for (const m of normalized.matchAll(/(\d{1,3}(?:\.\d+)?)\s*[-~到]\s*(\d{1,3}(?:\.\d+)?)\s*[wW万]/g)) {
    values.push(((parseFloat(m[1]) + parseFloat(m[2])) / 2) * 10 / 12);
  }
  for (const m of normalized.matchAll(/(?<!\d)(\d{1,3}(?:\.\d+)?)\s*[wW万]/g)) {
    values.push(parseFloat(m[1]) * 10 / 12);
  }

  const deduped: number[] = [];
  for (const v of values) {
    const r = Math.round(v * 10) / 10;
    if (r >= 6 && r <= 60 && !seen.has(r)) { deduped.push(r); seen.add(r); }
  }
  return deduped;
}

function salaryBucketLabel(value: number): string {
  if (value < 15) return '0-15k';
  if (value < 20) return '15-20k';
  if (value < 30) return '20-30k';
  if (value < 40) return '30-40k';
  return '40k+';
}

const BUCKET_ORDER = ['0-15k', '15-20k', '20-30k', '30-40k', '40k+'] as const;

const COMPANY_REPUTATION_HINTS = [
  '口碑', '值不值得', '值不值', '怎么样', '好不好', '避雷', '劝退', '加班', '氛围', '薪资', '待遇', '强度', '领导', '文化',
];
const JOB_OPPORTUNITY_HINTS = [
  '岗位', '机会', '推荐', '找工作', '方向', '适合', '招聘', '内推', '工作内容', '任职要求', 'hc', '缺口',
];
const RESUME_JD_HINTS = ['简历', 'jd', 'JD', '匹配', '优化', '改简历'];
const INTERVIEW_HINTS = ['面试', '面经', '一面', '二面', '三面', '终面', 'hr面'];
const OFFER_HINTS = ['offer', '开奖', '对比', '比较', '怎么选', '选哪个', '谈薪'];

function normalizeIntentText(text: string): string {
  return text.replace(/\s+/g, '').trim().toLowerCase();
}

function containsAny(text: string, hints: string[]): boolean {
  return hints.some((hint) => text.includes(hint.toLowerCase()));
}

function resolveModuleHeuristically(args: {
  module: '岗位机会推荐' | '公司口碑查询' | '简历与 JD 匹配优化' | '模拟面试' | 'Offer 比较';
  company?: string;
  role?: string;
  direction?: string;
  years?: string;
  industry?: string;
  jd_keywords?: string[];
  comparison_company?: string;
  raw_input?: string;
}) {
  const rawInput = normalizeIntentText(args.raw_input || '');
  const hasCompany = !!args.company?.trim();
  const hasRole = !!(args.direction || args.role)?.trim();
  const hasExplicitOtherIntent =
    containsAny(rawInput, RESUME_JD_HINTS) ||
    containsAny(rawInput, INTERVIEW_HINTS) ||
    containsAny(rawInput, OFFER_HINTS);
  const hasOpportunityIntent = containsAny(rawInput, JOB_OPPORTUNITY_HINTS);
  const hasReputationIntent = containsAny(rawInput, COMPANY_REPUTATION_HINTS);

  if (hasExplicitOtherIntent) return args.module;

  if (args.module === '岗位机会推荐' && hasCompany && hasRole) {
    const lacksBroadSearchContext =
      !args.years?.trim() &&
      !args.industry?.trim() &&
      !args.comparison_company?.trim() &&
      !(args.jd_keywords || []).length;

    if (hasReputationIntent || (!hasOpportunityIntent && lacksBroadSearchContext)) {
      return '公司口碑查询' as const;
    }
  }

  return args.module;
}

interface XhsNote {
  note_id: string;
  title: string;
  content: string;
  url: string;
  author: string;
  likes: number;
  collects: number;
  publish_time: string;
  relevance_score: number;
  top_comments: Array<{
    comment_id: string;
    content: string;
    like_count: number;
    create_time: number | string;
    note_url: string;
    comment_url: string;
  }>;
  query: string;
}

// ─── XHS API constants ────────────────────────────────────────────────────

const XHS_BASE_URL = 'http://agi-redbot-offline.devops.xiaohongshu.com/redbot/backend/api/search/hybrid_web_search';

// ─── Tool factory ─────────────────────────────────────────────────────────

export function createXhsTools() {
  return {
    /* ─── 1. scope_resolver ────────────────────────────────────────── */
    scope_resolver: tool({
      description: '将用户输入归一化为结构化的求职范围字段。在开始任何求职模块前先调用此工具。',
      inputSchema: z.object({
        module: z.enum([
          '岗位机会推荐', '公司口碑查询', '简历与 JD 匹配优化', '模拟面试', 'Offer 比较',
        ]).describe('当前所处模块。若用户输入已同时包含明确公司名 + 岗位大类，且没有明确 JD/面试/Offer/岗位推荐意图，优先归到“公司口碑查询”。'),
        company: z.string().optional().describe('公司名'),
        role: z.string().optional().describe('岗位大类，如产品、研发、设计、运营'),
        direction: z.string().optional().describe('具体方向，如增长产品、推荐算法'),
        city: z.string().optional().describe('城市'),
        industry: z.string().optional().describe('行业偏好'),
        years: z.string().optional().describe('工作年限'),
        jd_keywords: z.array(z.string()).optional().describe('JD 中的关键词列表'),
        comparison_company: z.string().optional().describe('对比公司名（用于 Offer 比较）'),
        raw_input: z.string().optional().describe('用户原始输入，建议原样传入，用于模块纠偏。'),
      }),
      execute: async (args) => {
        const resolvedModule = resolveModuleHeuristically(args);
        return {
          module: resolvedModule,
          company: (args.company || '').trim(),
          role: (args.role || '').trim(),
          direction: (args.direction || '').trim(),
          city: (args.city || '').trim(),
          industry: (args.industry || '').trim(),
          years: (args.years || '').trim(),
          jd_keywords: (args.jd_keywords || []).map(s => s.trim()).filter(Boolean),
          comparison_company: (args.comparison_company || '').trim(),
        };
      },
    }),

    /* ─── 2. xhs_query_builder ─────────────────────────────────────── */
    xhs_query_builder: tool({
      description: '根据结构化范围生成小红书搜索词列表。在 scope_resolver 之后调用。',
      inputSchema: z.object({
        module: z.enum([
          '岗位机会推荐', '公司口碑查询', '简历与 JD 匹配优化', '模拟面试', 'Offer 比较',
        ]),
        company: z.string().optional(),
        role: z.string().optional(),
        direction: z.string().optional(),
        city: z.string().optional(),
        industry: z.string().optional(),
        jd_keywords: z.array(z.string()).optional(),
        comparison_company: z.string().optional(),
      }),
      execute: async (args) => {
        const queries: string[] = [];
        const add = (v: string) => { const t = v.trim(); if (t && !queries.includes(t)) queries.push(t); };
        const baseRole = args.direction || args.role || '';
        const cityPfx = args.city ? `${args.city} ` : '';

        switch (args.module) {
          case '岗位机会推荐':
            if (baseRole) {
              add(`${cityPfx}${baseRole} 岗位`);
              add(`${cityPfx}${baseRole} JD`);
              add(`${cityPfx}${baseRole} 任职要求`);
              add(`${cityPfx}${baseRole} 工作内容`);
            }
            if (args.industry && baseRole) add(`${args.industry} ${baseRole}`);
            break;

          case '公司口碑查询':
            if (args.company) {
              add(args.company);
              const r = baseRole;
              const topics = r
                ? [`${args.company} ${r}`, `${args.company} ${r} 加班`, `${args.company} ${r} 氛围`, `${args.company} ${r} 领导`, `${args.company} ${r} 薪资`]
                : [`${args.company} 加班`, `${args.company} 氛围`, `${args.company} 领导`, `${args.company} 薪资`];
              topics.forEach(add);
            }
            break;

          case '简历与 JD 匹配优化':
            if (args.company && baseRole) {
              add(`${args.company} ${baseRole} JD`);
              add(`${args.company} ${baseRole} 任职要求`);
            } else if (baseRole) {
              add(`${baseRole} JD`);
              add(`${baseRole} 任职要求`);
            }
            for (const kw of (args.jd_keywords || []).slice(0, 3)) {
              if (baseRole) add(`${baseRole} ${kw}`);
            }
            break;

          case '模拟面试':
            if (args.company && baseRole) {
              add(`${args.company} ${baseRole} 面试`);
              add(`${args.company} ${baseRole} 面经`);
              add(`${args.company} ${baseRole} 一面`);
              add(`${args.company} ${baseRole} 二面`);
            } else if (args.company) {
              add(`${args.company} 面试`);
              add(`${args.company} 面经`);
            }
            break;

          case 'Offer 比较': {
            const companies = [args.company, args.comparison_company].filter(Boolean) as string[];
            for (const c of companies) {
              if (baseRole) {
                add(`${c} ${baseRole} offer`);
                add(`${c} ${baseRole} 薪资`);
                add(`${c} ${baseRole} 氛围`);
              } else {
                add(`${c} offer`);
                add(`${c} 薪资`);
                add(`${c} 氛围`);
              }
            }
            break;
          }
        }

        return { queries };
      },
    }),

    /* ─── 3. xhs_search ───────────────────────────────────────────── */
    xhs_search: tool({
      description: '调用小红书内网搜索 API 获取笔记与评论。每次搜索量大于 100，每条笔记获取 TOP20 评论。',
      inputSchema: z.object({
        queries: z.array(z.string()).describe('搜索词列表'),
        size: z.number().optional().describe('每次搜索返回数量，默认 120'),
      }),
      execute: async ({ queries, size: rawSize }) => {
        const size = Math.max(rawSize ?? 120, 101);
        const allNotes: XhsNote[] = [];
        const perQuery: { query: string; count: number }[] = [];

        for (const query of queries) {
          try {
            const payload = {
              query,
              xhs: {
                size,
                filters: 1,
                threshold: 0.7,
                needComment: true,
                commentNum: 20,
                subcommentNum: 5,
                needImage: 1,
                useCache: true,
              },
              scene: 'web_search',
              politic: false,
            };

            const res = await fetch(XHS_BASE_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
              signal: AbortSignal.timeout(20_000),
            });

            if (!res.ok) {
              perQuery.push({ query, count: 0 });
              continue;
            }

            const data = await res.json();

            // Extract items from various response shapes
            let items: Record<string, unknown>[] = [];
            if (Array.isArray(data)) {
              items = data;
            } else if (data && typeof data === 'object') {
              for (const key of ['data', 'items', 'results', 'xhs']) {
                const v = (data as Record<string, unknown>)[key];
                if (Array.isArray(v)) { items = v as Record<string, unknown>[]; break; }
                if (v && typeof v === 'object' && !Array.isArray(v)) {
                  for (const k2 of ['items', 'results', 'data']) {
                    const v2 = (v as Record<string, unknown>)[k2];
                    if (Array.isArray(v2)) { items = v2 as Record<string, unknown>[]; break; }
                  }
                  if (items.length) break;
                }
              }
            }

            const notes: XhsNote[] = items.map((note) => {
              const noteUrl = String(note.url || '');
              const comments = (Array.isArray(note.comment) ? note.comment : Array.isArray(note.comments) ? note.comments : []) as Record<string, unknown>[];
              return {
                query,
                note_id: String(note.noteId || note.note_id || note.id || ''),
                title: String(note.title || ''),
                content: String(note.content || ''),
                url: noteUrl,
                author: String(note.nickName || note.nickname || ''),
                likes: Number(note.likes || 0),
                collects: Number(note.collects || 0),
                publish_time: String(note.publish_time || note.publishTime || ''),
                relevance_score: Number(note.relevanceScore || 0),
                top_comments: comments.slice(0, 20).map((c) => {
                  const cid = String(c.commentIdStr || c.commentId || '');
                  return {
                    comment_id: cid,
                    content: String(c.content || ''),
                    like_count: Number(c.likeCount || 0),
                    create_time: c.createTime as number | string || '',
                    note_url: noteUrl,
                    comment_url: noteUrl && cid ? `${noteUrl}#comment-${cid}` : noteUrl,
                  };
                }),
              };
            });

            perQuery.push({ query, count: notes.length });
            allNotes.push(...notes);
          } catch {
            perQuery.push({ query, count: 0 });
          }
        }

        // Deduplicate by note_id or url
        const seen = new Set<string>();
        const deduped = allNotes.filter((n) => {
          const key = n.note_id || n.url;
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });

        return {
          query_count: queries.length,
          per_query: perQuery,
          merged_count: deduped.length,
          merged_notes: deduped,
        };
      },
    }),

    /* ─── 4. company_reputation_signals ────────────────────────────── */
    company_reputation_signals: tool({
      description: '分析小红书搜索结果中的公司口碑信号，返回情绪分布、主题归纳、薪资区间和证据链接。',
      inputSchema: z.object({
        company: z.string().describe('公司名'),
        role: z.string().optional().describe('岗位'),
        city: z.string().optional().describe('城市'),
        aliases: z.array(z.string()).optional().describe('公司别名列表'),
        notes: z.array(z.object({
          title: z.string(),
          content: z.string(),
          url: z.string(),
          publish_time: z.string().optional(),
          likes: z.number().optional(),
          collects: z.number().optional(),
          query: z.string().optional(),
          top_comments: z.array(z.object({
            content: z.string(),
            comment_url: z.string().optional(),
            like_count: z.number().optional(),
            create_time: z.union([z.number(), z.string()]).optional(),
          })).optional(),
        })).describe('来自 xhs_search 的笔记列表'),
      }),
      execute: async ({ company, role = '未指定', city = '未指定', aliases: extraAliases, notes }) => {
        const aliasList = buildCompanyAliases(company, extraAliases || []);

        // Filter relevant notes
        const filtered = notes.filter((note) => {
          const text = [note.query || '', note.title, note.content, ...(note.top_comments || []).map(c => c.content)].join(' ');
          const matchedAlias = aliasList.some(a => a && text.includes(a));
          const matchedRole = role === '未指定' || text.includes(role);
          const matchedCity = city === '未指定' || text.includes(city);
          return matchedAlias && (matchedRole || matchedCity);
        });
        const effectiveNotes = filtered.length > 0 ? filtered : notes;

        // Build evidence documents
        interface EvidenceDoc {
          kind: string;
          text: string;
          url: string;
          sentiment: string;
          score: number;
          themes: string[];
          note_type: string;
          title: string;
          publish_time: string;
        }

        const docs: EvidenceDoc[] = [];
        for (const note of effectiveNotes) {
          const text = `${note.title}\n${note.content}`;
          const { sentiment, score } = classifySentiment(text);
          const themes = detectThemes(text);
          const noteType = classifyNoteType(text);

          docs.push({
            kind: 'note', text, url: note.url,
            sentiment, score, themes, note_type: noteType,
            title: note.title, publish_time: note.publish_time || '',
          });

          for (const comment of (note.top_comments || [])) {
            if (!comment.content.trim()) continue;
            const cs = classifySentiment(comment.content);
            const ct = detectThemes(comment.content);
            if (cs.sentiment === '中性' && ct.length === 0) continue;
            docs.push({
              kind: 'comment', text: comment.content,
              url: comment.comment_url || note.url,
              sentiment: cs.sentiment, score: cs.score,
              themes: [...new Set([...ct, ...themes])],
              note_type: '评论区补充评价', title: note.title,
              publish_time: note.publish_time || '',
            });
          }
        }

        // Aggregate sentiment
        const sentimentCounts = { '正向': 0, '中性': 0, '负向': 0 };
        for (const d of docs) {
          if (d.sentiment in sentimentCounts) sentimentCounts[d.sentiment as keyof typeof sentimentCounts]++;
        }

        // Aggregate themes
        const themeCounts: Record<string, number> = {};
        for (const d of docs) {
          for (const t of d.themes) themeCounts[t] = (themeCounts[t] || 0) + 1;
        }

        // Salary extraction
        const salaryValues: number[] = [];
        for (const d of docs) {
          if (d.themes.includes('salary') || d.note_type === 'offer 分享') {
            salaryValues.push(...extractSalaryValues(d.text));
          }
        }
        const salaryBuckets: Record<string, number> = {};
        for (const label of BUCKET_ORDER) salaryBuckets[label] = 0;
        for (const v of salaryValues) salaryBuckets[salaryBucketLabel(v)]++;

        // Recommendation
        const pos = sentimentCounts['正向'];
        const neg = sentimentCounts['负向'];
        let recommendation: string;
        if (neg >= pos + 10) recommendation = '不属于值得优先投的公司';
        else if (neg > pos) recommendation = '可以投，但不建议作为优先选择';
        else if (pos >= neg + 8) recommendation = '整体值得继续推进';
        else recommendation = '可继续了解，但需要重点看团队和岗位差异';

        // Top evidence links per sentiment
        const topPositive = docs.filter(d => d.sentiment === '正向').slice(0, 5).map(d => ({ title: d.title, url: d.url, kind: d.kind }));
        const topNegative = docs.filter(d => d.sentiment === '负向').slice(0, 5).map(d => ({ title: d.title, url: d.url, kind: d.kind }));

        return {
          company,
          role,
          city,
          aliases: aliasList,
          recommendation,
          sentiment_counts: sentimentCounts,
          theme_counts: themeCounts,
          salary_buckets: salaryBuckets,
          salary_range: salaryValues.length > 0
            ? { min: Math.min(...salaryValues), max: Math.max(...salaryValues), count: salaryValues.length }
            : null,
          document_count: docs.length,
          note_count: effectiveNotes.length,
          top_positive: topPositive,
          top_negative: topNegative,
        };
      },
    }),

    /* ─── 5. opinion_share_chart ───────────────────────────────────── */
    opinion_share_chart: tool({
      description: '生成观点占比图的 chart 代码块，用于在 Markdown 中渲染正向/中性/负向占比可视化。',
      inputSchema: z.object({
        title: z.string().optional().describe('图表标题，默认"观点占比图"'),
        positive: z.number().describe('正向数量'),
        neutral: z.number().describe('中性数量'),
        negative: z.number().describe('负向数量'),
      }),
      execute: async ({ title = '观点占比图', positive, neutral, negative }) => {
        const chart = [
          '```chart',
          'type=opinion_share',
          `title=${title}`,
          `正向:${positive}`,
          `中性:${neutral}`,
          `负向:${negative}`,
          '```',
        ].join('\n');
        return { chart };
      },
    }),

    /* ─── 6. distribution_chart ────────────────────────────────────── */
    distribution_chart: tool({
      description: '生成分布图的 chart 代码块，可用于薪资分布、问题模块分布等可视化。',
      inputSchema: z.object({
        title: z.string().describe('图表标题'),
        items: z.array(z.object({
          label: z.string().describe('分类标签'),
          value: z.number().describe('数值'),
        })).describe('分布数据'),
      }),
      execute: async ({ title, items }) => {
        const lines = ['```chart', 'type=distribution', `title=${title}`];
        for (const { label, value } of items) lines.push(`${label}:${value}`);
        lines.push('```');
        return { chart: lines.join('\n') };
      },
    }),

    /* ─── 7. markdown_report_writer ────────────────────────────────── */
    markdown_report_writer: tool({
      description: '将结构化数据组装为最终的 Markdown 报告。传入各段内容，返回完整 Markdown 文本。',
      inputSchema: z.object({
        title: z.string().describe('报告标题'),
        meta: z.string().optional().describe('报告元信息行，如"公司：XX｜岗位：YY｜城市：ZZ"'),
        sections: z.array(z.object({
          heading: z.string().describe('章节标题'),
          content: z.string().describe('章节内容（支持 Markdown 和 chart 代码块）'),
        })).describe('报告章节列表'),
      }),
      execute: async ({ title, meta, sections }) => {
        const lines = [`# ${title}`];
        if (meta) lines.push(`> ${meta}`, '');
        for (const s of sections) {
          lines.push(`## ${s.heading}`, s.content, '');
        }
        const markdown = lines.join('\n').trim() + '\n';
        return { markdown };
      },
    }),
  };
}
