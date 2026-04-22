import { db } from '@/lib/db';
import { installedSkills } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { loadLocalSkill } from '@/lib/skills/local';

// POST: install a skill
export async function POST(req: Request) {
  const { skillId } = await req.json();

  // Local skills are always installed — no-op
  if (loadLocalSkill(skillId)) {
    return Response.json({ ok: true });
  }

  await db.insert(installedSkills).values({ skillId }).onConflictDoNothing();

  return Response.json({ ok: true });
}

// DELETE: uninstall a skill
export async function DELETE(req: Request) {
  const { skillId } = await req.json();

  // Local skills cannot be uninstalled — no-op
  if (loadLocalSkill(skillId)) {
    return Response.json({ ok: true });
  }

  await db.delete(installedSkills).where(eq(installedSkills.skillId, skillId));

  return Response.json({ ok: true });
}
