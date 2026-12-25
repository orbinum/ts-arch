import { describe, expect, it } from 'vitest';
import { mockPaths } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/** A module a test mocks exists. */
describe('mockPaths', () => {
  const files = new Set([
    'packages/demo/src/a/one.ts',
    'packages/demo/src/b/index.tsx',
    'packages/demo/src/c.mjs',
    'packages/demo/src/js/index.js',
    'packages/demo/src/mjs/index.mjs',
  ]);
  const found = (text: string) =>
    mockPaths(sourceOf('tests/a/one.test.ts', text), (rel) => files.has(rel));

  it('passes a file, a folder, a .js path to its .ts source, a package and a computed path', () => {
    const text = [
      "vi.mock('../../src/a/one', () => ({}));",
      "vi.mock('../../src/b');",
      "vi.mock('../../src/a/one.js');",
      "vi.mock('../../src/c.mjs');",
      "vi.mock('../../src/js');",
      "vi.mock('../../src/mjs');",
      "vi.mock('@orbinum/wallet-sdk');",
      'vi.mock(path);',
      "other.mock('../../src/gone');",
      "vi['mock']('../../src/gone');",
    ].join('\n');
    expect(found(text)).toEqual([]);
  });

  it('flags a missing module by line, also inside a test', () => {
    const text = [
      "vi.mock('../../src/a/gone', () => ({}));",
      "it('x', async () => { await vi.importActual('../../src/b/gone'); });",
    ].join('\n');
    expect(found(text)).toEqual([
      expect.objectContaining({
        rule: 'mock-paths',
        file: 'packages/demo/tests/a/one.test.ts',
        line: 1,
        message: expect.stringContaining('vi.mock names ../../src/a/gone'),
      }),
      expect.objectContaining({
        line: 2,
        message: expect.stringContaining('vi.importActual names ../../src/b/gone'),
      }),
    ]);
  });

  it('reads a path written as an import, as a template or with a query', () => {
    const text = [
      "vi.mock(import('../../src/a/one'));",
      "vi.mock('../../src/a/one.ts?raw');",
      'vi.mock(...a);',
      'vi.mock(5);',
      'vi.mock();',
      "vi.mock(import('../../src/gone'));",
      'vi.mock(`../../src/gone`);',
      "vi.mock('../../src/gone?raw');",
    ].join('\n');
    expect(found(text).map((v) => v.line)).toEqual([6, 7, 8]);
  });
});
