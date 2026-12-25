import { posix } from 'node:path';
import { Visitor } from 'oxc-parser';
import { lineOf, literalText, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `mockPaths`: a relative module that `vi.mock`, `vi.doMock`, `vi.unmock`, `vi.importActual` or
 * `vi.importMock` names exists. TypeScript reads that path as a plain string, and Vitest mocks a
 * module that is not there without a word, so a test whose module moved runs the real one. The path
 * may be written as `import('…')`, and end in a bundler's query (`?raw`). Found anywhere in the file; `isFile` says whether a path from the workspace root is a file: a folder
 * is a module only through its index.
 *
 * `MOCKERS`: the `vi` methods whose first argument is a module path.
 *
 * `EXTENSIONS`: what a module written without its extension may end in, as the bundler resolves it.
 *
 * `RESOLVED`: what a written path may stand for: the file itself, one of `EXTENSIONS`, or a
 * folder's index; a `.js` path may stand for its `.ts` source too.
 */
const MOCKERS: readonly string[] = ['mock', 'doMock', 'unmock', 'importActual', 'importMock'];
const EXTENSIONS: readonly string[] = [
  '.ts',
  '.tsx',
  '.mts',
  '.cts',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
];
const RESOLVED: readonly string[] = ['', ...EXTENSIONS, ...EXTENSIONS.map((ext) => `/index${ext}`)];

export function mockPaths(file: SourceFile, isFile: (rel: string) => boolean): Violation[] {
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
        first?.type === 'SpreadElement'
      )
        return;
      const named = literalText(first?.type === 'ImportExpression' ? first.source : first);
      if (!named?.startsWith('.')) return;
      const base = posix.join(posix.dirname(file.rel), named.replace(/\?.*$/, ''));
      const bases = [base, base.replace(/\.[cm]?js$/, '')];
      if (bases.some((b) => RESOLVED.some((ext) => isFile(`${b}${ext}`)))) return;
      out.push({
        rule: 'mock-paths',
        file: file.rel,
        line: lineOf(file.text, call.start),
        message: `vi.${callee.property.name} names ${named}, which does not exist: point it at the module's path`,
      });
    },
  }).visit(file.program);
  return out;
}
