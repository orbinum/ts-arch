import { posix } from 'node:path';
import { parseSync } from 'oxc-parser';
import type { SourceFile } from './source-file.js';

/**
 * `text` parsed as the file `path` of package `pkg` (`.` for the root): JSX by its extension,
 * every comment kept.
 * Throws on a syntax error, naming the file: a rule must never pass a file it could not read.
 */
export function parseSource(pkg: string, path: string, text: string): SourceFile {
  const rel = posix.join(pkg, path);
  const { program, comments, errors } = parseSync(rel, text);
  const [error] = errors;
  if (error) throw new Error(`${rel}: ${error.message}`);
  return { rel, pkg, path, text, program, comments };
}
