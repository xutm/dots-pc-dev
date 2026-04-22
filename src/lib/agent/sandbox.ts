import { Sandbox } from '@vercel/sandbox';

// In-memory cache: conversationId -> sandbox instance
const sandboxes = new Map<string, Sandbox>();

/**
 * Get or create a sandbox for the given conversationId.
 * Use this for tool execution where a sandbox must exist.
 */
export async function getSandbox(conversationId: string): Promise<Sandbox> {
  const existing = sandboxes.get(conversationId);

  if (existing && existing.status === 'running') {
    return existing;
  }

  // Clean up stale reference
  if (existing) {
    sandboxes.delete(conversationId);
  }

  const sandbox = await Sandbox.create({
    runtime: 'node24',
    resources: { vcpus: 2 },
    timeout: 300_000, // 5 minutes auto-terminate
  });

  sandboxes.set(conversationId, sandbox);
  return sandbox;
}

/**
 * Get an existing running sandbox. Returns null if not found or not running.
 * Use this for read-only operations that should NOT create a new sandbox.
 */
export function getExistingSandbox(conversationId: string): Sandbox | null {
  const existing = sandboxes.get(conversationId);
  if (existing && existing.status === 'running') {
    return existing;
  }
  // Clean up stale reference
  if (existing) {
    sandboxes.delete(conversationId);
  }
  return null;
}

export function removeSandbox(conversationId: string) {
  const sandbox = sandboxes.get(conversationId);
  if (sandbox) {
    sandbox.stop({ blocking: false }).catch(() => {});
    sandboxes.delete(conversationId);
  }
}

/**
 * Schedule sandbox cleanup after a delay.
 * Gives time for file reading (e.g. SkillCard pre-load) before stopping.
 */
export function scheduleSandboxCleanup(conversationId: string, delayMs = 60_000) {
  setTimeout(() => {
    const sandbox = sandboxes.get(conversationId);
    if (sandbox && sandbox.status === 'running') {
      console.log(`[Sandbox] Auto-stopping sandbox for ${conversationId}`);
      sandbox.stop({ blocking: false }).catch(() => {});
      sandboxes.delete(conversationId);
    }
  }, delayMs);
}
