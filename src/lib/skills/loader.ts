import fs from 'fs';
import path from 'path';
import type { SkillMeta } from '@/types/skill';

const SKILLS_DIR = path.join(process.cwd(), 'skills');

interface SkillManifest {
  name: string;
  id: string;
  category: string;
  description: string;
  triggers: string[];
  author: string;
  icon: string;
}

function parseFrontmatter(content: string): { meta: Record<string, unknown>; body: string } {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: content };

  const meta: Record<string, unknown> = {};
  const lines = match[1].split('\n');
  let currentKey = '';
  let inArray = false;
  const arrayValues: string[] = [];

  for (const line of lines) {
    if (line.startsWith('  - ') && inArray) {
      arrayValues.push(line.slice(4).trim());
    } else {
      if (inArray) {
        meta[currentKey] = [...arrayValues];
        arrayValues.length = 0;
        inArray = false;
      }
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0) {
        currentKey = line.slice(0, colonIdx).trim();
        const value = line.slice(colonIdx + 1).trim();
        if (value === '') {
          inArray = true;
        } else {
          meta[currentKey] = value;
        }
      }
    }
  }
  if (inArray) {
    meta[currentKey] = [...arrayValues];
  }

  return { meta, body: match[2] };
}

export function loadSkills(): SkillMeta[] {
  if (!fs.existsSync(SKILLS_DIR)) return [];

  const dirs = fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory());

  const skills: SkillMeta[] = [];

  for (const dir of dirs) {
    const skillMdPath = path.join(SKILLS_DIR, dir.name, 'SKILL.md');
    if (!fs.existsSync(skillMdPath)) continue;

    const content = fs.readFileSync(skillMdPath, 'utf-8');
    const { meta } = parseFrontmatter(content);

    const manifest = meta as unknown as SkillManifest;
    skills.push({
      id: manifest.id || dir.name,
      name: manifest.name || dir.name,
      category: manifest.category || 'Other',
      description: manifest.description || '',
      icon: manifest.icon || '🔧',
      author: manifest.author || 'Unknown',
      triggers: manifest.triggers || [],
    });
  }

  return skills;
}

export function loadSkillPrompt(skillId: string): string | null {
  const promptPath = path.join(SKILLS_DIR, skillId, 'prompt.txt');
  if (!fs.existsSync(promptPath)) return null;
  return fs.readFileSync(promptPath, 'utf-8');
}
