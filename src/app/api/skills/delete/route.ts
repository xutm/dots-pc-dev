import { db } from '@/lib/db';
import { skills } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { loadLocalSkill } from '@/lib/skills/local';

export async function POST(req: Request) {
  const { skillId } = await req.json();

  if (!skillId) {
    return Response.json({ error: 'skillId is required' }, { status: 400 });
  }

  // Reject deletion of local skills — they live on disk, not in DB
  if (loadLocalSkill(skillId)) {
    return Response.json(
      { error: '本地经验包不能通过接口删除，请直接在 skills/ 目录中操作' },
      { status: 400 },
    );
  }

  // Cascade delete will also remove from installed_skills
  await db.delete(skills).where(eq(skills.id, skillId));

  return Response.json({ ok: true });
}
