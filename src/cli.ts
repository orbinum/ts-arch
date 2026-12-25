#!/usr/bin/env node
import { run } from './command/index.js';

/** `orbinum-arch [root]`: `run` over the process's arguments and streams. */
process.exitCode = run(
  process.argv.slice(2),
  (line) => console.log(line),
  (line) => console.error(line),
);
