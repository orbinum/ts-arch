import { posix } from 'node:path';
import { moduleSpecifiers } from './module-specifiers.js';
import type { SourceFile } from './source-file.js';

/**
 * The relative imports of `file` (every form `moduleSpecifiers` reads), written in it as the file
 * `from`, each resolved against `paths` (the files there are, spelled from the same place as
 * `from`): `dir` when it names a folder (its index), `file` when it names a file, with the folder
 * or file it reaches and the offset it is written at. A `.js` suffix names the TypeScript file it
 * compiles from; a TypeScript one, that very file; a trailing `/`, only a folder. An import that
 * reaches neither (a stylesheet, JSON, an asset) is left out.
 *
 * `RelativeImport.target`: a file's path with its extension, or a folder's without a trailing `/`.
 *
 * `RelativeImport.lazy`: whether it is an `import('…')` expression, loaded when it runs.
 *
 * `INDEX`: a folder's barrel, which stands for the folder however the import spells it.
 */
export interface RelativeImport {
  kind: 'file' | 'dir';
  target: string;
  at: number;
  lazy: boolean;
}

const EXTENSIONS: readonly string[] = ['.ts', '.tsx', '.mts', '.cts'];
const INDEX = /\/index\.(tsx?|[cm]ts)$/;

export function relativeImports(
  file: SourceFile,
  paths: ReadonlySet<string>,
  from: string = file.path,
): RelativeImport[] {
  const out: RelativeImport[] = [];
  for (const { text, at, lazy } of moduleSpecifiers(file)) {
    if (!text.startsWith('.')) continue;
    const named = posix.join(posix.dirname(from), text);
    const base = named.replace(/\/$/, '').replace(/\.([cm]?js|jsx)$/, '');
    const files = named.endsWith('/') ? [] : [named, ...EXTENSIONS.map((ext) => `${base}${ext}`)];
    const reached = [...files, ...EXTENSIONS.map((ext) => `${base}/index${ext}`)].find((path) =>
      paths.has(path),
    );
    if (reached === undefined) continue;
    if (INDEX.test(reached)) out.push({ kind: 'dir', target: posix.dirname(reached), at, lazy });
    else out.push({ kind: 'file', target: reached, at, lazy });
  }
  return out;
}
