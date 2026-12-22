import { describe, expect, it } from 'vitest';
import { header } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/** A file opens with its JSDoc header, right after its imports. */
describe('header', () => {
  it('passes a header after the imports, or at the top with none', () => {
    expect(
      header(sourceOf('src/a.ts', "import x from './x';\n/** h */\nexport const a = x;")),
    ).toEqual([]);
    expect(header(sourceOf('src/a.ts', '/** h */\nexport const a = 1;'))).toEqual([]);
  });

  it('flags a file with no JSDoc, a plain block, or code before its doc', () => {
    for (const text of [
      'export const a = 1;',
      '/* h */\nexport const a = 1;',
      "import x from './x';\nconst y = x;\n/** h */\nexport const a = y;",
    ]) {
      expect(header(sourceOf('src/a.ts', text))).toEqual([
        expect.objectContaining({ rule: 'header', file: 'packages/demo/src/a.ts', line: 1 }),
      ]);
    }
  });
});
