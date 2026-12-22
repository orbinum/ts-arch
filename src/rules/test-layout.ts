import { posix } from 'node:path';
import type { SourceFile } from '../source/index.js';
import type { Violation } from './violation.js';

/**
 * `testLayout`: a package's `tests/` mirrors its `src/`: a test sits in the folder named after the
 * folder of `src/` it tests (`srcFolders`, every folder there, `/`-separated from `src/`), or under
 * one the repository allows besides (`testFolders`, at any depth).
 */
export function testLayout(
  file: SourceFile,
  srcFolders: ReadonlySet<string>,
  testFolders: readonly string[],
): Violation[] {
  const folder = posix.dirname(file.path).replace(/^tests\/?/, '');
  if (folder === '' || folder === 'tests') return [];
  if (folder.split('/').some((part) => testFolders.includes(part))) return [];
  if (srcFolders.has(folder)) return [];
  return [
    {
      rule: 'test-layout',
      file: file.rel,
      line: 1,
      message: `tests/${folder} mirrors no folder of src/: move it to the folder it tests`,
    },
  ];
}
