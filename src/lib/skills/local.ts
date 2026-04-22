/**
 * Load experience packs from the local `skills/` directory.
 *
 * Each subdirectory with a SKILL.md is treated as a local skill.
 * SKILL.md YAML frontmatter provides metadata; the rest of the
 * directory tree becomes the `files` map.
 *
 * Local skills are never written to the database — edits to the
 * files on disk take effect immediately on the next request.
 */

import * as fs from 'fs';
import * as path from 'path';

const SKILLS_DIR = path.join(process.cwd(), 'skills');

/**
 * Local filesystem skills should only be exposed while running the app
 * in a local dev session. Vercel deployments must not surface them,
 * because some of them depend on intranet-only tooling.
 */
export function isLocalSkillsEnabled(): boolean {
  return process.env.NODE_ENV === 'development' && !process.env.VERCEL;
}

// ─── YAML frontmatter parser (lightweight, no dependency) ─────────────

function parseFrontmatter(content: string): { meta: Record<string, unknown>; body: string } {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: content };

  const raw = match[1];
  const body = match[2];
  const meta: Record<string, unknown> = {};

  let currentKey = '';
  let inArray = false;
  const arrayItems: string[] = [];

  for (const line of raw.split('\n')) {
    const trimmed = line.trimEnd();

    // Array item
    if (inArray && /^\s+-\s+/.test(trimmed)) {
      arrayItems.push(trimmed.replace(/^\s+-\s+/, '').trim());
      continue;
    }

    // Flush previous array
    if (inArray) {
      meta[currentKey] = [...arrayItems];
      inArray = false;
      arrayItems.length = 0;
    }

    // Key-value pair
    const kvMatch = trimmed.match(/^(\w[\w-]*):\s*(.*)$/);
    if (kvMatch) {
      const key = kvMatch[1];
      const value = kvMatch[2].trim();
      if (value === '') {
        // Might be followed by array items
        currentKey = key;
        inArray = true;
      } else {
        meta[key] = value;
      }
    }
  }

  // Flush trailing array
  if (inArray && arrayItems.length > 0) {
    meta[currentKey] = [...arrayItems];
  }

  return { meta, body };
}

// ─── File collector ───────────────────────────────────────────────────

function collectFiles(dir: string): Record<string, string> {
  const files: Record<string, string> = {};

  const walk = (current: string, prefix: string) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        // Skip heavy/runtime directories
        if (['outputs', '__pycache__', 'node_modules', '.git'].includes(entry.name)) continue;
        walk(path.join(current, entry.name), rel);
      } else {
        // Skip binary / large files
        if (/\.(pyc|exe|bin|zip|tar|gz|png|jpg|jpeg|gif|mp4)$/i.test(entry.name)) continue;
        try {
          files[rel] = fs.readFileSync(path.join(current, entry.name), 'utf-8');
        } catch { /* skip unreadable */ }
      }
    }
  };

  walk(dir, '');
  return files;
}

// ─── Public interface ─────────────────────────────────────────────────

export interface LocalSkill {
  id: string;
  name: string;
  icon: string;
  description: string;
  detail: string;
  examples: { input: string; output: string }[];
  author: string;
  isOfficial: boolean;
  version: string;
  files: Record<string, string>;
  prompt: string;
  status: string;
  sortOrder: number;
  /** Marks this skill as loaded from the local filesystem */
  isLocal: true;
  triggers: string[];
  /** Toolset ID declared in frontmatter (e.g. "xhs") — resolved by toolsets.ts */
  toolset: string;
}

/**
 * Scan the `skills/` directory and return all valid local skills.
 * Each call re-reads from disk, so file edits take effect immediately.
 */
export function loadLocalSkills(): LocalSkill[] {
  if (!isLocalSkillsEnabled()) return [];
  if (!fs.existsSync(SKILLS_DIR)) return [];

  const results: LocalSkill[] = [];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(SKILLS_DIR, { withFileTypes: true });
  } catch {
    return [];
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const skillDir = path.join(SKILLS_DIR, entry.name);
    const skillMdPath = path.join(skillDir, 'SKILL.md');
    if (!fs.existsSync(skillMdPath)) continue;

    const skillMdContent = fs.readFileSync(skillMdPath, 'utf-8');
    const { meta, body } = parseFrontmatter(skillMdContent);

    const id = String(meta.id || entry.name);
    const name = String(meta.name || entry.name);
    const icon = String(meta.icon || '📦');
    const description = String(meta.description || '');
    const author = String(meta.author || '本地');
    const version = String(meta.version || '1.0.0');
    const triggers = Array.isArray(meta.triggers)
      ? (meta.triggers as string[])
      : [];
    const toolset = String(meta.toolset || '');

    // Collect all files in the skill directory
    const files = collectFiles(skillDir);

    // Prompt: use prompt.txt if present, otherwise use SKILL.md body
    let prompt = '';
    const promptTxtPath = path.join(skillDir, 'prompt.txt');
    if (fs.existsSync(promptTxtPath)) {
      prompt = fs.readFileSync(promptTxtPath, 'utf-8');
    } else {
      prompt = body.trim();
    }

    results.push({
      id,
      name,
      icon,
      description,
      detail: body.trim().slice(0, 500),
      examples: [],
      author,
      isOfficial: author === 'Official' || author === '官方',
      version,
      files,
      prompt,
      status: 'published',
      sortOrder: 0,
      isLocal: true,
      triggers,
      toolset,
    });
  }

  return results;
}

/**
 * Load a single local skill by ID.
 * Returns null if not found on disk.
 */
export function loadLocalSkill(skillId: string): LocalSkill | null {
  return loadLocalSkills().find(s => s.id === skillId) || null;
}
