import { db } from '@/lib/db';
import { conversations } from '@/lib/db/schema';
import { desc, eq, and } from 'drizzle-orm';
import { NextRequest } from 'next/server';

// GET: list conversations, optionally filtered by type and skillId
export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get('type') || 'chat';
  const skillId = req.nextUrl.searchParams.get('skillId');

  const conditions = [eq(conversations.type, type)];
  if (skillId) {
    conditions.push(eq(conversations.skillId, skillId));
  }

  const rows = await db
    .select()
    .from(conversations)
    .where(and(...conditions))
    .orderBy(desc(conversations.updatedAt));

  return Response.json(rows);
}

// POST: create a new conversation
export async function POST(req: Request) {
  const { title, skillId, type = 'chat' } = await req.json();

  const [row] = await db
    .insert(conversations)
    .values({ title, skillId, type })
    .returning();

  return Response.json(row);
}
