import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';

const TOOL = resolve(import.meta.dirname, '../../tools/timing.mjs');

test('those who wait see the label, or the command without its folders', () => {
  const work = mkdtempSync(join(tmpdir(), 'timing-'));
  execFileSync('git', ['init', '-q'], { cwd: work });
  writeFileSync(join(work, 'show.mjs'), "import { readFileSync, readdirSync } from 'node:fs'; for (const file of readdirSync('.git/ship')) if (file.startsWith('timing.holder.')) console.log(readFileSync('.git/ship/' + file, 'utf8'));");
  const show = (...flags: string[]) => execFileSync(process.execPath, [TOOL, ...flags, '--', process.execPath, join(work, 'show.mjs')], { cwd: work, encoding: 'utf8' });
  expect(show('--label', 'draws, 90 s (B9b)')).toMatch(/since [\d:]+, draws, 90 s \(B9b\)/);
  expect(show('--busy')).toMatch(/since [\d:]+, node show\.mjs/);
  rmSync(work, { recursive: true });
});

test('busy jobs run side by side, and never beside a timing', async () => {
  const work = mkdtempSync(join(tmpdir(), 'timing-'));
  execFileSync('git', ['init', '-q'], { cwd: work });
  const log = join(work, 'log'), job = join(work, 'job.mjs');
  writeFileSync(log, '');
  // The first two busy jobs wait until both have begun, so on a slow machine too they must overlap.
  writeFileSync(job, `import { appendFileSync, readFileSync } from 'node:fs';
    const [log, name] = process.argv.slice(2), say = (sign) => appendFileSync(log, sign + name + '\\n'), rest = (ms) => new Promise((done) => setTimeout(done, ms));
    say('+');
    if ('ab'.includes(name)) while (!/\\+a[^]*\\+b|\\+b[^]*\\+a/.test(readFileSync(log, 'utf8'))) await rest(50);
    await rest(500); say('-');`);
  const run = (name: string, ...busy: string[]) => new Promise((done) =>
    spawn(process.execPath, [TOOL, ...busy, '--', process.execPath, job, log, name], { cwd: work }).on('close', done));
  const first = [run('a', '--busy'), run('b', '--busy')];
  while (!/\+a[^]*\+b|\+b[^]*\+a/.test(readFileSync(log, 'utf8'))) await new Promise((done) => setTimeout(done, 50));
  expect(await Promise.all([...first, run('T'), run('U'), run('c', '--busy')])).toEqual([0, 0, 0, 0, 0]);
  const running = new Set<string>();
  for (const line of readFileSync(log, 'utf8').trim().split('\n')) {
    if (line[0] === '-') { running.delete(line[1]); continue; }
    running.add(line[1]);
    if (running.has('T') || running.has('U')) expect(running.size).toBe(1);
  }
  rmSync(work, { recursive: true });
});

test('a waiting timing names every job that is running, and lets new ones in after a while', async () => {
  const work = mkdtempSync(join(tmpdir(), 'timing-'));
  execFileSync('git', ['init', '-q'], { cwd: work });
  const log = join(work, 'log'), job = join(work, 'job.mjs');
  writeFileSync(log, '');
  // The long job ends only when the late one has run, so a timing that kept its place would hang here.
  writeFileSync(job, `import { appendFileSync, readFileSync } from 'node:fs';
    const [log, name] = process.argv.slice(2), rest = (ms) => new Promise((done) => setTimeout(done, ms));
    appendFileSync(log, '+' + name + '\\n');
    if (name !== 'late' && name !== 'T') while (!readFileSync(log, 'utf8').includes('+late')) await rest(50);
    appendFileSync(log, '-' + name + '\\n');`);
  const until = async (done: () => boolean) => { while (!done()) await new Promise((next) => setTimeout(next, 50)); };
  const run = (name: string, ...flags: string[]) => {
    const child = spawn(process.execPath, [TOOL, ...flags, '--label', `the ${name} job`, '--', process.execPath, job, log, name], { cwd: work, env: { ...process.env, TIMING_PATIENCE: '2' } });
    const it = { said: '', done: new Promise((done) => child.on('close', done)) };
    child.stdout.on('data', (some) => { it.said += some; });
    return it;
  };
  const long = [run('one', '--busy'), run('two', '--busy')];
  await until(() => /\+one/.test(readFileSync(log, 'utf8')) && /\+two/.test(readFileSync(log, 'utf8')));
  const timing = run('T');
  await until(() => timing.said.includes('Waiting for the timing lock'));
  expect(timing.said).toContain('the one job');
  expect(timing.said).toContain('the two job');
  expect(await Promise.all([...long, run('late', '--busy'), timing].map(({ done }) => done))).toEqual([0, 0, 0, 0]);
  expect(readFileSync(log, 'utf8').trim().split('\n').slice(-2)).toEqual(['+T', '-T']);
  rmSync(work, { recursive: true });
});

test('two timings that wait for a long job do not shut the others out by turns', async () => {
  const work = mkdtempSync(join(tmpdir(), 'timing-'));
  execFileSync('git', ['init', '-q'], { cwd: work });
  const stop = join(work, 'stop'), env = { ...process.env, TIMING_PATIENCE: '1' };
  const run = (flags: string[], code: string) => {
    const child = spawn(process.execPath, [TOOL, ...flags, '--', process.execPath, '-e', code], { cwd: work, env }), it = { said: '', done: new Promise((done) => child.on('close', done)) };
    child.stdout.on('data', (some) => { it.said += some; });
    return it;
  };
  const long = run(['--busy'], `console.log('begun'); const t = setInterval(() => { if (require('fs').existsSync(${JSON.stringify(stop)})) clearInterval(t); }, 50)`);
  while (!long.said.includes('begun')) await new Promise((next) => setTimeout(next, 50));
  const timings = [run([], 'console.log(7)'), run([], 'console.log(7)')];
  while (!timings.some(({ said }) => /Letting (the )?others in/.test(said))) await new Promise((next) => setTimeout(next, 50));
  await new Promise((next) => setTimeout(next, 300));
  // for the next few seconds whoever comes gets in at once
  for (let i = 0; i < 3; i++) { const one = run(['--busy'], 'console.log(8)'); await one.done; expect(one.said).not.toContain('Waiting for'); }
  writeFileSync(stop, '');
  await Promise.all([long, ...timings].map(({ done }) => done));
  for (const { said } of timings) expect(said).toContain('7');
  rmSync(work, { recursive: true });
}, 60_000);

test('a quiet window stays first in line until it opens, and gives up when it is told to', async () => {
  const work = mkdtempSync(join(tmpdir(), 'timing-')), quiet = resolve(import.meta.dirname, '../../tools/ship/quiet.mjs');
  execFileSync('git', ['init', '-q'], { cwd: work });
  const log = join(work, 'log'), env = { ...process.env, TIMING_PATIENCE: '0.3' };
  writeFileSync(log, '');
  const said = () => readFileSync(log, 'utf8'), note = (name: string) => `require('fs').appendFileSync(${JSON.stringify(log)}, '${name} ')`;
  const start = (...line: string[]) => { const child = spawn(process.execPath, line, { cwd: work, env }); return new Promise((done) => child.on('close', done)); };
  const busy = (name: string, ms: number) => start(TOOL, '--busy', '--', process.execPath, '-e', `${note(name)}; setTimeout(() => {}, ${ms})`);
  const window = (minutes: number) => start('--input-type=module', '-e', `import { appendFileSync } from 'node:fs'; import { first } from ${JSON.stringify(quiet)};
    await first(() => appendFileSync(${JSON.stringify(log)}, 'window '), () => {}, 'a window', ${minutes}).catch((error) => { appendFileSync(${JSON.stringify(log)}, error.constructor.name + ' '); });`);
  const long = busy('long', 6000);
  while (!said().includes('long')) await new Promise((next) => setTimeout(next, 50));
  const opens = window(1);
  await new Promise((next) => setTimeout(next, 1500));
  const later = busy('later', 0);
  await Promise.all([long, opens, later]);
  expect(said()).toBe('long window later ');
  const other = busy('other', 5000);
  while (!said().includes('other')) await new Promise((next) => setTimeout(next, 50));
  await window(0.02);
  expect(said()).toBe('long window later other Busy ');
  await busy('last', 0);
  expect(said()).toContain('last');
  await other;
  rmSync(work, { recursive: true });
}, 60_000);

test('a timing that never ends is ended, with what it started, and others go on', async () => {
  const work = mkdtempSync(join(tmpdir(), 'timing-'));
  execFileSync('git', ['init', '-q'], { cwd: work });
  const pid = join(work, 'pid');
  const slow = spawnSync(process.execPath, [TOOL, '--minutes', '0.05', '--', '/bin/sh', '-c', `sleep 600 & echo $! > '${pid}'; wait`], { cwd: work, encoding: 'utf8' });
  expect(slow.status).not.toBe(0);
  expect(slow.stderr).toContain('Ended after 0.05 minutes');
  // (the system lists a program that was just ended for a moment more)
  await expect.poll(() => spawnSync('ps', ['-p', readFileSync(pid, 'utf8').trim()]).status, { timeout: 2000 }).toBe(1);
  expect(execFileSync(process.execPath, [TOOL, '--', process.execPath, '-e', 'console.log(7)'], { cwd: work, encoding: 'utf8' })).toContain('7');
  rmSync(work, { recursive: true });
});
