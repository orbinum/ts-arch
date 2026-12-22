import { posix } from 'node:path';
import { lineOf, relativeImports, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `imports`: an import that enters another folder goes through its barrel: `../crypto`, never
 * `../crypto/bytes`, nor `./sub/file`. That is what lets a folder move a file without touching
 * whoever uses it. A file of the same folder, or of a folder it sits in, is imported as itself:
 * that folder's barrel re-exports the importer, so going through it would be a cycle.
 */
export function imports(file: SourceFile, paths: ReadonlySet<string>): Violation[] {
  const here = posix.dirname(file.path);
  return relativeImports(file, paths)
    .filter((i) => {
      if (i.kind !== 'file') return false;
      const there = posix.dirname(i.target);
      return there !== here && !here.startsWith(`${there}/`);
    })
    .map((i) => ({
      rule: 'imports',
      file: file.rel,
      line: lineOf(file.text, i.at),
      message: `imports ${i.target} past its folder's barrel: import ${posix.dirname(i.target)} instead`,
    }));
}
