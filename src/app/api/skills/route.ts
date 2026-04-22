import { db } from '@/lib/db';
import { skills, installedSkills } from '@/lib/db/schema';
import { loadLocalSkills } from '@/lib/skills/local';

// GET: list all skills with installed status
export async function GET() {
  const allSkills = await db.select().from(skills);
  const installed = await db.select().from(installedSkills);
  const installedIds = new Set(installed.map((i) => i.skillId));

  const dbResults = allSkills.map((s) => {
    let files: Record<string, string> = {};
    try { files = JSON.parse(s.files); } catch {}
    return {
      ...s,
      examples: JSON.parse(s.examples),
      files,
      installed: installedIds.has(s.id),
      isLocal: false,
    };
  });

  // Merge local skills (from skills/ directory on disk)
  const localSkills = loadLocalSkills().map(s => ({
    ...s,
    installed: true,       // local skills are always available
    createdAt: new Date(),
    updatedAt: new Date(),
    conversationId: null,
  }));

  // Local skills override DB skills with the same id
  const merged = [
    ...dbResults.filter(s => !localSkills.some(ls => ls.id === s.id)),
    ...localSkills,
  ];

  return Response.json(merged);
}
