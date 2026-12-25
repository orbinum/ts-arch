import { join, relative, sep } from 'node:path';

/**
 * The one name of the package directory `path` under `root`, however it is spelled
 * (`./packages/a`, `packages/a/`): its path from the root, `/`-separated, or `.` for the root
 * itself.
 */
export function packageDir(root: string, path: string): string {
  return relative(root, join(root, path)).split(sep).join('/') || '.';
}
