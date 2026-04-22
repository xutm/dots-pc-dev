/**
 * Toolset registry — maps toolset IDs declared in skill manifests
 * to tool factory functions.
 *
 * Skills declare their required toolset in SKILL.md frontmatter:
 *   toolset: xhs
 *
 * The chat runtime resolves active skills' toolsets and merges
 * them into the tool dict dynamically. No more hard-coded if-chains.
 */

import { createXhsTools } from './xhs-tools';

type ToolFactory = () => Record<string, unknown>;

const REGISTRY: Record<string, ToolFactory> = {
  xhs: createXhsTools,
};

/**
 * Given a list of toolset IDs (from active skills' manifests),
 * instantiate and merge all matching tool dicts.
 */
export function resolveToolsets(toolsetIds: string[]): Record<string, unknown> {
  const tools: Record<string, unknown> = {};
  const seen = new Set<string>();

  for (const id of toolsetIds) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const factory = REGISTRY[id];
    if (factory) Object.assign(tools, factory());
  }

  return tools;
}
