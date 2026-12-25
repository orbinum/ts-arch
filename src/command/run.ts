import { resolve } from 'node:path';
import { checkWorkspace } from '../check/index.js';
import { loadConfig } from '../config/index.js';
import { isFolder } from '../source/index.js';

/**
 * `run`: the command over `args`, as its exit code. It hands `print` one line per violation and a
 * last line with the count, and `fail` what stopped it: 0 with no violation, 1 with any, 2 when it
 * could not check (wrong arguments, a folder that is not there, a config it refuses, a file it
 * cannot read).
 *
 * `count`: `n` of a thing, in words.
 *
 * `rootOf`: the repository `args` name, or a throw saying what is wrong with them.
 */
type Write = (line: string) => void;

const USAGE = `Usage: orbinum-arch [root]

Checks the repository at root (default: the current folder), shaped by its arch.config.json.

  -h, --help   this text`;

export function run(args: readonly string[], print: Write, fail: Write): number {
  if (args.includes('--help') || args.includes('-h')) {
    print(USAGE);
    return 0;
  }
  try {
    const root = rootOf(args);
    const found = checkWorkspace(root, loadConfig(root));
    for (const v of found) print(`${v.file}:${v.line} [${v.rule}] ${v.message}`);
    const files = new Set(found.map((v) => v.file)).size;
    print(
      found.length === 0
        ? 'arch: no violations'
        : `arch: ${count(found.length, 'violation')} in ${count(files, 'file')}`,
    );
    return found.length === 0 ? 0 : 1;
  } catch (error) {
    fail(`arch: ${String(error).replace(/^Error: /, '')}`);
    return 2;
  }
}

function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`;
}

function rootOf(args: readonly string[]): string {
  const option = args.find((arg) => arg.startsWith('-'));
  if (option !== undefined) throw new Error(`unknown option ${option}`);
  if (args.length > 1) throw new Error('one repository at a time: name one folder');
  const root = resolve(args[0] ?? '.');
  if (!isFolder(root)) throw new Error(`${root} is not a folder`);
  return root;
}
