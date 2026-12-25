import { describe, expect, it } from 'vitest';
import {
  isBarrel,
  lineOf,
  listSources,
  parseSource,
  relativeImports,
  workspacePackages,
} from '../../src/source/index.js';
import { sourceOf } from '../support/source-of.js';
import { tempTree } from '../support/temp-tree.js';

/** Reading the workspace: its packages, their files, each parsed with its comments. */
describe('source', () => {
  it('collapses overlapping package paths and requires a src directory', () => {
    const root = tempTree({ 'packages/a/src/a.ts': '', 'packages/b/src': '' });
    expect(workspacePackages(root, ['./packages/a/', 'packages/*', 'packages/a'])).toEqual([
      'packages/a',
    ]);
  });

  it('finds the packages its patterns name that have a src, once each and in order', () => {
    const root = tempTree({
      'src/index.ts': '',
      'packages/a/src/index.ts': '',
      'packages/b/package.json': '{}',
      'apps/d/src/main.ts': '',
    });
    expect(workspacePackages(root, ['packages/*', 'apps/d', 'packages/a', 'missing/*'])).toEqual([
      'packages/a',
      'apps/d',
    ]);
    expect(workspacePackages(root, ['.'])).toEqual(['.']);
  });

  it('lists the TypeScript files of a folder in order, skipping declarations and build output', () => {
    const root = tempTree({
      'packages/a/src/b.ts': 'export const b = 1;',
      'packages/a/src/a/x.tsx': 'export const x = <div />;',
      'packages/a/src/types.d.ts': 'declare const t: number;',
      'packages/a/src/style.css': '',
      'packages/a/src/dist/y.ts': '',
      'packages/a/src/node_modules/z.ts': '',
    });
    expect(listSources(root, 'packages/a', 'src').map((f) => f.rel)).toEqual([
      'packages/a/src/a/x.tsx',
      'packages/a/src/b.ts',
    ]);
    expect(listSources(root, 'packages/a', 'tests')).toEqual([]);
  });

  it('refuses a file it cannot parse, naming it', () => {
    expect(() => parseSource('packages/a', 'src/a.ts', 'const = ;')).toThrow('packages/a/src/a.ts');
    expect(parseSource('.', 'src/a.ts', '').rel).toBe('src/a.ts');
  });

  it('counts lines, tells barrels, and resolves relative imports to files and folders', () => {
    expect(lineOf('a\nb\nc', 4)).toBe(3);
    expect(isBarrel(sourceOf('src/x/index.tsx', ''))).toBe(true);
    expect(isBarrel(sourceOf('src/x/indexes.ts', ''))).toBe(false);
    const paths = new Set(['src/a/one.ts', 'src/a/two.tsx', 'src/b/index.tsx']);
    const file = sourceOf(
      'src/a/one.ts',
      "import { t } from './two';\nexport * from '../b';\nimport 'polyfill';\nconst z = 1;",
    );
    expect(relativeImports(file, paths)).toEqual([
      { kind: 'file', target: 'src/a/two.tsx', at: 0 },
      { kind: 'dir', target: 'src/b', at: 27 },
    ]);
    const nodeNext = sourceOf(
      'src/a/one.ts',
      "import { t } from './two.js';\nexport * from '../b/index.js';",
    );
    expect(relativeImports(nodeNext, paths)).toEqual([
      { kind: 'file', target: 'src/a/two.tsx', at: 0 },
      { kind: 'dir', target: 'src/b', at: 30 },
    ]);
  });
});
