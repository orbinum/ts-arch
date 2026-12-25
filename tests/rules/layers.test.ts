import { describe, expect, it } from 'vitest';
import { layers } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/** A layer imports only from layers of a lower rank. */
describe('layers', () => {
  const paths = new Set([
    'src/index.ts',
    'src/low/index.ts',
    'src/mid/index.ts',
    'src/mid/m.ts',
    'src/top/index.ts',
    'src/main.ts',
  ]);
  const ranks = { low: 1, mid: 2, top: 3 };
  const found = (path: string, text: string, r: Record<string, number> = ranks) =>
    layers(sourceOf(path, text), paths, r).map((v) => v.message);

  it('requires a rank even when the folder name is inherited from Object', () => {
    expect(found('src/constructor/main.ts', '')).toEqual([
      'layer constructor has no rank in arch.config.json: rank it',
    ]);
    expect(found('src/constructor/main.ts', '', { constructor: 0 })).toEqual([]);
  });

  it('passes imports downward, within a layer, and from the top of src', () => {
    expect(
      found('src/mid/m.ts', "import { a } from '../low';\nimport { b } from './index';"),
    ).toEqual([]);
    expect(found('src/main.ts', "import { a } from './top';")).toEqual([]);
  });

  it('flags an import upward or sideways, of the package top, and an unranked layer', () => {
    expect(found('src/mid/m.ts', "import { a } from '../top';")).toEqual([
      'layer mid (rank 2) imports top (rank 3): only from a lower rank',
    ]);
    expect(found('src/mid/m.ts', "import { a } from '..';")).toEqual([
      "layer mid imports the package's top",
    ]);
    expect(found('src/mid/m.ts', "import { a } from '../low';", { low: 1 })).toEqual([
      'layer mid has no rank in arch.config.json: rank it',
    ]);
  });
});
