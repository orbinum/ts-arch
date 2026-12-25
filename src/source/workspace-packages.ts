import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { packageDir } from './package-dir.js';

/**
 * The packages `patterns` name under `root`, as their directory from it (`packageDir`), in order
 * and once each, however they are spelled: `"."` is the root itself, `"group/*"` every folder of
 * `group/`, anything else that one folder. Only a folder with a `src/` folder is a package.
 */
export function workspacePackages(root: string, patterns: readonly string[]): string[] {
  const found = patterns.flatMap((written) => {
    const pattern = written.replace(/\/+$/, '');
    if (!pattern.endsWith('/*')) return [pattern];
    const group = pattern.slice(0, -2);
    if (!isFolder(join(root, group))) return [];
    return readdirSync(join(root, group))
      .toSorted()
      .map((name) => `${group}/${name}`);
  });
  return [...new Set(found.map((path) => packageDir(root, path)))].filter((pkg) =>
    isFolder(join(root, pkg, 'src')),
  );
}

function isFolder(path: string): boolean {
  return existsSync(path) && statSync(path).isDirectory();
}
