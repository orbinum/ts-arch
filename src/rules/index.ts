/**
 * One rule per file, each turning a file (with what it needs of its package) into the violations
 * it finds: `header` and `comments` (a file's only comment is its header), `responsibility` (one
 * function or class per file), `barrels` (a barrel only re-exports), `imports` (leaving a folder
 * goes through its barrel), `layers` (a layer imports only from below), `testLayout` (tests
 * mirror `src/`), `mockPaths` (a mocked module exists), `singletons`
 * (no instance built at module scope) and `casts` (each cast has its `SAFETY:` note).
 */
export { barrels } from './barrels.js';
export { casts } from './casts.js';
export { comments } from './comments.js';
export { header } from './header.js';
export { imports } from './imports.js';
export { layers } from './layers.js';
export { mockPaths } from './mock-paths.js';
export { responsibility } from './responsibility.js';
export { singletons } from './singletons.js';
export { testLayout } from './test-layout.js';
export type { Violation } from './violation.js';
