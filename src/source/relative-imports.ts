import { posix } from 'node:path';
import type { SourceFile } from './source-file.js';

/**
 * The relative imports of `file` (`import`, `export … from`), each resolved against `paths` (every
 * file of its package, as `SourceFile.path`): `dir` when it names a folder (its `index.ts`), `file`
 * when it names a file, with the folder or file it reaches and the offset it is written at. A
 * `.js` suffix names the TypeScript file it compiles from; a `.ts` or `.tsx` one, that very file.
 * An import that reaches neither (a stylesheet, JSON, an asset) is left out.
 *
 * `RelativeImport.target`: a file's path with its extension, or a folder's without a trailing `/`.
 *
 * `INDEX`: a folder's barrel, which stands for the folder however the import spells it.
 */
export interface RelativeImport {
  kind: 'file' | 'dir';
  target: string;
  at: number;
}

const INDEX = /\/index\.tsx?$/;

export function relativeImports(file: SourceFile, paths: ReadonlySet<string>): RelativeImport[] {
  const out: RelativeImport[] = [];
  for (const s of file.program.body) {
    const source =
      s.type === 'ImportDeclaration' ||
      s.type === 'ExportAllDeclaration' ||
      s.type === 'ExportNamedDeclaration'
        ? s.source
        : null;
    if (!source || typeof source.value !== 'string' || !source.value.startsWith('.')) continue;
    const named = posix.join(posix.dirname(file.path), source.value);
    const base = named.replace(/\.(js|jsx|mjs)$/, '');
    const reached = [
      named,
      `${base}.ts`,
      `${base}.tsx`,
      `${base}/index.ts`,
      `${base}/index.tsx`,
    ].find((path) => paths.has(path));
    if (reached === undefined) continue;
    if (INDEX.test(reached)) out.push({ kind: 'dir', target: posix.dirname(reached), at: s.start });
    else out.push({ kind: 'file', target: reached, at: s.start });
  }
  return out;
}
