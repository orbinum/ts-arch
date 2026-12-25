/** The 1-based line of `offset` in `text`. */
export function lineOf(text: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset && i < text.length; i++) {
    const c = text[i];
    if (c === '\r' || c === '\u2028' || c === '\u2029' || (c === '\n' && text[i - 1] !== '\r'))
      line++;
  }
  return line;
}
