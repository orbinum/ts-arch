import type { Program } from 'oxc-parser';
import { lineOf, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `singletons`: no instance is built at module scope. A top-level `const x = new C()`, exported or
 * not, or one property deep (`const x = { svc: new C() }`), is built as a side effect of importing
 * the module and shared by everyone who does; a function builds it instead, for whoever calls it.
 * A `new` inside a function is what the rule asks for.
 *
 * `declarationOf`: the variable declaration a top-level statement is, exported or not, or null.
 */
type Item = Program['body'][number];

export function singletons(file: SourceFile): Violation[] {
  const at: number[] = [];
  for (const s of file.program.body) {
    for (const d of declarationOf(s)?.declarations ?? []) {
      if (d.init?.type === 'NewExpression') at.push(d.init.start);
      if (d.init?.type !== 'ObjectExpression') continue;
      for (const p of d.init.properties)
        if (p.type === 'Property' && p.value.type === 'NewExpression') at.push(p.value.start);
    }
  }
  return at.map((offset) => ({
    rule: 'singletons',
    file: file.rel,
    line: lineOf(file.text, offset),
    message: 'an instance built at module scope: build it in a function',
  }));
}

function declarationOf(s: Item) {
  if (s.type === 'VariableDeclaration') return s;
  if (s.type === 'ExportNamedDeclaration' && s.declaration?.type === 'VariableDeclaration')
    return s.declaration;
  return null;
}
