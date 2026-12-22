import type { Comment, Program } from 'oxc-parser';

/**
 * One TypeScript file of the workspace, parsed: where it is (`rel` from the workspace root, `pkg`
 * the package it belongs to, `path` inside that package), its text, its syntax tree and every
 * comment in it.
 *
 * `SourceFile.pkg`: the package's directory from the workspace root (`packages/wallet-core`,
 * `apps/extension`), or `.` for a repository that is one package.
 *
 * `SourceFile.path`: the file inside its package, `/`-separated (`src/ops/create-ops.ts`).
 */
export interface SourceFile {
  rel: string;
  pkg: string;
  path: string;
  text: string;
  program: Program;
  comments: Comment[];
}
