import { describe, expect, it } from 'vitest';
import { imports } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/** Entering another folder goes through its barrel. */
describe('imports', () => {
  const paths = new Set([
    'src/a/index.ts',
    'src/a/one.ts',
    'src/a/sub/index.ts',
    'src/a/sub/deep.ts',
    'src/b/index.ts',
    'src/b/two.tsx',
    'src/base.ts',
  ]);
  const found = (path: string, text: string) => imports(sourceOf(path, text), paths);

  it('passes its own folder, a barrel, an ancestor folder, and what is not a module here', () => {
    const text = [
      "import { x } from './one';",
      "import { y } from '../b';",
      "import { z } from './sub/index';",
      "import { w } from '../base';",
      "import data from './data.json';",
      "import { e } from 'external/deep';",
    ].join('\n');
    expect(found('src/a/one.ts', text)).toEqual([]);
    expect(found('src/a/sub/deep.ts', "import { x } from '../one';")).toEqual([]);
  });

  it('follows an import that spells its TypeScript extension', () => {
    const text = "import { t } from '../b/two.tsx';\nimport { y } from '../b/index.ts';";
    expect(found('src/a/one.ts', text)).toEqual([
      expect.objectContaining({ line: 1, message: expect.stringContaining('src/b/two.tsx') }),
    ]);
  });

  it('flags a file of a sibling or child folder, by line', () => {
    const text = "import { t } from '../b/two';\nexport { d } from './sub/deep';";
    expect(found('src/a/one.ts', text)).toEqual([
      expect.objectContaining({
        rule: 'imports',
        line: 1,
        message: expect.stringContaining('src/b/two.tsx'),
      }),
      expect.objectContaining({
        rule: 'imports',
        line: 2,
        message: expect.stringContaining('src/a/sub'),
      }),
    ]);
  });

  it('leaves an import expression alone, and follows a require', () => {
    const text = "const a = () => import('../b/two');\nconst b = require('../b/two');";
    expect(found('src/a/one.ts', text).map((v) => v.line)).toEqual([2]);
  });
});
