import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';

const TOOL = resolve(import.meta.dirname, '../../tools/test.mjs');
let work: string, log: string;
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), 'line-')); log = join(work, 'log');
  mkdirSync(join(work, 'tests')); mkdirSync(join(work, 'src'));
  symlinkSync(resolve(import.meta.dirname, '../../node_modules'), join(work, 'node_modules'));
  writeFileSync(log, '');
});
afterEach(() => rmSync(work, { recursive: true, force: true }));

const said = () => readFileSync(log, 'utf8');
const until = async (done: () => boolean) => { while (!done()) await new Promise((next) => setTimeout(next, 50)); };
/** A test that says when it begins, then waits for a word in the log. */
const make = (name: string, word: string) => writeFileSync(join(work, `tests/${name}.test.ts`), `import { appendFileSync, readFileSync } from 'node:fs';
  import { test } from 'vitest';
  test('${name}', async () => {
    appendFileSync('log', '+${name}\\n');
    while (!readFileSync('log', 'utf8').includes('${word}')) await new Promise((next) => setTimeout(next, 50));
    appendFileSync('log', '-${name}\\n');
  }, 600000);`);
const run = (name: string, ...flags: string[]) => {
  const child = spawn(process.execPath, [TOOL, ...flags, `tests/${name}.test.ts`], { cwd: work, env: { ...process.env, SLOTS_DIR: work } });
  const it = { child, out: '', done: new Promise<number | null>((done) => child.on('close', done)) };
  child.stdout.on('data', (some) => { it.out += some; });
  child.stderr.on('data', (some) => { it.out += some; });
  return it;
};

test('four run at once, the fifth waits and is told for whom, and a killed one frees its slot', async () => {
  for (const name of ['a', 'b', 'c', 'd']) make(name, 'go');
  make('e', '+e'); make('f', '+f');
  const four = ['a', 'b', 'c', 'd'].map((name) => run(name));
  await until(() => said().split('+').length === 5);
  const fifth = run('e');
  await until(() => fifth.out.includes('Waiting'));
  expect(fifth.out).toMatch(/Waiting \d+ s for one of 4 slots, 0 ahead of you\. Running: .*\ba \(\d+ s\)/);
  const sixth = run('f');
  await until(() => sixth.out.includes('Waiting'));
  expect(sixth.out).toContain('1 ahead of you');
  expect(said()).not.toMatch(/\+[ef]/);
  four[0].child.kill('SIGKILL');
  expect(await Promise.all([fifth.done, sixth.done])).toEqual([0, 0]);
  expect(said().indexOf('+e')).toBeLessThan(said().indexOf('+f'));
  writeFileSync(log, `${said()}go\n`);
  expect(await Promise.all(four.slice(1).map(({ done }) => done))).toEqual([0, 0, 0]);
  // The killed one's vitest went with it.
  expect(said()).not.toContain('-a');
});

test('a run that takes too long is ended', async () => {
  make('slow', 'never');
  const slow = run('slow', '--minutes', '0.15');
  expect(await slow.done).not.toBe(0);
  expect(slow.out).toContain('Ended after 0.15 minutes');
});

test('it names the tests that reach a file, the nearest first', () => {
  writeFileSync(join(work, 'src/deep.ts'), 'export const deep = 1;');
  writeFileSync(join(work, 'src/top.ts'), "export { deep } from './deep';");
  writeFileSync(join(work, 'tests/near.test.ts'), "import { deep } from '../src/deep';");
  writeFileSync(join(work, 'tests/afar.test.ts'), "import { deep } from '../src/top';");
  writeFileSync(join(work, 'tests/none.test.ts'), "import { expect } from 'vitest';");
  const out = spawnSync(process.execPath, [TOOL, '--for', 'src/deep.ts'], { cwd: work, encoding: 'utf8' }).stdout;
  expect(out).toMatch(/near\.test\.ts {3}1 import away\n {2}tests\/afar\.test\.ts {3}2 imports away/);
  expect(out).not.toContain('none');
});
