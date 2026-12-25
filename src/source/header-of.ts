import type { Comment, Program } from 'oxc-parser';
import { isDirective } from './is-directive.js';
import type { SourceFile } from './source-file.js';

/**
 * A file's header: the JSDoc block (`/** … *\/`) after its imports and before its first other
 * statement, or at its top when it imports nothing. Null when it has none: a block that says
 * nothing, or only holds a tool directive, is no header. Imports are the statements before the
 * first one that is not an import: code that comes first leaves no place for a header. A
 * `'use client'` at the top is not code, and `import x = require()` is an import.
 *
 * `isImport`: whether a statement is one of either kind.
 */
export function headerOf(file: SourceFile): Comment | null {
  const { body } = file.program;
  const code = body.find((s) => !isImport(s) && !('directive' in s && s.directive));
  const limit = code?.start ?? file.text.length;
  const importsEnd = body
    .filter((s) => isImport(s) && s.start < limit)
    .reduce((end, s) => Math.max(end, s.end), 0);
  return (
    file.comments.find(
      (c) =>
        c.type === 'Block' &&
        c.value.startsWith('*') &&
        /[^\s*]/.test(c.value) &&
        !isDirective(c) &&
        c.start >= importsEnd &&
        c.end <= limit,
    ) ?? null
  );
}

function isImport(s: Program['body'][number]): boolean {
  return s.type === 'ImportDeclaration' || s.type === 'TSImportEqualsDeclaration';
}
