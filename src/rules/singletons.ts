import type { ExportDefaultDeclarationKind, Expression, Program } from 'oxc-parser';
import { lineOf, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `singletons`: no instance is built at module scope. A top-level `const x = new C()`, exported or
 * not, a default export, a statement of its own, a class's `static` property, or one step inside an
 * object or an array (`const x = { svc: new C() }`), is built as a side effect of importing the
 * module and shared by everyone who does; a function builds it instead, for whoever calls it. A
 * `new` inside a function is what the rule asks for.
 *
 * `valuesOf`: the values a top-level statement works out as the module loads.
 *
 * `builtBy`: where `node` builds an instance: itself, through a cast, parentheses or `await`, or as
 * either side of a choice (`??`, `||`, `&&`, `? :`).
 */
type Item = Program['body'][number];

export function singletons(file: SourceFile): Violation[] {
  return file.program.body
    .flatMap(valuesOf)
    .flatMap((value) => {
      if (value.type === 'ObjectExpression')
        return value.properties.flatMap((p) => (p.type === 'Property' ? builtBy(p.value) : []));
      if (value.type === 'ArrayExpression')
        return value.elements.flatMap((e) =>
          e === null || e.type === 'SpreadElement' ? [] : builtBy(e),
        );
      return builtBy(value);
    })
    .map((offset) => ({
      rule: 'singletons',
      file: file.rel,
      line: lineOf(file.text, offset),
      message: 'an instance built at module scope: build it in a function',
    }));
}

function valuesOf(s: Item): (Expression | ExportDefaultDeclarationKind)[] {
  if (s.type === 'ExpressionStatement') return [s.expression];
  const inner =
    s.type === 'ExportNamedDeclaration' || s.type === 'ExportDefaultDeclaration'
      ? s.declaration
      : s;
  if (inner?.type === 'VariableDeclaration')
    return inner.declarations.flatMap((d) => (d.init === null ? [] : [d.init]));
  if (inner?.type === 'ClassDeclaration')
    return inner.body.body.flatMap((m) =>
      m.type === 'PropertyDefinition' && m.static && m.value ? [m.value] : [],
    );
  return s.type === 'ExportDefaultDeclaration' ? [s.declaration] : [];
}

function builtBy(node: Expression | ExportDefaultDeclarationKind): number[] {
  switch (node.type) {
    case 'NewExpression':
      return [node.start];
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSTypeAssertion':
    case 'TSNonNullExpression':
    case 'ParenthesizedExpression':
      return builtBy(node.expression);
    case 'AwaitExpression':
      return builtBy(node.argument);
    case 'LogicalExpression':
      return [...builtBy(node.left), ...builtBy(node.right)];
    case 'ConditionalExpression':
      return [...builtBy(node.consequent), ...builtBy(node.alternate)];
    default:
      return [];
  }
}
