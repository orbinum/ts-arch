import { existsSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import type { ArchConfig } from '../config/index.js';
import {
  barrels,
  casts,
  comments,
  header,
  imports,
  layers,
  mockPaths,
  responsibility,
  singletons,
  testLayout,
  type Violation,
} from '../rules/index.js';
import { listSources, packageDir, workspacePackages } from '../source/index.js';

/**
 * Every rule over the repository at `root`, shaped as `config` says, as the violations it finds,
 * by file and line. A package's `src/` answers to all of them; its `tests/` to `header`,
 * `comments` and `mockPaths`, and to `testLayout` where `config.testLayout` names it. Layers are
 * checked where `config.layers` ranks them.
 *
 * `ranksByPackage`: `config.layers` by the one name of each package's directory. Throws when two
 * entries spell the same one: which ranks were meant is not for the rules to guess.
 */
export function checkWorkspace(root: string, config: ArchConfig): Violation[] {
  const out: Violation[] = [];
  const ranked = ranksByPackage(root, config.layers);
  const mirrored = new Set(workspacePackages(root, config.testLayout));
  for (const pkg of workspacePackages(root, config.packages)) {
    const src = listSources(root, pkg, 'src');
    const paths = new Set(src.map((f) => f.path));
    const folders = new Set(
      src.flatMap((f) => {
        const parts = posix.dirname(f.path).split('/').slice(1);
        return parts.map((_, i) => parts.slice(0, i + 1).join('/'));
      }),
    );
    const ranks = ranked.get(pkg);
    for (const file of src) {
      out.push(
        ...header(file),
        ...comments(file),
        ...responsibility(file),
        ...barrels(file),
        ...singletons(file),
        ...casts(file),
        ...imports(file, paths),
        ...(ranks ? layers(file, paths, ranks) : []),
      );
    }
    for (const file of listSources(root, pkg, 'tests')) {
      out.push(
        ...header(file),
        ...comments(file),
        ...mockPaths(file, (rel) => {
          const path = join(root, rel);
          return existsSync(path) && statSync(path).isFile();
        }),
      );
      if (mirrored.has(pkg)) out.push(...testLayout(file, folders, config.testFolders));
    }
  }
  return out;
}

function ranksByPackage(
  root: string,
  layersOf: ArchConfig['layers'],
): Map<string, Readonly<Record<string, number>>> {
  const out = new Map<string, Readonly<Record<string, number>>>();
  for (const [written, ranks] of Object.entries(layersOf)) {
    const pkg = packageDir(root, written);
    if (out.has(pkg)) throw new Error(`arch.config.json: layers names ${pkg} more than once`);
    out.set(pkg, ranks);
  }
  return out;
}
