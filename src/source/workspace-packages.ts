import { readdirSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';

/**
 * The packages `patterns` name under `root`, as their directory from it, in order and once each:
 * `"."` is the root itself, `"group/*"` every folder of `group/`, anything else that one folder.
 * Only a folder with a `src/` is a package.
 */
export function workspacePackages(root: string, patterns: readonly string[]): string[] {
  const found = patterns.flatMap((pattern) => {
    if (!pattern.endsWith('/*')) return [pattern];
    const group = pattern.slice(0, -2);
    if (!statSync(join(root, group), { throwIfNoEntry: false })?.isDirectory()) return [];
    return readdirSync(join(root, group))
      .toSorted()
      .map((name) => `${group}/${name}`);
  });
  const packages = found.map((pkg) => posix.normalize(pkg).replace(/\/$/, ''));
  return [...new Set(packages)].filter((pkg) =>
    statSync(join(root, pkg, 'src'), { throwIfNoEntry: false })?.isDirectory(),
  );
}
