import { describe, expect, it } from 'vitest';
import { casts } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/** Every cast has its own `SAFETY:` note in the header. */
describe('casts', () => {
  const found = (text: string) => casts(sourceOf('src/a.ts', text));

  it('passes casts that assert nothing, satisfies, and casts each with a note', () => {
    const text = [
      'const a = [1] as const;',
      'const b = x as unknown;',
      'const c = { a: 1 } satisfies Record<string, number>;',
      'const d = x as A.const;',
    ].join('\n');
    expect(found(text)).toHaveLength(1);
    const noted = [
      '/**',
      ' * SAFETY: `y` is checked above.',
      ' *',
      ' * SAFETY: `z` comes from the parser.',
      ' */',
      'const y = x as unknown as Y;',
      'const z = <Z>w;',
    ].join('\n');
    expect(found(noted)).toEqual([]);
  });

  it('flags the casts past the notes, by line', () => {
    const text = ['/** SAFETY: the first. */', 'const y = x as Y;', 'const z = <Z>w;'].join('\n');
    expect(found(text)).toEqual([
      expect.objectContaining({
        rule: 'casts',
        line: 3,
        message: expect.stringContaining('SAFETY:'),
      }),
    ]);
  });
});
