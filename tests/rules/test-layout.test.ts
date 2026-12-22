import { describe, expect, it } from 'vitest';
import { testLayout } from '../../src/rules/index.js';
import { sourceOf } from '../support/source-of.js';

/** A package's tests mirror its src, plus the folders the policy allows. */
describe('testLayout', () => {
  const folders = new Set(['ops', 'api', 'api/domains']);
  const found = (path: string) =>
    testLayout(sourceOf(path, '/** h */'), folders, ['support', 'integration']);

  it('passes a mirrored folder, the top of tests, and support or integration at any depth', () => {
    for (const path of [
      'tests/a.test.ts',
      'tests/ops/a.test.ts',
      'tests/api/domains/a.test.ts',
      'tests/support/h.ts',
      'tests/api/support/h.ts',
      'tests/integration/v.test.ts',
    ])
      expect(found(path)).toEqual([]);
  });

  it('flags a folder src does not have', () => {
    expect(found('tests/misc/a.test.ts')).toEqual([
      expect.objectContaining({
        rule: 'test-layout',
        message: expect.stringContaining('tests/misc'),
      }),
    ]);
  });
});
