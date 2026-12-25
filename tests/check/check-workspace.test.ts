import { describe, expect, it } from 'vitest';
import { checkWorkspace } from '../../src/check/index.js';
import { loadConfig } from '../../src/config/index.js';
import { tempTree } from '../support/temp-tree.js';

/**
 * A repository against its architecture: every package its config names, every rule. A violation
 * names the rule, the file and line, and what to do.
 */
describe('checkWorkspace', () => {
  it('runs every rule: src against all, tests against header, comments, mocks and, where named, layout', () => {
    const tree = tempTree({
      'arch.config.json': JSON.stringify({
        packages: ['packages/*', 'apps/*'],
        layers: { 'packages/p': { ops: 1 } },
        testLayout: ['packages/*'],
      }),
      'packages/p/src/index.ts': "/** h */\nexport { a } from './ops';",
      'packages/p/src/ops/index.ts': "/** h */\nexport { a } from './a';",
      'packages/p/src/ops/a.ts': '// no header\nexport function a() {}\nexport function b() {}',
      'packages/p/src/io/x.ts':
        "import { a } from '../ops/index.js';\n/** h */\nexport const x = a;",
      'packages/p/tests/misc/a.test.ts': "/** h */\n// stray\nvi.mock('../../src/gone');",
      'apps/q/src/main.ts': '/** h */\nexport const m = 1;',
      'apps/q/tests/build/a.test.ts': '/** h */',
    });
    expect(checkWorkspace(tree, loadConfig(tree)).map((v) => `${v.file} ${v.rule}`)).toEqual([
      'packages/p/src/io/x.ts layers',
      'packages/p/src/ops/a.ts header',
      'packages/p/src/ops/a.ts comments',
      'packages/p/src/ops/a.ts responsibility',
      'packages/p/tests/misc/a.test.ts comments',
      'packages/p/tests/misc/a.test.ts mock-paths',
      'packages/p/tests/misc/a.test.ts test-layout',
    ]);
  });

  it('reads a repository that is one package, at its root', () => {
    const tree = tempTree({
      'src/a/one.ts': "import { t } from '../b/two.js';\n/** h */\nexport const one = t;",
      'src/b/two.ts': '/** h */\nexport const t = 1;',
      'src/b/index.ts': "/** h */\nexport { t } from './two.js';",
    });
    expect(checkWorkspace(tree, loadConfig(tree))).toEqual([
      expect.objectContaining({ rule: 'imports', file: 'src/a/one.ts', line: 1 }),
    ]);
  });

  it('checks a package once, with its layers and layout, however the config spells it', () => {
    const tree = tempTree({
      'arch.config.json': JSON.stringify({
        packages: ['packages/*', './packages/p/'],
        layers: { './packages/p/': {} },
        testLayout: ['./packages/p'],
      }),
      'packages/p/src/a/x.ts': '/** h */',
      'packages/p/tests/misc/x.test.ts': '/** h */',
    });
    expect(checkWorkspace(tree, loadConfig(tree)).map((v) => `${v.file} ${v.rule}`)).toEqual([
      'packages/p/src/a/x.ts layers',
      'packages/p/tests/misc/x.test.ts test-layout',
    ]);
  });

  it('refuses two layers entries for one package', () => {
    const tree = tempTree({
      'arch.config.json': JSON.stringify({ layers: { '.': { a: 1 }, './': { a: 2 } } }),
    });
    expect(() => checkWorkspace(tree, loadConfig(tree))).toThrow('layers names . more than once');
  });

  it('checks no layers in a package named after an inherited property that ranks none', () => {
    const tree = tempTree({
      'arch.config.json': JSON.stringify({ packages: ['constructor'] }),
      'constructor/src/a/x.ts': '/** h */',
    });
    expect(checkWorkspace(tree, loadConfig(tree))).toEqual([]);
  });

  it('takes a mocked folder for a module only when it has an index', () => {
    const tree = tempTree({
      'src/bare/x.ts': '/** h */',
      'src/js/index.js': '',
      'src/mjs/index.mjs': '',
      'tests/x.test.ts':
        "/** h */\nvi.mock('../src/bare');\nvi.mock('../src/js');\nvi.mock('../src/mjs');\nvi.mock('../src/bare/x.ts');",
    });
    expect(checkWorkspace(tree, loadConfig(tree))).toEqual([
      expect.objectContaining({ rule: 'mock-paths', file: 'tests/x.test.ts', line: 2 }),
    ]);
  });
});
