import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';

const TOOL = resolve(import.meta.dirname, '../../tools/timing.mjs');

test('those who wait see the label, or the command without its folders', () => {
  const work = mkdtempSync(join(tmpdir(), 'timing-'));
  execFileSync('git', ['init', '-q'], { cwd: work });
  writeFileSync(join(work, 'show.mjs'), "import { readFileSync } from 'node:fs'; console.log(readFileSync('.git/ship/timing.holder', 'utf8'));");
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
