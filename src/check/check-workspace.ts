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
import { isFile, isFolder, listSources, packageDir, workspacePackages } from '../source/index.js';

/**
 * Every rule over the repository at `root`, shaped as `config` says, as the violations it finds,
 * by file and line. A package's `src/` answers to all of them; its `tests/` to `header`,
 * `comments` and `mockPaths`, and to `testLayout` where `config.testLayout` names it. Layers are
 * checked where `config.layers` ranks them, and a rank for a folder that is not there is a
 * violation of its own.
 *
 * `packagesOf`: the packages the patterns of `field` name. Throws on a pattern that names none: a
 * misspelled one would pass a repository nothing was read of.
 *
 * `ranksByPackage`: `config.layers` by the one name of each package's directory. Throws when an
 * entry names none of `packages`, or two spell the same one: which was meant is not for the rules
 * to guess.
 *
 * `staleRanks`: the layers `ranks` ranks that `pkg` has no folder for.
 */
export function checkWorkspace(root: string, config: ArchConfig): Violation[] {
  const packages = packagesOf(root, config.packages, 'packages');
  const mirrored = new Set(packagesOf(root, config.testLayout, 'testLayout'));
  const ranked = ranksByPackage(root, config.layers, packages);
  const sources = packages.map((pkg) => ({ pkg, src: listSources(root, pkg, 'src') }));
  const workspace = new Set(sources.flatMap(({ src }) => src.map((f) => f.rel)));
  const out: Violation[] = [];
  const add = (found: Violation[]) => out.push(...found.toSorted((a, b) => a.line - b.line));
  for (const { pkg, src } of sources) {
    const paths = new Set(src.map((f) => f.path));
    const folders = new Set(
      src.flatMap((f) => {
        const parts = posix.dirname(f.path).split('/').slice(1);
        return parts.map((_, i) => parts.slice(0, i + 1).join('/'));
      }),
    );
    const ranks = ranked.get(pkg);
    if (ranks) add(staleRanks(root, pkg, ranks));
    for (const file of src)
      add([
        ...header(file),
        ...comments(file),
        ...responsibility(file),
        ...barrels(file),
        ...singletons(file),
        ...casts(file),
        ...imports(file, paths, workspace),
        ...(ranks ? layers(file, paths, ranks) : []),
      ]);
    for (const file of listSources(root, pkg, 'tests'))
      add([
        ...header(file),
        ...comments(file),
        ...mockPaths(file, (rel) => isFile(join(root, rel))),
        ...(mirrored.has(pkg) ? testLayout(file, folders, config.testFolders) : []),
      ]);
  }
  return out;
}

function packagesOf(root: string, patterns: readonly string[], field: string): string[] {
  const idle = patterns.find((pattern) => workspacePackages(root, [pattern]).length === 0);
  if (idle !== undefined)
    throw new Error(`arch.config.json: ${field}: ${idle} names no package with a src/ in ${root}`);
  return workspacePackages(root, patterns);
}

function ranksByPackage(
  root: string,
  layersOf: ArchConfig['layers'],
  packages: readonly string[],
): Map<string, Readonly<Record<string, number>>> {
  const out = new Map<string, Readonly<Record<string, number>>>();
  for (const [written, ranks] of Object.entries(layersOf)) {
    const pkg = packageDir(root, written);
    if (out.has(pkg)) throw new Error(`arch.config.json: layers names ${pkg} more than once`);
    if (!packages.includes(pkg))
      throw new Error(`arch.config.json: layers.${written} is none of the packages`);
    out.set(pkg, ranks);
  }
  return out;
}

function staleRanks(
  root: string,
  pkg: string,
  ranks: Readonly<Record<string, number>>,
): Violation[] {
  return Object.keys(ranks)
    .filter((layer) => !isFolder(join(root, pkg, 'src', layer)))
    .map((layer) => ({
      rule: 'layers',
      file: 'arch.config.json',
      line: 1,
      message: `layer ${layer} has a rank but no folder in ${posix.join(pkg, 'src')}: remove it`,
    }));
}
