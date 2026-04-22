import { db } from '@/lib/db';
import { messages, conversations } from '@/lib/db/schema';
import { normalizeStoredMessage, serializeMessageParts } from '@/lib/chat/messageParts';
import { eq } from 'drizzle-orm';

// POST: save a message
export async function POST(req: Request) {
  const { conversationId, role, content, skillId, parts } = await req.json();

  const [row] = await db
    .insert(messages)
    .values({
      conversationId,
      role,
      content,
      parts: serializeMessageParts(parts),
      skillId,
    })
    .returning();

  // Update conversation's updatedAt
  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(eq(conversations.id, conversationId));

  return Response.json(normalizeStoredMessage(row));
}

// PUT: update a message's content (for streaming completion)
export async function PUT(req: Request) {
  const { id, content, parts } = await req.json();

  const [row] = await db
    .update(messages)
    .set({
      content,
      parts: parts === undefined ? undefined : serializeMessageParts(parts),
    })
    .where(eq(messages.id, id))
    .returning();

  return Response.json(normalizeStoredMessage(row));
}
