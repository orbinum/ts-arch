import { lineOf, relativeImports, type SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `layers`: inside a package, each top folder of `src/` is a layer with a rank (`ranks`, from the
 * repository's config), and a layer imports only from layers of a lower rank, `import('…')` too. A layer the config
 * does not rank is reported once per file, so a new one is ranked on purpose. Files at the top of
 * `src/` (the package's barrel, an app's entry) sit above every layer: no layer imports them.
 *
 * `rankOf`: the rank `ranks` declares for a layer, never what its object inherits: a folder may be
 * named `constructor`.
 *
 * `layerOf`: the top folder of `src/` a path is in, or null for a file at its top (or `src`
 * itself).
 */
export function layers(
  file: SourceFile,
  paths: ReadonlySet<string>,
  ranks: Readonly<Record<string, number>>,
): Violation[] {
  const from = layerOf(file.path);
  if (from === null) return [];
  const out: Violation[] = [];
  const a = rankOf(ranks, from);
  if (a === undefined)
    out.push({
      rule: 'layers',
      file: file.rel,
      line: 1,
      message: `layer ${from} has no rank in arch.config.json: rank it`,
    });
  for (const i of relativeImports(file, paths)) {
    const to = layerOf(i.kind === 'dir' ? `${i.target}/index.ts` : i.target);
    if (to === from) continue;
    const line = lineOf(file.text, i.at);
    if (to === null) {
      out.push({
        rule: 'layers',
        file: file.rel,
        line,
        message: `layer ${from} imports the package's top`,
      });
      continue;
    }
    const b = rankOf(ranks, to);
    if (a !== undefined && b !== undefined && b >= a)
      out.push({
        rule: 'layers',
        file: file.rel,
        line,
        message: `layer ${from} (rank ${a}) imports ${to} (rank ${b}): only from a lower rank`,
      });
  }
  return out;
}

function rankOf(ranks: Readonly<Record<string, number>>, layer: string): number | undefined {
  return Object.hasOwn(ranks, layer) ? ranks[layer] : undefined;
}

function layerOf(path: string): string | null {
  const parts = path.split('/');
  return parts[0] === 'src' && parts.length > 2 ? parts[1]! : null;
}
