import { posix } from 'node:path';
import type { SourceFile } from './source-file.js';

/**
 * The relative imports of `file` (`import`, `export … from`), each resolved against `paths` (every
 * file of its package, as `SourceFile.path`): `dir` when it names a folder (its `index.ts`), `file`
 * when it names a file, with the folder or file it reaches and the offset it is written at. A
 * `.js` suffix names the TypeScript file it compiles from. An import that reaches neither (a
 * stylesheet, JSON, an asset) is left out.
 *
 * `RelativeImport.target`: a file's path with its extension, or a folder's without a trailing `/`.
 */
export interface RelativeImport {
  kind: 'file' | 'dir';
  target: string;
  at: number;
}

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
    const path = posix.join(posix.dirname(file.path), source.value);
    if (/\.tsx?$/.test(path)) {
      if (paths.has(path)) {
        const dir = posix.dirname(path);
        if (/^index\.tsx?$/.test(posix.basename(path)))
          out.push({ kind: 'dir', target: dir, at: s.start });
        else out.push({ kind: 'file', target: path, at: s.start });
      }
      continue;
    }
    const base = path.replace(/\.(js|jsx|mjs)$/, '');
    const bare = base.replace(/\/index$/, '');
    if (['.ts', '.tsx'].some((ext) => paths.has(`${base}${ext}`)) && !base.endsWith('/index'))
      out.push({
        kind: 'file',
        target: paths.has(`${base}.ts`) ? `${base}.ts` : `${base}.tsx`,
        at: s.start,
      });
    else if (['/index.ts', '/index.tsx'].some((ext) => paths.has(`${bare}${ext}`)))
      out.push({ kind: 'dir', target: bare, at: s.start });
  }
  return out;
}
