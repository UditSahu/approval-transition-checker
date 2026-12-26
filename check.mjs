import { readFile, stat } from 'node:fs/promises';
import { checkFixtures } from './approval.mjs';

const input = process.argv[2] ?? new URL('./fixtures.json', import.meta.url);
try {
  if ((await stat(input)).size > 1_000_000) throw new Error('Fixture too large');
  const results = checkFixtures(JSON.parse(await readFile(input, 'utf8')));
  for (const { name, outcomes, state, pass } of results) {
    console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${outcomes.join(', ')} (${state})`);
  }
  process.exitCode = results.every(result => result.pass) ? 0 : 1;
} catch {
  console.error('Unable to read a valid fixture file. See fixtures.json for the expected format.');
  process.exitCode = 2;
}
