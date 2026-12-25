import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ArchConfig } from './arch-config.js';

/**
 * The `arch.config.json` at `root`, with what it leaves out filled in: one package at the root,
 * no layers, `support/` and `integration/` as the extra test folders, and every package's tests
 * mirroring its `src/`. Throws, naming the field, on a file that is not that shape, a field set to
 * `null` or one it does not know included: a config the rules misread would pass what it meant to stop.
 *
 * `FIELDS`: what the file may hold; `$schema` is for the editor.
 *
 * `ranksOf`: `value` as the rank of each layer of the package `pkg`, or a throw naming the field.
 *
 * `parsed`: the file's text as JSON, or a throw naming the file.
 *
 * `strings`: `value` as a list of strings, or a throw naming `field`.
 */
const FIELDS: readonly string[] = ['$schema', 'packages', 'layers', 'testFolders', 'testLayout'];

export function loadConfig(root: string): ArchConfig {
  const path = join(root, 'arch.config.json');
  const raw = existsSync(path) ? parsed(readFileSync(path, 'utf8')) : {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    throw new Error('arch.config.json: not an object');
  const unknown = Object.keys(raw).find((name) => !FIELDS.includes(name));
  if (unknown !== undefined) throw new Error(`arch.config.json: unknown field ${unknown}`);
  const given: Record<string, unknown> = { ...raw };
  const {
    packages = ['.'],
    layers = {},
    testFolders = ['support', 'integration'],
    testLayout = packages,
  } = given;
  if (typeof layers !== 'object' || layers === null || Array.isArray(layers))
    throw new Error('arch.config.json: layers is not an object');
  return {
    packages: strings(packages, 'packages'),
    layers: Object.fromEntries(
      Object.entries(layers).map(([pkg, ranks]) => [pkg, ranksOf(ranks, pkg)]),
    ),
    testFolders: strings(testFolders, 'testFolders'),
    testLayout: strings(testLayout, 'testLayout'),
  };
}

function ranksOf(value: unknown, pkg: string): Record<string, number> {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error(`arch.config.json: layers.${pkg} is not an object`);
  return Object.fromEntries(
    Object.entries(value).map(([layer, rank]) => {
      if (typeof rank !== 'number' || !Number.isInteger(rank))
        throw new Error(`arch.config.json: layers.${pkg}.${layer} is not a whole number`);
      return [layer, rank];
    }),
  );
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`arch.config.json: not JSON (${String(error)})`, { cause: error });
  }
}

function strings(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || !value.every((v) => typeof v === 'string'))
    throw new Error(`arch.config.json: ${field} is not a list of strings`);
  return value;
}
