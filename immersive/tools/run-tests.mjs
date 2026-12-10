// Standalone Node checks, intentionally separate from Vitest's test registry.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tests = readdirSync(join(here, 'tests'), { withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.endsWith('.test.mjs'))
  .map(entry => entry.name).sort();
let failures = 0;
if (!tests.length) {
  console.error('No immersive standalone tests found.');
  process.exitCode = 1;
} else {
  for (const name of tests) {
    console.log(`\n--- ${name} ---`);
    const result = spawnSync(process.execPath, [join(here, 'tests', name)], {
      cwd: resolve(here, '..'), stdio: 'inherit', timeout: 120_000,
    });
    if (result.status !== 0 || result.error) {
      failures++;
      console.error(`FAIL ${name}: ${result.error?.message ?? result.signal ?? result.status}`);
    }
  }
  console.log(`\nImmersive standalone tests: ${tests.length - failures}/${tests.length} passed.`);
  process.exitCode = failures ? 1 : 0;
}
