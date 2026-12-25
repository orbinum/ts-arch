/**
 * The public surface of `@orbinum/arch`: Orbinum's architecture rules, checked over a repository's
 * TypeScript sources. `orbinum-arch` (`cli.ts`) runs them from the command line.
 *
 * Layered bottom-up, each layer depending only on those below it:
 *
 * ```
 * command   what `orbinum-arch` prints and its exit code (`run`)
 * check     every rule over a repository (`checkWorkspace`)
 * rules     one rule per file, each turning a file into the violations it finds
 * source    reading a repository: its packages, their files parsed with their comments
 * config    what a repository tells the rules about itself (`arch.config.json`)
 * ```
 */
export { checkWorkspace } from './check/index.js';
export { loadConfig, type ArchConfig } from './config/index.js';
export {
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
} from './rules/index.js';
export { parseSource, type SourceFile } from './source/index.js';
