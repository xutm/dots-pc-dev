import type { SkillMeta } from '@/types/skill';

export function matchSkill(message: string, skills: SkillMeta[]): SkillMeta | null {
  const normalized = message.toLowerCase();

  // Score each skill by number of trigger matches
  let bestMatch: SkillMeta | null = null;
  let bestScore = 0;

  for (const skill of skills) {
    let score = 0;
    for (const trigger of skill.triggers) {
      if (normalized.includes(trigger.toLowerCase())) {
        score++;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = skill;
    }
  }

  return bestMatch;
}
