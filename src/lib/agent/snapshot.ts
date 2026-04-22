import { db } from '@/lib/db';
import { sandboxSnapshots } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';
import { getExistingSandbox } from './sandbox';

/**
 * Read all files from a running sandbox and save to database.
 * Should be called after AI finishes using the sandbox.
 */
export async function saveSandboxSnapshot(conversationId: string): Promise<boolean> {
  const sandbox = getExistingSandbox(conversationId);
  if (!sandbox) return false;

  try {
    const result = await sandbox.runCommand('find', ['.', '-type', 'f', '-not', '-name', '*.tar.gz']);
    const stdout = await result.stdout();
    const filePaths = stdout.trim().split('\n').filter(Boolean).map(p => p.replace(/^\.\//, ''));

    const files: Record<string, string> = {};
    for (const path of filePaths) {
      try {
        const buf = await sandbox.readFileToBuffer({ path });
        if (buf) {
          files[path] = buf.toString('utf-8');
        }
      } catch {}
    }

    if (Object.keys(files).length === 0) return false;

    await db.insert(sandboxSnapshots).values({
      conversationId,
      files: JSON.stringify(files),
    });

    console.log(`[Snapshot] Saved ${Object.keys(files).length} files for ${conversationId}`);
    return true;
  } catch (err) {
    console.error('[Snapshot] Failed to save:', err);
    return false;
  }
}

/**
 * Get the latest sandbox snapshot files for a conversation from the database.
 */
export async function getSnapshotFiles(conversationId: string): Promise<Record<string, string>> {
  try {
    const [row] = await db
      .select()
      .from(sandboxSnapshots)
      .where(eq(sandboxSnapshots.conversationId, conversationId))
      .orderBy(desc(sandboxSnapshots.createdAt))
      .limit(1);

    if (!row) return {};
    const raw: Record<string, string> = JSON.parse(row.files);
    // Strip directory prefix from file paths (e.g. "skill-id/SKILL.md" → "SKILL.md")
    const cleaned: Record<string, string> = {};
    for (const [path, content] of Object.entries(raw)) {
      const name = path.includes('/') ? path.split('/').pop()! : path;
      cleaned[name] = content;
    }
    return cleaned;
  } catch {
    return {};
  }
}
