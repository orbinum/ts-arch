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

  it('flags a new wherever the module works it out as it loads', () => {
    for (const text of [
      'const a = new C() as D;',
      'const a = <D>new C();',
      'const a = (new C())!;',
      'const a = new C() satisfies D;',
      'const a = await new C();',
      'const a = g ?? new C();',
      'const a = g ? 1 : new C();',
      'const a = [1, , ...b, new C()];',
      'new C();',
      'export default new C();',
      'class K { static i = new K(); j = new K(); static k; static { f(); } }',
      'export default class { static #i = new K(); }',
    ])
      expect(found(text), text).toHaveLength(1);
  });

  it('passes a default export that builds nothing', () => {
    expect(found('export default () => new C();')).toEqual([]);
  });
});
