import { defineConfig } from 'vitest/config';

/** Tests run in node, and `--coverage` enforces these thresholds over `src/`. */
export default defineConfig({
  test: {
    environment: 'node',
    testTimeout: 60_000,
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/cli.ts'],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
});
