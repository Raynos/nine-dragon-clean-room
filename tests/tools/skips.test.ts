import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
// @ts-expect-error a plain script
import { MAY, skipsOf } from '../../tools/skips.mjs';

const run = (file: string, ...cases: [string, string][]): object => ({ name: `/here/${file}`, assertionResults: cases.map(([fullName, status]) => ({ fullName, status })) });
it('lets nothing be left out that is not on the list, and of a file with names only those', () => {
  const may = { 'tests/a.test.ts': 'why', 'tests/b.test.ts': [/by hand$/, 'why'] }, all = { testResults: [run('tests/a.test.ts', ['x', 'skipped']), run('tests/b.test.ts', ['one by hand', 'skipped'], ['two', 'skipped'], ['three', 'passed']), run('tests/c.test.ts', ['y', 'pending'], ['z', 'failed'])] };
  expect(skipsOf(all, '/here', may)).toEqual({ bad: [{ file: 'tests/b.test.ts', names: ['two'] }, { file: 'tests/c.test.ts', names: ['y'] }], fine: 2 });
});
it('lists only tests that are there', () => { expect(Object.keys(MAY).filter((f) => !existsSync(f))).toEqual([]); });
