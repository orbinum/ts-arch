import { posix } from 'node:path';
import { lineOf, relativeImports, type RelativeImport, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `imports`: an import that enters another folder goes through its barrel: `../crypto`, never
 * `../crypto/bytes`, nor `./sub/file`. That is what lets a folder move a file without touching
 * whoever uses it. A file of the same folder, or of a folder it sits in, is imported as itself:
 * that folder's barrel re-exports the importer, so going through it would be a cycle. An
 * `import('…')` expression is left alone: it loads one file on its own, which a barrel would undo.
 *
 * `paths`: the files of its package, as `SourceFile.path`.
 *
 * `workspace`: the files of every package, as `SourceFile.rel`, for the relative imports that leave
 * the package.
 *
 * `isPast`: whether `i`, written in the file `from`, enters a folder past its barrel.
 */
export function imports(
  file: SourceFile,
  paths: ReadonlySet<string>,
  workspace: ReadonlySet<string> = new Set(),
): Violation[] {
  const inside = relativeImports(file, paths);
  const outside = relativeImports(file, workspace, file.rel).filter(
    (i) => !inside.some((own) => own.at === i.at),
  );
  return [
    ...inside.filter((i) => isPast(i, file.path)),
    ...outside.filter((i) => isPast(i, file.rel)),
  ].map((i) => ({
    rule: 'imports',
    file: file.rel,
    line: lineOf(file.text, i.at),
    message: `imports ${i.target} past its folder's barrel: import ${posix.dirname(i.target)} instead`,
  }));
}

function isPast(i: RelativeImport, from: string): boolean {
  const here = posix.dirname(from);
  const there = posix.dirname(i.target);
  return i.kind === 'file' && !i.lazy && there !== here && !here.startsWith(`${there}/`);
}
