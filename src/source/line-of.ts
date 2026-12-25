/**
 * The 1-based line of `offset` in `text`, by the terminators ECMAScript ends a line with: LF, CR,
 * U+2028 and U+2029, a CRLF counting as one.
 */
const TERMINATOR = /\r\n|[\n\r\u2028\u2029]/g;

export function lineOf(text: string, offset: number): number {
  let line = 1;
  for (const end of text.matchAll(TERMINATOR)) {
    if (end.index + end[0].length > offset) break;
    line++;
  }
  return line;
}
