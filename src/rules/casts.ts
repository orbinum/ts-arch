import { Visitor, type TSType } from 'oxc-parser';
import { lineOf, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `casts`: every cast (`x as T`, `<T>x`) has its own `SAFETY:` paragraph in the file's header,
 * saying what guarantees it: a cast is where the compiler stops checking, so it is where a reason
 * is written down. Counted: a file with more casts than `SAFETY:` notes reports the casts past
 * the count. `as const` and `as unknown` (the widening half of a double cast) assert nothing and
 * are not counted; `satisfies` is not a cast.
 *
 * `SAFETY`: one note, wherever it sits in a comment.
 */
const SAFETY = /SAFETY:/g;

export function casts(file: SourceFile): Violation[] {
  const found: number[] = [];
  const check = (start: number, type: TSType) => {
    if (type.type === 'TSUnknownKeyword') return;
    if (
      type.type === 'TSTypeReference' &&
      type.typeName.type === 'Identifier' &&
      type.typeName.name === 'const'
    )
      return;
    found.push(start);
  };
  new Visitor({
    TSAsExpression: (n) => check(n.start, n.typeAnnotation),
    TSTypeAssertion: (n) => check(n.start, n.typeAnnotation),
  }).visit(file.program);
  const notes = file.comments.reduce((n, c) => n + (c.value.match(SAFETY)?.length ?? 0), 0);
  return found.slice(notes).map((offset) => ({
    rule: 'casts',
    file: file.rel,
    line: lineOf(file.text, offset),
    message:
      'a cast with no SAFETY: note: add one to the header saying what guarantees it, or use satisfies or a type predicate',
  }));
}
