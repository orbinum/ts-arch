import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The packages `patterns` name under `root`, as their directory from it, in order and once each:
 * `"."` is the root itself, `"group/*"` every folder of `group/`, anything else that one folder.
 * Only a folder with a `src/` is a package.
 */
export function workspacePackages(root: string, patterns: readonly string[]): string[] {
  const found = patterns.flatMap((pattern) => {
    if (!pattern.endsWith('/*')) return [pattern];
    const group = pattern.slice(0, -2);
    if (!existsSync(join(root, group))) return [];
    return readdirSync(join(root, group))
      .toSorted()
      .map((name) => `${group}/${name}`);
  });
  return [...new Set(found)].filter((pkg) => existsSync(join(root, pkg, 'src')));
}
