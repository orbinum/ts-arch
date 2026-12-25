import { describe, expect, it } from 'vitest';
import { header } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/**
 * A file opens with its JSDoc header, right after its imports.
 *
 * `VITEST`: its directive, in two parts: Vitest reads this file for it.
 */
const VITEST = ['@vitest', 'environment'].join('-');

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

  it('takes a use client and an import = for what they are, not code', () => {
    for (const text of [
      "'use client';\nimport x from './x';\n/** h */\nexport const a = x;",
      "'use client';\n/** h */\nexport const a = 1;",
      "import x = require('./x');\n/** h */\nexport const a = x;",
    ])
      expect(header(sourceOf('src/a.ts', text))).toEqual([]);
  });

  it('takes no empty block or directive for a header, unless it says more', () => {
    for (const text of ['/** */', '/**\n *\n */', `/** ${VITEST} jsdom */`])
      expect(header(sourceOf('src/a.ts', text))).toHaveLength(1);
    const both = `/**\n * ${VITEST} jsdom\n * What it tests.\n */`;
    expect(header(sourceOf('src/a.ts', both))).toEqual([]);
  });
});
