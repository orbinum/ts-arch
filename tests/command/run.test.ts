import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { run } from '../../src/command/index.js';
import { tempTree } from '../support/temp-tree.js';

/** The command: what it prints, and an exit code that tells a violation from a failure. */
describe('run', () => {
  const ran = (...args: string[]) => {
    const out: string[] = [];
    const err: string[] = [];
    const code = run(
      args,
      (line) => out.push(line),
      (line) => err.push(line),
    );
    return { code, out, err };
  };

  it('exits 0 with no violation', () => {
    const root = tempTree({ 'src/a.ts': '/** h */' });
    expect(ran(root)).toEqual({ code: 0, out: ['arch: no violations'], err: [] });
  });

  it('exits 1 with a line per violation and their count', () => {
    const one = ran(tempTree({ 'src/a.ts': '/** h */\n// x' }));
    expect(one.code).toBe(1);
    expect(one.out).toEqual([
      expect.stringMatching(/^src\/a\.ts:2 \[comments\] /),
      'arch: 1 violation in 1 file',
    ]);
    const more = ran(tempTree({ 'src/a.ts': '// x', 'src/b.ts': '/** h */\n// x' }));
    expect(more.out.at(-1)).toBe('arch: 3 violations in 2 files');
  });

  it('exits 2, saying why, when it could not check', () => {
    const root = tempTree({ 'src/a.ts': 'const = ;' });
    for (const [args, why] of [
      [[root], 'src/a.ts'],
      [[join(root, 'gone')], 'is not a folder'],
      [['--root', root], 'unknown option --root'],
      [[root, root], 'one repository at a time'],
    ] as const) {
      const { code, out, err } = ran(...args);
      expect({ code, out }).toEqual({ code: 2, out: [] });
      expect(err).toEqual([expect.stringContaining(why)]);
    }
  });

  it('reads the current folder with no argument', () => {
    vi.spyOn(process, 'cwd').mockReturnValue(tempTree({ 'src/a.ts': '// x' }));
    expect(ran().code).toBe(1);
    vi.restoreAllMocks();
  });

  it('prints its usage', () => {
    for (const flag of ['--help', '-h'])
      expect(ran(flag)).toMatchObject({ code: 0, out: [expect.stringContaining('Usage')] });
  });
});
