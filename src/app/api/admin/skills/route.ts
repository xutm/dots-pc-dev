import { db } from '@/lib/db';
import { skills } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// GET: list all skills for admin (no filter)
export async function GET() {
  const allSkills = await db.select().from(skills);
  const result = allSkills.map((s) => ({
    ...s,
    examples: JSON.parse(s.examples),
  }));
  return Response.json(result);
}

// PATCH: update skill status
export async function PATCH(req: Request) {
  const { id, status } = await req.json();
  if (!id || !status) {
    return Response.json({ error: 'Missing id or status' }, { status: 400 });
  }
  await db.update(skills).set({ status }).where(eq(skills.id, id));
  return Response.json({ ok: true });
}
