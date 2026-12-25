import { Visitor, type Expression } from 'oxc-parser';
import { literalText } from './literal-text.js';
import type { SourceFile } from './source-file.js';

/**
 * Every module `file` names, in order: `import`, `export … from`, `import x = require()`,
 * `require()`, the type `import('…')` and the expression `import('…')`.
 *
 * `ModuleSpecifier.at`: the offset of the statement or call that names it.
 *
 * `ModuleSpecifier.lazy`: whether it is an `import('…')` expression, loaded when it runs.
 */
export interface ModuleSpecifier {
  text: string;
  at: number;
  lazy: boolean;
}

export function moduleSpecifiers(file: SourceFile): ModuleSpecifier[] {
  const out: ModuleSpecifier[] = [];
  const add = (at: number, node: Expression | null | undefined, lazy = false) => {
    const text = literalText(node ?? undefined);
    if (text !== null) out.push({ text, at, lazy });
  };
  new Visitor({
    ImportDeclaration: (n) => add(n.start, n.source),
    ExportAllDeclaration: (n) => add(n.start, n.source),
    ExportNamedDeclaration: (n) => add(n.start, n.source),
    TSExternalModuleReference: (n) => add(n.start, n.expression),
    TSImportType: (n) => add(n.start, n.source),
    ImportExpression: (n) => add(n.start, n.source, true),
    CallExpression(n) {
      const [first] = n.arguments;
      if (n.callee.type === 'Identifier' && n.callee.name === 'require')
        if (first && first.type !== 'SpreadElement') add(n.start, first);
    },
  }).visit(file.program);
  return out.toSorted((a, b) => a.at - b.at);
}
