# Changelog

All notable changes to `@orbinum/arch` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Rename `## [Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD` in the commit that sets that
version in `package.json`: the release refuses a version with no section.

## [Unreleased]

## [0.1.1] - 2026-12-22

### Changed

- **Public on npm, under the Apache License 2.0** (`LICENSE`, with its `NOTICE` shipped in the
  package). `@orbinum/arch` installs without a token for the `@orbinum` organisation, and each
  release is published with provenance. The package names its repository (`orbinum/ts-arch`), and
  the release refuses a manifest that is not public, or not Apache-2.0 with its `LICENSE` and
  `NOTICE`.

## [0.1.0] - 2026-12-22

### Added

- **`orbinum-arch`: Orbinum's architecture rules over a repository's TypeScript sources.** It
  reads every `.ts` and `.tsx` file under each package's `src/` and `tests/` with `oxc-parser`
  (declaration files and build output left out), prints one line per violation
  (`file:line [rule] what to do`) and a last line with the count, and exits 1 when there is any.
  `orbinum-arch <root>` checks another folder. Node 22 or later. The rules are one standard for
  every repository: `header` (one JSDoc right after the imports), `comments` (that header is the
  only comment; tool directives are code), `responsibility` (one exported function or class per
  file), `barrels` (an `index.ts` only re-exports), `imports` (entering another folder goes
  through its barrel), `layers` (a layer imports only from lower ranks), `test-layout` (`tests/`
  mirrors `src/`), `mock-paths` (a module `vi.mock` and its kin name exists), `singletons` (no
  instance built at module scope) and `casts` (each cast has its own `SAFETY:` note in the
  header; `as const` and `as unknown` are not counted).
- **`arch.config.json`** describes a repository's shape: `packages` (`"."`, `"group/*"` or a
  folder), `layers` (the rank of each top folder of a package's `src/`), `testFolders` and
  `testLayout`. Every field has a default, so a repository without the file is one package at its
  root; a config that is not this shape is refused, naming the field.
- **Imports with a `.js` suffix** resolve to their TypeScript source, for repositories on
  `nodenext`.
- `checkWorkspace`, `loadConfig`, `parseSource` and each rule are exported for use from code,
  with their types (`ArchConfig`, `SourceFile`, `Violation`).
- **Published restricted** to the `@orbinum` npm organisation, by `release.yml` when a version
  bump passes CI on `main`.
