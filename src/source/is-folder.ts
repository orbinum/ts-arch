import { existsSync, statSync } from 'node:fs';

/** Whether `path` is a folder that exists. A path that runs through a file is none. */
export function isFolder(path: string): boolean {
  return existsSync(path) && statSync(path).isDirectory();
}
