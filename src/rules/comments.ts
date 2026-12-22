import { headerOf, lineOf, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `comments`: a file's only comment is its header. A tool directive (`@ts-expect-error`,
 * `oxlint-disable-next-line`, `@vitest-environment`, `/// <reference>`, `@vite-ignore`) is code,
 * not a comment, and stays where the tool reads it. Every other comment says its piece in the
 * header, under the name of what it is about.
 */
const DIRECTIVE =
  /^\s*(@ts-expect-error|@ts-ignore|@ts-nocheck|oxlint-disable|oxlint-enable|eslint-disable|eslint-enable|@vitest-environment|@vite-ignore|[#@]__PURE__|\/ <reference )/;

export function comments(file: SourceFile): Violation[] {
  const head = headerOf(file);
  return file.comments
    .filter((c) => c !== head && !DIRECTIVE.test(c.value))
    .map((c) => ({
      rule: 'comments',
      file: file.rel,
      line: lineOf(file.text, c.start),
      message: 'a comment outside the header: say it in the header',
    }));
}
