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
    expect(found('src/mid/m.ts', "import { a } from '../top/index.ts';")).toEqual([
      'layer mid (rank 2) imports top (rank 3): only from a lower rank',
    ]);
  });

  it('reads only the ranks declared, 0 among them', () => {
    const inherited = new Set(['src/constructor/index.ts', 'src/mid/index.ts']);
    const inPackage = (path: string, text: string, r: Record<string, number>) =>
      layers(sourceOf(path, text), inherited, r).map((v) => v.message);
    const up = "import { a } from '../mid';";
    const down = "import { a } from '../constructor';";
    expect(inPackage('src/constructor/c.ts', up, { mid: 2 })).toEqual([
      'layer constructor has no rank in arch.config.json: rank it',
    ]);
    const odd = Object.create({ constructor: 5 });
    expect(inPackage('src/mid/m.ts', down, Object.assign(odd, { mid: 2 }))).toEqual([]);
    expect(inPackage('src/constructor/c.ts', up, { constructor: 0, mid: 0 })).toEqual([
      'layer constructor (rank 0) imports mid (rank 0): only from a lower rank',
    ]);
    expect(inPackage('src/mid/m.ts', down, { constructor: 0, mid: 1 })).toEqual([]);
  });
});
