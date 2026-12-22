#!/usr/bin/env node
import { resolve } from 'node:path';
import { checkWorkspace } from './check/index.js';
import { loadConfig } from './config/index.js';

/**
 * `orbinum-arch [root]`: every rule over the repository at `root` (the working directory when
 * left out), shaped by its `arch.config.json`. Prints one line per violation (`file:line [rule]
 * what to do`) and exits 1 when there is any, 0 when there is none.
 */
const root = resolve(process.argv[2] ?? '.');
const found = checkWorkspace(root, loadConfig(root));
for (const v of found) console.log(`${v.file}:${v.line} [${v.rule}] ${v.message}`);
console.log(
  found.length === 0
    ? 'arch: no violations'
    : `arch: ${found.length} violations in ${new Set(found.map((v) => v.file)).size} files`,
);
process.exitCode = found.length === 0 ? 0 : 1;
