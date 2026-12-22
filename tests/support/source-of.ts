import { parseSource, type SourceFile } from '../../src/source/index.js';

/** A file of package `packages/demo` at `path`, parsed from `text`, as the rules read one. */
export function sourceOf(path: string, text: string): SourceFile {
  return parseSource('packages/demo', path, text);
}
