import { isBarrel, lineOf, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `barrels`: a barrel (`index.ts`) only re-exports what its folder holds: imports, `export … from`,
 * and `export { … }` of what it imported. Any declaration or code belongs in a file of its own; a
 * `'use client'` is neither.
 */
export function barrels(file: SourceFile): Violation[] {
  if (!isBarrel(file)) return [];
  return file.program.body
    .filter((s) => {
      if (s.type === 'ImportDeclaration' || s.type === 'ExportAllDeclaration') return false;
      if ('directive' in s && s.directive) return false;
      return !(s.type === 'ExportNamedDeclaration' && s.declaration === null);
    })
    .map((s) => ({
      rule: 'barrels',
      file: file.rel,
      line: lineOf(file.text, s.start),
      message: 'a barrel only re-exports: move this into a file of its own',
    }));
}
