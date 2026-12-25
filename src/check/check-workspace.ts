import { statSync } from 'node:fs';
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
import { listSources, workspacePackages } from '../source/index.js';

/**
 * Every rule over the repository at `root`, shaped as `config` says, as the violations it finds,
 * by file and line. A package's `src/` answers to all of them; its `tests/` to `header`,
 * `comments` and `mockPaths`, and to `testLayout` where `config.testLayout` names it. Layers are
 * checked where `config.layers` ranks them.
 */
export function checkWorkspace(root: string, config: ArchConfig): Violation[] {
  const out: Violation[] = [];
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
    const ranks = config.layers[pkg];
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
        ...mockPaths(
          file,
          (rel) => statSync(join(root, rel), { throwIfNoEntry: false })?.isFile() === true,
        ),
      );
      if (mirrored.has(pkg)) out.push(...testLayout(file, folders, config.testFolders));
    }
  }
  return out;
}
