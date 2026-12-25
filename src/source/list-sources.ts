import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { isFolder } from './is-folder.js';
import { parseSource } from './parse-source.js';
import type { SourceFile } from './source-file.js';

/**
 * Every TypeScript file (`.ts`, `.tsx`, `.mts`, `.cts`) under `dir` (`src` or `tests`) of the
 * package `pkg`, parsed, in path order. Declaration files (`.d.ts`) are left out: they describe
 * code, they are not code. `SKIPPED` folders, which a tool writes, are never entered. A package
 * without that folder has none. A link to a folder is followed, unless it leads back to one that
 * holds it; a link to nothing is passed over, unless it is named as a source: then it throws, as a
 * file that cannot be read does.
 */
const TS = /\.(tsx?|[cm]ts)$/;
const DECLARATION = /\.d\.[cm]?ts$/;
const SKIPPED: readonly string[] = ['node_modules', '.turbo', '.expo'];

export function listSources(root: string, pkg: string, dir: string): SourceFile[] {
  const base = join(root, pkg);
  const files: string[] = [];
  const walk = (at: string, above: readonly string[]) => {
    const real = realpathSync(at);
    if (above.includes(real)) return;
    for (const name of readdirSync(at).toSorted()) {
      if (SKIPPED.includes(name)) continue;
      const full = join(at, name);
      if (isFolder(full)) walk(full, [...above, real]);
      else if (TS.test(name) && !DECLARATION.test(name)) files.push(full);
    }
  };
  if (existsSync(join(base, dir))) walk(join(base, dir), []);
  return files.map((full) =>
    parseSource(pkg, relative(base, full).split(sep).join('/'), readFileSync(full, 'utf8')),
  );
}
