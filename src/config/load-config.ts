import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ArchConfig } from './arch-config.js';

/**
 * The `arch.config.json` at `root`, with what it leaves out filled in: one package at the root,
 * no layers, `support/` and `integration/` as the extra test folders, and every package's tests
 * mirroring its `src/`. Throws, naming the field, on a file that is not that shape: a config the
 * rules misread would pass what it meant to stop.
 *
 * `parsed`: the file's text as JSON, or a throw naming the file.
 *
 * `strings`: `value` as a list of strings, or a throw naming `field`.
 */
export function loadConfig(root: string): ArchConfig {
  const path = join(root, 'arch.config.json');
  const raw = existsSync(path) ? parsed(readFileSync(path, 'utf8')) : {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    throw new Error('arch.config.json: not an object');
  const field = (name: string, fallback: unknown): unknown => {
    const entry = Object.entries(raw).find(([k]) => k === name);
    return entry ? entry[1] : fallback;
  };
  const packages = strings(field('packages', ['.']), 'packages');
  const layers = field('layers', {});
  if (typeof layers !== 'object' || layers === null || Array.isArray(layers))
    throw new Error('arch.config.json: layers is not an object');
  const ranked: Record<string, Record<string, number>> = {};
  for (const [pkg, ranks] of Object.entries(layers)) {
    if (typeof ranks !== 'object' || ranks === null || Array.isArray(ranks))
      throw new Error(`arch.config.json: layers.${pkg} is not an object`);
    const own: Record<string, number> = {};
    for (const [layer, rank] of Object.entries(ranks)) {
      if (typeof rank !== 'number' || !Number.isInteger(rank))
        throw new Error(`arch.config.json: layers.${pkg}.${layer} is not a whole number`);
      own[layer] = rank;
    }
    ranked[pkg] = own;
  }
  return {
    packages,
    layers: ranked,
    testFolders: strings(field('testFolders', ['support', 'integration']), 'testFolders'),
    testLayout: strings(field('testLayout', packages), 'testLayout'),
  };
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
