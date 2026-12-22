import { headerOf, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `header`: a file opens with its JSDoc header, right after its imports (`headerOf`): what it is
 * and what a reader needs about each thing in it.
 */
export function header(file: SourceFile): Violation[] {
  if (headerOf(file) !== null) return [];
  return [
    {
      rule: 'header',
      file: file.rel,
      line: 1,
      message: 'no header: open the file with a JSDoc block right after its imports',
    },
  ];
}
