/**
 * What a repository tells the rules about itself, in `arch.config.json` at its root. The rules
 * themselves are one standard and take no options; only the shape of the repository varies.
 *
 * `ArchConfig.packages`: the packages with sources, as their directory from the root: `"."` for a
 * repository that is one package, `"packages/*"` for every folder of `packages/`, or one folder.
 * A package is a folder with a `src/`, and one however it is spelled (`./packages/a`,
 * `packages/a/`), here and in the other fields.
 *
 * `ArchConfig.layers`: per package (its directory, not a `"group/*"`), the rank of each top
 * folder of its `src/`: a layer imports only from lower ranks. A package missing here is not
 * checked for layers; a layer missing from a package that is, is a violation.
 *
 * `ArchConfig.testFolders`: the folders a `tests/` may hold besides those mirroring `src/`, at
 * any depth.
 *
 * `ArchConfig.testLayout`: the packages whose `tests/` must mirror `src/`, in the same forms as
 * `packages`.
 */
export interface ArchConfig {
  packages: readonly string[];
  layers: Readonly<Record<string, Readonly<Record<string, number>>>>;
  testFolders: readonly string[];
  testLayout: readonly string[];
}
