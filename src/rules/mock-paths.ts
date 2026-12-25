import { posix } from 'node:path';
import { Visitor } from 'oxc-parser';
import { lineOf, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `mockPaths`: a relative module that `vi.mock`, `vi.doMock`, `vi.unmock`, `vi.importActual` or
 * `vi.importMock` names exists. TypeScript reads that path as a plain string, and Vitest mocks a
 * module that is not there without a word, so a test whose module moved runs the real one. Found
 * anywhere in the file; `exists` answers for a path from the workspace root.
 *
 * `MOCKERS`: the `vi` methods whose first argument is a module path.
 *
 * `RESOLVED`: what a written path may stand for, as the bundler resolves it; a `.js` path may
 * stand for its `.ts` source too.
 */
const MOCKERS: readonly string[] = ['mock', 'doMock', 'unmock', 'importActual', 'importMock'];
const RESOLVED: readonly string[] = [
  '',
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '/index.ts',
  '/index.tsx',
  '/index.js',
  '/index.mjs',
];

export function mockPaths(file: SourceFile, exists: (rel: string) => boolean): Violation[] {
  const out: Violation[] = [];
  new Visitor({
    CallExpression(call) {
      const { callee } = call;
      const [first] = call.arguments;
      if (
        callee.type !== 'MemberExpression' ||
        callee.computed ||
        callee.object.type !== 'Identifier' ||
        callee.object.name !== 'vi' ||
        !MOCKERS.includes(callee.property.name) ||
        first?.type !== 'Literal' ||
        typeof first.value !== 'string' ||
        !first.value.startsWith('.')
      )
        return;
      const base = posix.join(posix.dirname(file.rel), first.value);
      const bases = [base, base.replace(/\.m?js$/, '')];
      if (bases.some((b) => RESOLVED.some((ext) => exists(`${b}${ext}`)))) return;
      out.push({
        rule: 'mock-paths',
        file: file.rel,
        line: lineOf(file.text, call.start),
        message: `vi.${callee.property.name} names ${first.value}, which does not exist: point it at the module's path`,
      });
    },
  }).visit(file.program);
  return out;
}
