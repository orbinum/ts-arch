import type { ExportDefaultDeclarationKind, Program } from 'oxc-parser';
import { isBarrel, lineOf, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `responsibility`: a file holds at most one exported function or class. What goes with it may
 * sit beside it: its types (the options it takes, what it returns), constants, objects. Counted at
 * the top level, through `export { … }` lists and `export default name` too, and once each however
 * many names it is exported under; barrels are left to `barrels`.
 *
 * `functionsOf`: the functions and classes a statement declares, by name; an anonymous default
 * export of one counts as `default`.
 *
 * `callable`: whether a node is a function or class, written as one or as the value a `const`
 * holds (`as`, `satisfies` and parentheses looked through).
 */
type Item = Program['body'][number];

const CALLABLE: readonly string[] = [
  'ArrowFunctionExpression',
  'FunctionExpression',
  'FunctionDeclaration',
  'ClassExpression',
  'ClassDeclaration',
];

export function responsibility(file: SourceFile): Violation[] {
  if (isBarrel(file)) return [];
  const body = file.program.body;
  const local = new Map<string, number>();
  for (const s of body) for (const name of functionsOf(s)) local.set(name, s.start);
  const exported = new Map<string, number>();
  for (const s of body) {
    if (s.type !== 'ExportDefaultDeclaration' && s.type !== 'ExportNamedDeclaration') continue;
    for (const name of functionsOf(s)) exported.set(name, s.start);
    if (s.type === 'ExportDefaultDeclaration' && s.declaration.type === 'Identifier') {
      const at = local.get(s.declaration.name);
      if (at !== undefined) exported.set(s.declaration.name, at);
    }
    if (s.type !== 'ExportNamedDeclaration' || s.declaration !== null) continue;
    for (const spec of s.specifiers) {
      const name = spec.local.type === 'Literal' ? spec.local.value : spec.local.name;
      const at = local.get(name);
      if (s.source === null && at !== undefined) exported.set(name, at);
    }
  }
  const [, second] = exported.values();
  if (second === undefined) return [];
  const names = [...exported.keys()].join(', ');
  return [
    {
      rule: 'responsibility',
      file: file.rel,
      line: lineOf(file.text, second),
      message: `${exported.size} exported functions or classes (${names}): one per file`,
    },
  ];
}

function functionsOf(s: Item): string[] {
  const inner =
    s.type === 'ExportNamedDeclaration' || s.type === 'ExportDefaultDeclaration'
      ? s.declaration
      : s;
  if (inner === null) return [];
  if (inner.type === 'FunctionDeclaration' || inner.type === 'ClassDeclaration')
    return [inner.id?.name ?? 'default'];
  if (inner.type === 'VariableDeclaration')
    return inner.declarations.flatMap((d) =>
      d.id.type === 'Identifier' && d.init !== null && callable(d.init) ? [d.id.name] : [],
    );
  return s.type === 'ExportDefaultDeclaration' && callable(s.declaration) ? ['default'] : [];
}

function callable(node: ExportDefaultDeclarationKind): boolean {
  let n = node;
  while (
    n.type === 'TSAsExpression' ||
    n.type === 'TSSatisfiesExpression' ||
    n.type === 'ParenthesizedExpression'
  )
    n = n.expression;
  return CALLABLE.includes(n.type);
}
