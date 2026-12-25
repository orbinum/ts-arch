import { describe, expect, it } from 'vitest';
import { barrels } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/** A barrel only re-exports. */
describe('barrels', () => {
  it('passes imports and re-exports', () => {
    const text = [
      '/** h */',
      "import { a } from './a';",
      "export * from './b';",
      "export { c, type D } from './c';",
      'export { a };',
    ].join('\n');
    expect(barrels(sourceOf('src/x/index.ts', text))).toEqual([]);
  });

  it('flags a declaration or code in a barrel, and only in one', () => {
    const text = '/** h */\nexport const a = 1;\nconsole.log(a);';
    expect(barrels(sourceOf('src/x/index.ts', text)).map((v) => v.line)).toEqual([2, 3]);
    expect(barrels(sourceOf('src/x/a.ts', text))).toEqual([]);
  });

  it('passes a use client', () => {
    const text = "'use client';\n/** h */\nexport { a } from './a';";
    expect(barrels(sourceOf('src/x/index.mts', text))).toEqual([]);
  });
});
