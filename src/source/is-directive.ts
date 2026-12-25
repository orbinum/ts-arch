import type { Comment } from 'oxc-parser';

/**
 * Whether `comment` is a tool directive (`@ts-expect-error`, `oxlint-disable-next-line`,
 * `@vitest-environment`, `/// <reference>`, `@vite-ignore`): code for the tool that reads it, not
 * a comment. A JSDoc block is one only when every line it holds is: a header may carry one too.
 */
const DIRECTIVE =
  /^\s*(@ts-expect-error|@ts-ignore|@ts-nocheck|oxlint-disable|oxlint-enable|eslint-disable|eslint-enable|@vitest-environment|@vite-ignore|[#@]__PURE__|\/ <reference )/;

export function isDirective(comment: Comment): boolean {
  if (comment.type !== 'Block' || !comment.value.startsWith('*'))
    return DIRECTIVE.test(comment.value);
  const lines = comment.value.split('\n').map((line) => line.replace(/^[\s*]+/, ''));
  const written = lines.filter((line) => line !== '');
  return written.length > 0 && written.every((line) => DIRECTIVE.test(line));
}
