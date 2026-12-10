/**
 * Runs the Vitest suites of the main repository and writes how many tests each file has to
 * src/data/tests.json. The API suite needs its local PostgreSQL. Run: bun run count-tests
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const SOURCE = resolve(process.env.SOURCE_REPO ?? '../provision-fondos');
const output = join(mkdtempSync(join(tmpdir(), 'tests-')), 'report.json');
const counts: Record<string, number> = {};

for (const workspace of ['apps/api', 'apps/web', 'packages/shared']) {
  execFileSync('bunx', ['vitest', 'run', '--reporter=json', `--outputFile=${output}`], {
    cwd: join(SOURCE, workspace),
    stdio: 'ignore',
  });
  const report = JSON.parse(readFileSync(output, 'utf8')) as {
    testResults: { name: string; assertionResults: unknown[] }[];
  };
  for (const file of report.testResults) {
    counts[relative(SOURCE, file.name)] = file.assertionResults.length;
  }
}

const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync('src/data/tests.json', `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`${Object.values(counts).reduce((sum, n) => sum + n, 0)} tests counted`);
