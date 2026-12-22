import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';

const TOOL = resolve(import.meta.dirname, '../../tools/timing.mjs');

test('busy jobs run side by side, and never beside a timing', async () => {
  const work = mkdtempSync(join(tmpdir(), 'timing-'));
  execFileSync('git', ['init', '-q'], { cwd: work });
  const log = join(work, 'log'), job = join(work, 'job.mjs');
  writeFileSync(log, '');
  writeFileSync(job, `import { appendFileSync } from 'node:fs'; const say = (x) => appendFileSync(${JSON.stringify(log)}, x + process.argv[2] + '\\n');
    say('+'); await new Promise((done) => setTimeout(done, 500)); say('-');`);
  const run = (name: string, ...busy: string[]) => new Promise((done) =>
    spawn(process.execPath, [TOOL, ...busy, '--', process.execPath, job, name], { cwd: work }).on('close', done));
  appendFileSync(log, '');
  expect(await Promise.all([run('a', '--busy'), run('b', '--busy'), run('T'), run('U'), run('c', '--busy')])).toEqual([0, 0, 0, 0, 0]);
  const running = new Set<string>();
  let sideBySide = 0;
  for (const line of readFileSync(log, 'utf8').trim().split('\n')) {
    if (line[0] === '-') { running.delete(line[1]); continue; }
    running.add(line[1]);
    if (running.has('T') || running.has('U')) expect(running.size).toBe(1);
    sideBySide = Math.max(sideBySide, running.size);
  }
  rmSync(work, { recursive: true });
  expect(sideBySide).toBeGreaterThan(1);
});
