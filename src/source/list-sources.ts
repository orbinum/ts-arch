import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parseSource } from './parse-source.js';
import type { SourceFile } from './source-file.js';

/**
 * Every TypeScript file under `dir` (`src` or `tests`) of the package `pkg`, parsed, in path
 * order. Declaration files (`.d.ts`) are left out: they describe code, they are not code.
 * Folders a tool writes (`node_modules`, `dist`, `coverage`) are never entered. A package without
 * that folder has none.
 */
const TS = /\.tsx?$/;
const DECLARATION = /\.d\.ts$/;
const SKIPPED: readonly string[] = ['node_modules', 'dist', 'coverage', '.turbo', '.expo'];

export function listSources(root: string, pkg: string, dir: string): SourceFile[] {
  const base = join(root, pkg);
  const files: string[] = [];
  const walk = (at: string) => {
    let names: string[];
    try {
      names = readdirSync(at);
    } catch {
      return;
    }
    for (const name of names.toSorted()) {
      if (SKIPPED.includes(name)) continue;
      const full = join(at, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (TS.test(name) && !DECLARATION.test(name)) files.push(full);
    }
  };
  walk(join(base, dir));
  return files.map((full) =>
    parseSource(pkg, relative(base, full).split(sep).join('/'), readFileSync(full, 'utf8')),
  );
}
