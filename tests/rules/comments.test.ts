import { describe, expect, it } from 'vitest';
import { comments } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/** A file's only comment is its header; tool directives are code. */
describe('comments', () => {
  const lines = (text: string) => comments(sourceOf('src/a.tsx', text)).map((v) => v.line);

  it('flags every comment past the header, whatever its kind', () => {
    const text = [
      '/** h */',
      '// note',
      'const a = 1; // end',
      'const b = /* x */ 2;',
      '/** doc */',
      'export const c = () => <div>{/* jsx */}</div>;',
    ].join('\n');
    expect(lines(text)).toEqual([2, 3, 4, 5, 6]);
  });

  it('names the line of a comment whatever ends the lines before it', () => {
    for (const end of ['\r', '\r\n', '\u2028', '\u2029'])
      expect(lines(['/** h */', '// note', 'const a = 1; // end'].join(end))).toEqual([2, 3]);
  });

  it('passes directives, and slashes inside strings, templates, regexes and JSX text', () => {
    const text = [
      '/** h */',
      '// @ts-expect-error: reason',
      "const a: number = 'x';",
      '// oxlint-disable-next-line no-console',
      "const s = 'https://x' + `/* ${'//'} */`;",
      'const r = /\\/\\//;',
      "export const v = () => <a>don't // this</a>;",
      '/// <reference types="vite/client" />',
    ].join('\n');
    expect(lines(text)).toEqual([]);
  });
});
