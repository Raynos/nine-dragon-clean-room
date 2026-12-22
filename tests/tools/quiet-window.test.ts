import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';

// Only the stand-ins started here are ever held: WINDOW_ONLY names their folder.
const TOOL = resolve(import.meta.dirname, '../../tools/quiet-window.mjs');
let work: string, workers: ChildProcess[];
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), 'window-')); workers = [];
  writeFileSync(join(work, 'busy.mjs'), "import { appendFileSync } from 'node:fs'; setInterval(() => appendFileSync(process.argv[2], '.'), 20);");
}, 60_000);
afterEach(() => { for (const { pid } of workers) try { process.kill(pid!, 'SIGKILL'); } catch { /* gone */ } rmSync(work, { recursive: true, force: true }); });

const rest = (ms: number) => new Promise((done) => setTimeout(done, ms));
const start = (name: string) => { writeFileSync(join(work, name), ''); workers.push(spawn(process.execPath, [join(work, 'busy.mjs'), join(work, name)])); };
const count = (name: string) => readFileSync(join(work, name), 'utf8').length;
const until = async (done: () => boolean) => { while (!done()) await rest(50); };
const held = (pid: number) => spawnSync('ps', ['-o', 'state=', '-p', String(pid)], { encoding: 'utf8' }).stdout.startsWith('T');
const env = () => ({ ...process.env, WINDOW_ONLY: join(work, 'busy.mjs') });

test.runIf(process.platform === 'darwin')('it holds what is running and what starts meanwhile, and lets them go on afterwards', async () => {
  start('one');
  await until(() => count('one') > 5);
  const window = spawn(process.execPath, [TOOL, '--label', 'a test', '--', process.execPath, '-e', 'setTimeout(() => process.exit(7), 5000)'], { env: env() });
  let out = '';
  window.stdout.on('data', (some) => { out += some; });
  const ended = new Promise((done) => window.on('close', done));
  await until(() => held(workers[0].pid!));
  const before = count('one');
  start('two');
  await until(() => held(workers[1].pid!));
  expect(count('one')).toBe(before);
  expect(await ended).toBe(7);
  expect(out).toContain('Holding 1 processes');
  expect(out).toContain('Of 2 that were paused, 2 run again.'); expect(out).not.toMatch(/ENDED|STILL STANDS/);
  await until(() => count('one') > before + 5 && count('two') > 5);
}, 60_000);

test.runIf(process.platform === 'darwin')('when the window itself is killed, everything goes on', async () => {
  start('one');
  const window = spawn(process.execPath, [TOOL, '--', process.execPath, '-e', 'setTimeout(() => {}, 20000)'], { env: env() });
  await until(() => held(workers[0].pid!));
  window.kill('SIGKILL');
  await until(() => !held(workers[0].pid!));
  const now = count('one');
  await until(() => count('one') > now + 5);
}, 60_000);

test.runIf(process.platform === 'darwin')('it gives notice before it holds anybody, and the notice does not count', async () => {
  start('one');
  const window = spawn(process.execPath, [TOOL, '--notice', '2', '--minutes', '0.5', '--', process.execPath, '-e', 'setTimeout(() => process.exit(7), 1500)'], { env: env() });
  let out = '';
  window.stdout.on('data', (some) => { out += some; });
  const ended = new Promise((done) => window.on('close', done));
  await until(() => out.includes('OPEN IN 2 s'));
  await rest(1000);
  expect(held(workers[0].pid!)).toBe(false);
  await until(() => held(workers[0].pid!));
  expect(await ended).toBe(7);
}, 60_000);

test.runIf(process.platform === 'darwin')('it never lasts longer than it was given', async () => {
  start('one');
  const done = spawnSync(process.execPath, [TOOL, '--minutes', '0.1', '--', process.execPath, '-e', 'setTimeout(() => {}, 60000)'], { env: env(), encoding: 'utf8' });
  expect(done.stderr).toContain('Time is up');
  await until(() => !held(workers[0].pid!));
}, 60_000);

test.runIf(process.platform === 'darwin')('it names what was ended while it stood still, and what stands still again afterwards', async () => {
  start('one'); start('two');
  await until(() => count('one') > 5 && count('two') > 5);
  const window = spawn(process.execPath, [TOOL, '--', process.execPath, '-e', 'setTimeout(() => {}, 6000)'], { env: env() });
  let out = '';
  window.stdout.on('data', (some) => { out += some; });
  const ended = new Promise((done) => window.on('close', done));
  await until(() => held(workers[0].pid!) && held(workers[1].pid!));
  process.kill(workers[0].pid!, 'SIGKILL');
  await ended;
  expect(out).toMatch(new RegExp(`ENDED WHILE IT STOOD STILL, 1[^]*process ${workers[0].pid}, since [^]*of: `));
  expect(out).toContain('Of 2 that were paused, 1 run again.');
}, 60_000);
