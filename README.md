# @orbinum/arch

Orbinum's architecture rules, checked over a repository's TypeScript sources.
`orbinum-arch` reads every `src/` and `tests/` file with `oxc-parser` and exits
1 on any violation, one line each: `file:line [rule] what to do`.

## Rules

One standard for every repository. The rules take no options.

| Rule | What it asks |
| --- | --- |
| `header` | A file opens with one JSDoc block, right after its imports (at the top when it imports nothing): what it is, and a `` `name`: `` paragraph for each thing a reader needs. An empty block or a tool directive is no header, and a `'use client'` may come first |
| `comments` | That header is the file's only comment. Tool directives are code and stay where the tool reads them: `@ts-expect-error`, `@ts-ignore`, `@ts-nocheck`, `oxlint-disable`/`-enable`, `eslint-disable`/`-enable`, `@vitest-environment`, `@vite-ignore`, `#__PURE__`/`@__PURE__`, `/// <reference>` |
| `responsibility` | At most one exported function or class per file, counted once each, through `export { … }` lists and default exports; its types, constants and private helpers may sit beside it. Barrels are left to `barrels` |
| `barrels` | An `index.ts` only re-exports: imports, `export … from`, and `export { … }` of what it imported (and a `'use client'`) |
| `imports` | Entering another folder goes through its barrel (`../crypto`, never `../crypto/bytes`); a file of its own or an ancestor folder is imported as itself. It holds between packages too, when one reaches another by a relative path. An `import('…')` expression may name a file, to load it on its own. Imports of packages and of non-modules (JSON, CSS, assets) are not checked |
| `layers` | Each top folder of a package's `src/` is a layer with a rank, and imports only from lower ranks: layers of one rank import none of each other. A file at the top of `src/` (the barrel, an entry) sits above every layer, and no layer imports it. A rank for a folder that is not there is a violation |
| `test-layout` | A package's `tests/` mirrors its `src/`: a test sits in the folder named after the folder of `src/` it tests, at the top of `tests/`, or under an allowed test folder |
| `mock-paths` | A relative module that `vi.mock`, `vi.doMock`, `vi.unmock`, `vi.importActual` or `vi.importMock` names exists: a file, or a folder with an index module (`index.ts`, `index.js`, `index.mjs`…), written as text or as `import('…')`. Vitest mocks a missing one silently, and the test runs the real module |
| `singletons` | No instance built at module scope: a top-level `const x = new C()`, exported or not, a default export, a statement of its own, a class's `static` property, or one step inside an object or an array (`{ svc: new C() }`), through casts, `await`, `??` and `? :`. A function builds it, for whoever calls it |
| `casts` | Every cast (`x as T`, `<T>x`) has its own `SAFETY:` paragraph in the header saying what guarantees it; the casts past the count of notes are reported. `as const`, `as unknown` (the widening half of a double cast) and `satisfies` are not counted |

`src/` answers to all of them. `tests/` answers to `header`, `comments`,
`mock-paths` and, where the config says so, `test-layout`.

### What it reads

Every `.ts`, `.tsx`, `.mts` and `.cts` file under each package's `src/` and `tests/`, in path
order. Declaration files (`.d.ts`) are left out, and `node_modules`,
`.turbo` and `.expo` are never entered. Imports are read in every form: `import`,
`export … from`, `require()` and `import('…')`, in code or in a type. Relative ones resolve to
a file (`./a`, `./a.ts`) or a folder's barrel (`./a`, `./a/index`,
`./a/index.ts`), with or without a `.js` suffix (`./a.js` names `./a.ts`, for
repositories on `nodenext`). A TypeScript suffix names exactly that file.

## Config

`arch.config.json` at the repository's root describes its shape. Every field is
optional, and a repository without the file is one package at its root.

```json
{
  "packages": ["."],
  "layers": { ".": { "utils": 1, "services": 2, "presentation": 3 } },
  "testFolders": ["support", "integration"],
  "testLayout": ["."]
}
```

| Field | Default | Meaning |
| --- | --- | --- |
| `packages` | `["."]` | The packages with a `src/`: `"."` for the root, `"group/*"` for every folder of `group/`, or one folder. In a group, a folder without a `src/` folder is skipped; an entry that names no package at all is refused. One directory is one package however it is spelled (`packages/a`, `./packages/a`, `packages/a/`) |
| `layers` | `{}` | Per package (its directory, in any of those spellings but only once, not a `"group/*"`; one `packages` does not name is refused), the rank of each top folder of its `src/`, as a whole number. A package left out is not checked for layers; a folder left out of a ranked package is a violation, so a new layer is ranked on purpose |
| `testFolders` | `["support", "integration"]` | Folders a `tests/` may hold besides the mirror of `src/`, at any depth |
| `testLayout` | `packages` | The packages whose `tests/` must mirror `src/`, in the same forms as `packages`; an entry that names none is refused |

A monorepo whose apps keep build tests outside the mirror:

```json
{
  "packages": ["packages/*", "apps/*"],
  "layers": { "packages/core": { "errors": 1, "ledger": 2, "ops": 3 } },
  "testLayout": ["packages/*"]
}
```

A config that is not this shape, a field set to `null` or one it does not know included, is refused, naming the field
(`arch.config.json: layers.packages/core.ops is not a whole number`).

## Use

Node 22 or later.

```sh
pnpm add -D --save-exact @orbinum/arch
```

```json
{ "scripts": { "arch": "orbinum-arch" } }
```

Run `pnpm arch` in the repository's `check` and in CI. `orbinum-arch <root>`
checks another folder. The last line says how it went (`arch: no violations`,
or `arch: 12 violations in 7 files`). The exit code is 0 with no violation, 1
with any, and 2 when it could not check: wrong arguments, a folder that is not
there, a config it refuses, a file it cannot read.

### From code

```ts
import { checkWorkspace, loadConfig } from '@orbinum/arch';

const violations = checkWorkspace(root, loadConfig(root));
// [{ rule: 'imports', file: 'src/a/one.ts', line: 3, message: '…' }]
```

Each rule is exported too (`header`, `comments`, `responsibility`, `barrels`,
`imports`, `layers`, `testLayout`, `mockPaths`, `singletons`, `casts`), taking a
file from `parseSource`.

### Adopting it

A repository that predates the rules starts with many violations. Rank the
layers from the imports it already has (each layer above everything it
imports), then fix one rule at a time; most `header` and `comments` violations
are a JSDoc written above the imports instead of below them.

## Development

```sh
pnpm install
pnpm check     # typecheck, lint (oxlint), format, tests at 100% coverage, build, and the rules over this repo
```

## Releasing

A release is a version bump merged to `main`, then tagged:

1. Set `version` in `package.json`, and rename `## [Unreleased]` in
   `CHANGELOG.md` to `## [X.Y.Z] - YYYY-MM-DD` in the same commit.
2. Merge to `main`.
3. When CI passes on `main`, a maintainer tags that commit:

   ```sh
   git checkout main && git pull
   git tag -s vX.Y.Z -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```

The tag starts `release.yml`. It checks that the tag is the version in `package.json`, is on
`main`, passed CI there and has its CHANGELOG section; then it creates the GitHub
release from that section and publishes to npm with provenance.

Only maintainers can create tags, and a `v*` tag can never be moved or deleted: one
pushed by mistake is left behind, and the next release takes a new version. If it was
pushed before CI passed, use "Re-run all jobs" once CI is green.

Publishing needs the `NPM_TOKEN` secret in this repository, with publish rights
on `@orbinum`.

## Layout

```
src/
  command   what orbinum-arch prints, and its exit code
  check     every rule over a repository (checkWorkspace)
  rules     one rule per file
  source    the repository's packages and files, parsed with oxc-parser
  config    arch.config.json, read and filled in (loadConfig)
  cli.ts    orbinum-arch
tests/      mirrors src/, plus support/
```

`arch.config.json` here ranks those layers, `config` lowest, and the rules run
over this repository in `pnpm check`.

Licensed under the [Apache License, Version 2.0](LICENSE). See [NOTICE](NOTICE).
