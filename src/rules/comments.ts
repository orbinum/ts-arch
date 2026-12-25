import { headerOf, isDirective, lineOf, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `comments`: a file's only comment is its header. A tool directive (`isDirective`) is code, not a
 * comment, and stays where the tool reads it. Every other comment says its piece in the header,
 * under the name of what it is about.
 */
export function comments(file: SourceFile): Violation[] {
  const head = headerOf(file);
  return file.comments
    .filter((c) => c !== head && !isDirective(c))
    .map((c) => ({
      rule: 'comments',
      file: file.rel,
      line: lineOf(file.text, c.start),
      message: 'a comment outside the header: say it in the header',
    }));
}
