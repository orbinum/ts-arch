import { describe, expect, it } from 'vitest';
import { responsibility } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/** One exported function or class per file; its types and constants may sit beside it. */
describe('responsibility', () => {
  const found = (text: string, path = 'src/a.ts') => responsibility(sourceOf(path, text));

  it('passes one function with its types, constants and private helpers', () => {
    const text = [
      'export interface Options { a: number }',
      'export type Out = string;',
      'export const LIMIT = 3;',
      'export let later;',
      'export const { x, y } = { x: 1, y: () => 2 };',
      'const helper = () => 1;',
      'const TABLE = { a: 1 };',
      'export { TABLE };',
      "export { helper as 'h' } from './other';",
      "export { 'q' as r } from './other';",
      'export function run(o: Options): Out { return String(o.a + helper()); }',
    ].join('\n');
    expect(found(text)).toEqual([]);
  });

  it('counts functions, arrow consts, classes and default exports, through lists too', () => {
    const text = [
      'export function a() {}',
      'export const b = (() => 1) as () => number;',
      'export class C {}',
      'function d() {}',
      'export { d };',
      'export default function () {}',
    ].join('\n');
    expect(found(text)).toEqual([
      expect.objectContaining({
        rule: 'responsibility',
        line: 2,
        message: '5 exported functions or classes (a, b, C, d, default): one per file',
      }),
    ]);
  });

  it('counts an anonymous default arrow, and leaves barrels alone', () => {
    expect(found('export function a() {}\nexport default () => 1;')).toHaveLength(1);
    expect(found('export function a() {}\nexport function b() {}', 'src/x/index.ts')).toEqual([]);
  });

  it('counts a default export by name, and a function once however many names it has', () => {
    expect(found('function a() {}\nexport function b() {}\nexport default a;')).toHaveLength(1);
    expect(found('export function a() {}\nexport { a as b };\nexport default a;')).toEqual([]);
    expect(found('export function a() {}\nconst LIMIT = 1;\nexport default LIMIT;')).toEqual([]);
  });
});
