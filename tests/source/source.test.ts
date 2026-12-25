import { mkdirSync, rmdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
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

  it('names a package once however it is spelled, and takes no file for a folder', () => {
    const root = tempTree({
      'src/index.ts': '',
      'packages/a/src/index.ts': '',
      'packages/file/src': '',
      'packages/README.md': '',
      group: '',
    });
    const spelled = ['./packages/a', 'packages/a/', 'packages//a', 'packages/x/../a', 'packages/a'];
    for (const one of spelled) expect(workspacePackages(root, [one])).toEqual(['packages/a']);
    expect(workspacePackages(root, [...spelled, './packages/*', 'packages/*/'])).toEqual([
      'packages/a',
    ]);
    expect(workspacePackages(root, ['./', '.'])).toEqual(['.']);
    expect(workspacePackages(root, ['packages/file', 'group/*', 'group'])).toEqual([]);
  });

  it('lists the TypeScript files of a folder in order, skipping declarations and node_modules', () => {
    const root = tempTree({
      'packages/a/src/b.ts': 'export const b = 1;',
      'packages/a/src/a/x.tsx': 'export const x = <div />;',
      'packages/a/src/types.d.ts': 'declare const t: number;',
      'packages/a/src/style.css': '',
      'packages/a/src/dist/y.mts': '',
      'packages/a/src/coverage/c.cts': '',
      'packages/a/src/types.d.mts': '',
      'packages/a/src/node_modules/z.ts': '',
    });
    expect(listSources(root, 'packages/a', 'src').map((f) => f.rel)).toEqual([
      'packages/a/src/a/x.tsx',
      'packages/a/src/b.ts',
      'packages/a/src/coverage/c.cts',
      'packages/a/src/dist/y.mts',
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
      { kind: 'file', target: 'src/a/two.tsx', at: 0, lazy: false },
      { kind: 'dir', target: 'src/b', at: 27, lazy: false },
    ]);
    const nodeNext = sourceOf(
      'src/a/one.ts',
      "import { t } from './two.js';\nexport * from '../b/index.js';",
    );
    expect(relativeImports(nodeNext, paths)).toEqual([
      { kind: 'file', target: 'src/a/two.tsx', at: 0, lazy: false },
      { kind: 'dir', target: 'src/b', at: 30, lazy: false },
    ]);
  });

  it('resolves a TypeScript suffix to exactly the file it names', () => {
    const paths = new Set([
      'src/a/one.ts',
      'src/a/two.tsx',
      'src/a/both.ts',
      'src/a/both.tsx',
      'src/b/index.ts',
    ]);
    const reached = (specifier: string) =>
      relativeImports(sourceOf('src/a/one.ts', `import '${specifier}';`), paths).map(
        (i) => `${i.kind} ${i.target}`,
      );
    expect(reached('./two.tsx')).toEqual(['file src/a/two.tsx']);
    expect(reached('./both.ts')).toEqual(['file src/a/both.ts']);
    expect(reached('./both.tsx')).toEqual(['file src/a/both.tsx']);
    expect(reached('../b/index.ts')).toEqual(['dir src/b']);
    expect(reached('./two.ts')).toEqual([]);
    expect(reached('../b/index.tsx')).toEqual([]);
  });

  it('counts a line for each ECMAScript terminator, a CRLF as one', () => {
    for (const end of ['\n', '\r', '\r\n', '\u2028', '\u2029']) {
      const text = `a${end}${end}b`;
      expect(lineOf(text, 0)).toBe(1);
      expect(lineOf(text, text.indexOf('b'))).toBe(3);
    }
    expect(lineOf('a\r\nb', 2)).toBe(1);
    expect(lineOf('a\n\rb', 3)).toBe(3);
  });

  it('follows a linked folder but not a cycle, and passes over a link to nothing', () => {
    const root = tempTree({ 'src/a.ts': '', 'shared/b.ts': '' });
    const link = (to: string, at: string) =>
      symlinkSync(join(root, to), join(root, at), 'junction');
    link('src', 'src/again');
    link('shared', 'src/shared');
    mkdirSync(join(root, 'gone'));
    link('gone', 'src/gone');
    link('gone', 'tests');
    rmdirSync(join(root, 'gone'));
    expect(listSources(root, '.', 'src').map((f) => f.path)).toEqual([
      'src/a.ts',
      'src/shared/b.ts',
    ]);
    expect(listSources(root, '.', 'tests')).toEqual([]);
  });

  it('refuses a source it cannot read', () => {
    const root = tempTree({ 'src/a.ts': '' });
    mkdirSync(join(root, 'gone'));
    symlinkSync(join(root, 'gone'), join(root, 'src/b.ts'), 'junction');
    rmdirSync(join(root, 'gone'));
    expect(() => listSources(root, '.', 'src')).toThrow('b.ts');
  });

  it('reads every form an import takes', () => {
    const text = [
      "import t = require('./two');",
      "export type T = import('./two').T;",
      'export const lazy = () => import(`./two`);',
      "export const r = require('./two');",
      "export const none = [require(...a), require(), import(t), import(`./${t}`), other('./two')];",
      'import n = t.n;',
    ].join('\n');
    const file = sourceOf('src/a/one.ts', text);
    const found = relativeImports(file, new Set(['src/a/two.ts']));
    expect(found.map((i) => [lineOf(text, i.at), i.lazy])).toEqual([
      [1, false],
      [2, false],
      [3, true],
      [4, false],
    ]);
  });

  it('resolves a trailing slash to a folder only, and .mjs and .cjs to their sources', () => {
    const paths = new Set(['src/b.ts', 'src/b/index.mts', 'src/a/m.mts', 'src/a/c.cts']);
    const reached = (specifier: string) =>
      relativeImports(sourceOf('src/a/one.ts', `import '${specifier}';`), paths).map(
        (i) => `${i.kind} ${i.target}`,
      );
    expect(reached('../b/')).toEqual(['dir src/b']);
    expect(reached('../b')).toEqual(['file src/b.ts']);
    expect(reached('./m.mjs')).toEqual(['file src/a/m.mts']);
    expect(reached('./c.cjs')).toEqual(['file src/a/c.cts']);
  });
});
