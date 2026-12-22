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
const run = (name: string, ...flags: (string | NodeJS.ProcessEnv)[]) => {
  const env = flags.find((flag) => typeof flag !== 'string') ?? { ...process.env, SLOTS_DIR: work, ROOM_PLACE: '-1' };   // (not in this Mac's line for memory)
  const child = spawn(process.execPath, [TOOL, ...flags.filter((flag) => typeof flag === 'string'), `tests/${name}.test.ts`], { cwd: work, env });
  const it = { child, out: '', done: new Promise<number | null>((done) => child.on('close', done)) };
  child.stdout.on('data', (some) => { it.out += some; });
  child.stderr.on('data', (some) => { it.out += some; });
  return it;
};

test('four long runs at once, the fifth waits and is told for whom, and a killed one frees its slot', async () => {
  for (const name of ['a', 'b', 'c', 'd']) make(name, 'go');
  make('e', '+e'); make('f', '+f');
  const long = (name: string) => run(name, '--minutes', '9'), four = ['a', 'b', 'c', 'd'].map(long);
  await until(() => said().split('+').length === 5);
  const fifth = long('e');
  await until(() => fifth.out.includes('Waiting'));
  expect(fifth.out).toMatch(/Waiting \d+ s for one of 4 slots, 0 ahead of you\. Running: .*\ba \(\d+ s\)/);
  const sixth = long('f');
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
}, 120_000);

test('a short run goes past long ones that wait, one short run at a time, and no long one takes its slot', async () => {
  for (const name of ['a', 'b', 'c', 'd', 'w']) make(name, 'go');
  make('n', '+n'); make('s', 'on');
  const four = ['a', 'b', 'c', 'd'].map((name) => run(name, '--minutes', '9'));
  await until(() => said().split('+').length === 5);
  const waits = run('w', '--minutes', '9');
  await until(() => waits.out.includes('Waiting'));
  mkdirSync(join(work, 'quick')); writeFileSync(join(work, 'quick/ended'), ['s', 'n'].map((what) => `${JSON.stringify({ at: '2026-01-01', ran: 60, what })}\n`).join(''));   // (known to be long: not beside the line)
  const first = run('s');
  await until(() => said().includes('+s'));
  const second = run('n');
  await until(() => second.out.includes('Waiting'));
  expect(second.out).toMatch(/for the short slot, 0 ahead of you, or one of 4 slots, 1 ahead of you/);
  expect(said()).not.toMatch(/\+[wn]/);
  writeFileSync(log, `${said()}on\n`);
  expect(await Promise.all([first.done, second.done])).toEqual([0, 0]);
  // The slot is free now, and the long one still waits.
  await new Promise((next) => setTimeout(next, 1500));
  expect(said()).not.toContain('+w');
  writeFileSync(log, `${said()}go\n`);
  expect(await Promise.all([...four, waits].map(({ done }) => done))).toEqual([0, 0, 0, 0, 0]);
  // Whoever waits next is told how long the others took.
  expect(readFileSync(join(work, 'tests-2/ended'), 'utf8').trim().split('\n').map((line) => JSON.parse(line).short)).toContain(true);
}, 120_000);

test.runIf(process.platform === 'darwin')('runs that wait for memory keep no slot from one that has its place', async () => {
  for (const name of ['a', 'b', 'c', 'd']) make(name, 'go');
  make('e', '+e');
  // a line for memory of their own, with nothing to give away
  const { ROOM_PLACE: _, ...plain } = process.env, full = { ...plain, SLOTS_DIR: work, ROOM_DIR: work, ROOM_TOTAL: '8', ROOM_OTHERS: '8', ROOM_DISK: '40', ROOM_CITY: '0', ROOM_SWAP: '0' };
  const four = ['a', 'b', 'c', 'd'].map((name) => run(name, full, '--minutes', '9'));
  await until(() => four.every(({ out }) => out.includes('Waiting for memory')));
  expect(await run('e', { ...full, ROOM_PLACE: '-1' }, '--minutes', '9').done).toBe(0);
  expect(said()).not.toMatch(/\+[abcd]/);
  for (const { child } of four) child.kill('SIGKILL');
}, 60_000);

test.runIf(process.platform === 'darwin')('one short file goes at once, beside both lines, three at a time; one that took long the last time does not', async () => {
  for (const name of ['a', 'b', 'c', 'd', 'e']) make(name, 'go');
  const { ROOM_PLACE: _, ...plain } = process.env, full = { ...plain, SLOTS_DIR: work, ROOM_DIR: work, ROOM_TOTAL: '8', ROOM_OTHERS: '8', ROOM_DISK: '40', ROOM_CITY: '0', ROOM_SWAP: '0' };
  mkdirSync(join(work, 'quick')); writeFileSync(join(work, 'quick/ended'), `${JSON.stringify({ at: '2026-01-01', ran: 60, what: 'e' })}\n`);
  const three = ['a', 'b', 'c'].map((name) => run(name, full));
  await until(() => said().split('+').length === 4);
  const fourth = run('d', full), slow = run('e', full);
  await until(() => fourth.out.includes('Waiting') && slow.out.includes('Waiting for memory'));
  expect(fourth.out).toContain('one of 3 slots'); expect(said()).not.toMatch(/\+[de]/);
  writeFileSync(log, `${said()}go\n`);
  expect(await Promise.all([...three, fourth].map(({ done }) => done))).toEqual([0, 0, 0, 0]);
  slow.child.kill('SIGKILL');
}, 60_000);

test('a run that takes too long is ended', async () => {
  make('slow', 'never');
  const slow = run('slow', '--minutes', '0.15');
  expect(await slow.done).not.toBe(0);
  expect(slow.out).toContain('Ended after 0.15 minutes');
}, 120_000);

test('a run that says nothing for too long is ended, and so is one whose starter is gone', async () => {
  make('hangs', 'never');
  const hangs = spawnSync(process.execPath, [TOOL, 'tests/hangs.test.ts'], { cwd: work, env: { ...process.env, SLOTS_DIR: work, ROOM_PLACE: '-1', SILENT_MINUTES: '0.2' }, encoding: 'utf8' });
  expect(hangs.status).toBe(124); expect(hangs.stderr).toContain('it had said nothing for 0.2 minutes');
  // A shell that starts it, waits, and is killed. Its output goes to us, not to a file.
  const shell = spawn('/bin/sh', ['-c', `"${process.execPath}" "${TOOL}" --minutes 9 tests/hangs.test.ts; true`], { cwd: work, env: { ...process.env, SLOTS_DIR: work, ROOM_PLACE: '-1' } });
  let out = ''; shell.stdout.on('data', (some) => { out += some; }); shell.stderr.on('data', (some) => { out += some; });
  await until(() => said().split('+hangs').length === 3);
  await new Promise((next) => setTimeout(next, 3500));
  shell.kill('SIGKILL');
  await until(() => out.includes('whoever started it is gone'));
}, 120_000);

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
