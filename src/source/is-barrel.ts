import type { SourceFile } from './source-file.js';

/** Whether `file` is a barrel: an `index.ts` or `index.tsx`, a folder's public face. */
export function isBarrel(file: SourceFile): boolean {
  return /(^|\/)index\.tsx?$/.test(file.path);
}
