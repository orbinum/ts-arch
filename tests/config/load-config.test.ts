import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config/index.js';
import { tempTree } from '../support/temp-tree.js';

/** `arch.config.json`: what it leaves out is filled in, and a misshapen one is refused by field. */
describe('loadConfig', () => {
  const withConfig = (config: unknown) =>
    loadConfig(tempTree({ 'arch.config.json': JSON.stringify(config) }));

  it('fills in one package at the root, no layers, the usual test folders and layout', () => {
    expect(loadConfig(tempTree({}))).toEqual({
      packages: ['.'],
      layers: {},
      testFolders: ['support', 'integration'],
      testLayout: ['.'],
    });
    expect(withConfig({ packages: ['packages/*'], layers: { '.': { a: 1 } } })).toEqual({
      packages: ['packages/*'],
      layers: { '.': { a: 1 } },
      testFolders: ['support', 'integration'],
      testLayout: ['packages/*'],
    });
  });

  it.each(['packages', 'layers', 'testFolders', 'testLayout'])(
    'rejects an explicit null for %s rather than applying the default',
    (field) => {
      expect(() => withConfig({ [field]: null })).toThrow(`arch.config.json: ${field} is not`);
    },
  );

  it('refuses a config that is not its shape, naming the field', () => {
    expect(() => loadConfig(tempTree({ 'arch.config.json': '{ packages: ' }))).toThrow(
      'arch.config.json: not JSON',
    );
    expect(() => withConfig([])).toThrow('not an object');
    expect(() => withConfig({ packages: 'src' })).toThrow('packages is not a list of strings');
    expect(() => withConfig({ layers: [] })).toThrow('layers is not an object');
    expect(() => withConfig({ layers: { '.': 1 } })).toThrow('layers.. is not an object');
    expect(() => withConfig({ layers: { '.': { a: 1.5 } } })).toThrow(
      'layers...a is not a whole number',
    );
    expect(() => withConfig({ testFolders: [1] })).toThrow('testFolders is not a list of strings');
  });
});
