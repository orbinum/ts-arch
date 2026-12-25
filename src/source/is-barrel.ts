import type { SourceFile } from './source-file.js';

/** Whether `file` is a barrel: an `index.ts` (or `.tsx`, `.mts`, `.cts`), a folder's public face. */
export function isBarrel(file: SourceFile): boolean {
  return /(^|\/)index\.(tsx?|[cm]ts)$/.test(file.path);
}
