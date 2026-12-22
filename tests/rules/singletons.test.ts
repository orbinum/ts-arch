import { describe, expect, it } from 'vitest';
import { singletons } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/** No instance built at module scope; a function builds it for whoever calls it. */
describe('singletons', () => {
  const found = (text: string) => singletons(sourceOf('src/a.ts', text));

  it('passes a new inside a function, plain values and other statements', () => {
    const text = [
      'export function make() { return new Map(); }',
      'const make2 = () => new Set();',
      'export const LIMIT = 3;',
      'let later;',
      'const table = { a: 1, ...other, b() { return new Map(); } };',
      'export { make2 };',
      'export function f() {}',
    ].join('\n');
    expect(found(text)).toEqual([]);
  });

  it('flags a top-level new, exported or not, and one property deep, by line', () => {
    const text = [
      'const cache = new Map();',
      'export const store = new Store();',
      'export const deps = { svc: new Service(), n: 1 };',
    ].join('\n');
    expect(found(text).map((v) => [v.rule, v.line])).toEqual([
      ['singletons', 1],
      ['singletons', 2],
      ['singletons', 3],
    ]);
  });
});
