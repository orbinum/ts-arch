import type { Argument, Expression } from 'oxc-parser';

/** The text a string literal holds, or a template with nothing to fill in; null for any other. */
export function literalText(node: Expression | Argument | undefined): string | null {
  if (node?.type === 'Literal') return typeof node.value === 'string' ? node.value : null;
  if (node?.type !== 'TemplateLiteral' || node.expressions.length > 0) return null;
  return node.quasis.map((q) => q.value.cooked).join('');
}
