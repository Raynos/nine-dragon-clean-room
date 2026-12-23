import { expect, test } from 'vitest';
// @ts-expect-error a plain script without types
import { firstRed, redsOf, rowOf } from '../../tools/whose-red.mjs';

test('the red tests of a job\'s log are found by file and name, with what they say', () => {
  const at = '2026-12-23T05:58:01.1234567Z ', log = ['     × refuses error TS2322 in src/bad.ts 470ms', '\x1b[31m FAIL \x1b[39m tests/a.test.ts > a group > holds [x]', '\x1b[31m FAIL \x1b[39m tests/a.test.ts > a group > holds [y]', '\x1b[31mAssertionError\x1b[39m: expected 1 to be 2', ' FAIL  tests/b.test.ts [ tests/b.test.ts ]', 'Error: Cannot find module', 'src/x.ts(4,2): error TS2322: Type', ' Test Files  2 failed | 9 passed (11)'].map((l) => at + l).join('\n');
  expect(redsOf(log)).toEqual({ types: ['src/x.ts(4,2): error TS2322: Type'], tests: [{ file: 'tests/a.test.ts', name: 'a group > holds [x]', says: 'AssertionError: expected 1 to be 2' }, { file: 'tests/a.test.ts', name: 'a group > holds [y]', says: 'AssertionError: expected 1 to be 2' }, { file: 'tests/b.test.ts', name: '', says: 'Error: Cannot find module' }] });
});

test('the first red commit is found by halving, and a commit that can\'t be tried leaves two', async () => {
  const commits = Array.from({ length: 40 }, (_, i) => i);
  for (const first of [0, 1, 17, 39]) { let n = 0; expect(await firstRed(commits, (i: number) => { n++; return i >= first ? 'red' : 'green'; })).toEqual({ from: first - 1, to: first }); expect(n).toBeLessThan(7); }
  expect(await firstRed(commits, (i: number) => (i === 17 ? null : i > 17 ? 'red' : 'green'))).toEqual({ from: 16, to: 18 }); expect(await firstRed(commits, () => null)).toEqual({ from: -1, to: 39 });
});

test('the row stands at the end of the subject', () => { expect([rowOf('Mend (the) door (O4)'), rowOf('Mend it')]).toEqual(['O4', 'no row']); });
