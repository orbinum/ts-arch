import type { Comment } from 'oxc-parser';
import type { SourceFile } from './source-file.js';

/**
 * A file's header: the JSDoc block (`/** … *\/`) after its imports and before its first other
 * statement, or at its top when it imports nothing. Null when it has none. Imports are the
 * statements before the first one that is not an import: code that comes first leaves no place
 * for a header.
 */
export function headerOf(file: SourceFile): Comment | null {
  const body = file.program.body;
  const code = body.find((s) => s.type !== 'ImportDeclaration');
  const limit = code?.start ?? file.text.length;
  const importsEnd = body
    .filter((s) => s.type === 'ImportDeclaration' && s.start < limit)
    .reduce((end, s) => Math.max(end, s.end), 0);
  return (
    file.comments.find(
      (c) =>
        c.type === 'Block' && c.value.startsWith('*') && c.start >= importsEnd && c.end <= limit,
    ) ?? null
  );
}
