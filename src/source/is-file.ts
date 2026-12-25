import { existsSync, statSync } from 'node:fs';

/** Whether `path` is a file that exists. A path that runs through another file is none. */
export function isFile(path: string): boolean {
  return existsSync(path) && statSync(path).isFile();
}
