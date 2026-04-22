import { db } from '@/lib/db';
import { conversations, messages } from '@/lib/db/schema';
import { normalizeStoredMessage } from '@/lib/chat/messageParts';
import { generateText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { eq, asc } from 'drizzle-orm';

const openaiProvider = createOpenAI({
  baseURL: process.env.OPENAI_BASE_URL || 'https://api.youropenai.com/v1',
  apiKey: process.env.OPENAI_API_KEY || '',
});

function getModel() {
  return openaiProvider.chat('gpt-5.4');
}

function cleanTitleText(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\"'“”‘’《》【】「」\s]+|[\"'“”‘’《》【】「」\s]+$/g, '')
    .replace(/[。！？!?,，；;：:\-]+$/g, '')
    .trim();
}

function buildFallbackTitle(text: string): string {
  const cleaned = cleanTitleText(text)
    .replace(/^(请问|帮我|麻烦|请帮我|请你|我想|想问|可以帮我|能不能帮我|你好[，,\s]*)/, '')
    .trim();

  if (!cleaned) return '新对话';

  return Array.from(cleaned).slice(0, 14).join('');
}

async function generateConversationTitle(sourceText: string): Promise<string> {
  const fallback = buildFallbackTitle(sourceText);

  try {
    const { text } = await generateText({
      model: getModel(),
      messages: [
        {
          role: 'user',
          content: `你是聊天侧边栏标题生成器。请基于用户的首条提问，生成一个简短中文标题。

要求：
1. 只输出标题本身，不要解释，不要加引号
2. 适合作为聊天列表标题，简短明确
3. 最好 6-10 个字，最长不超过 14 个字
4. 不要出现“帮我”“请问”“咨询”“问题”“求助”这类空泛词
5. 不要直接复述完整问句，不要带句号问号

用户首条提问：
${cleanTitleText(sourceText)}`,
        },
      ],
    });

    const cleaned = cleanTitleText(text);
    if (!cleaned) return fallback;
    return Array.from(cleaned).slice(0, 14).join('');
  } catch {
    return fallback;
  }
}

// GET: get conversation with its messages
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, id));

  if (!conv) {
    return Response.json({ error: 'Not found' }, { status: 404 });
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  return Response.json({
    conversation: conv,
    messages: msgs.map(normalizeStoredMessage),
  });
}

// DELETE: delete a conversation (cascade deletes messages)
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  await db.delete(conversations).where(eq(conversations.id, id));

  return Response.json({ ok: true });
}

// PATCH: update a conversation title, optionally generating it from source text
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  let nextTitle = cleanTitleText(body.title || '');
  if (!nextTitle && body.generateFromText) {
    nextTitle = await generateConversationTitle(String(body.generateFromText));
  }
  if (!nextTitle) {
    return Response.json({ error: 'Missing title' }, { status: 400 });
  }

  const [row] = await db
    .update(conversations)
    .set({
      title: nextTitle,
      updatedAt: new Date(),
    })
    .where(eq(conversations.id, id))
    .returning();

  if (!row) {
    return Response.json({ error: 'Not found' }, { status: 404 });
  }

  return Response.json(row);
}
