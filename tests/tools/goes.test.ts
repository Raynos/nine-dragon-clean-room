import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
// @ts-expect-error: a plain script, without types
import { mine } from '../../tools/ship/goes.mjs';

let work: string;
beforeEach(() => { work = mkdtempSync(join(tmpdir(), 'goes-')); });
afterEach(() => rmSync(work, { recursive: true, force: true }));
const until = async (done: () => boolean) => { while (!done()) await new Promise((next) => setTimeout(next, 50)); };

test('a killed run leaves no folder behind, and what lies beside it stays', async () => {
  const folder = join(work, 'copy'), beside = join(work, 'beside');
  mkdirSync(beside);
  const tool = resolve(import.meta.dirname, '../../tools/ship/goes.mjs');
  const run = spawn(process.execPath, ['--input-type=module', '-e', `import { mkdirSync } from 'node:fs'; import { goesWithMe } from ${JSON.stringify(tool)};
    goesWithMe(${JSON.stringify(folder)}); mkdirSync(${JSON.stringify(join(folder, 'deep'))}, { recursive: true }); setTimeout(() => {}, 60000);`]);
  await until(() => existsSync(join(folder, 'deep')));
  await new Promise((next) => setTimeout(next, 2500));
  expect(existsSync(folder)).toBe(true);
  run.kill('SIGKILL');
  await until(() => !existsSync(folder));
  expect(existsSync(beside)).toBe(true);
}, 60_000);

test('folders of dead runs are cleared by their number, and no others', async () => {
  const dead = spawn(process.execPath, ['-e', '']);
  await new Promise((done) => dead.on('close', done));
  for (const name of [String(dead.pid), `${dead.pid}.index`, String(process.pid), `${process.pid}.index`, 'notes', `old-${dead.pid}`]) mkdirSync(join(work, name));
  expect(mine(work)).toEqual([String(process.pid)]);
  expect(readdirSync(work).sort()).toEqual([String(process.pid), `${process.pid}.index`, 'notes', `old-${dead.pid}`].sort());
});
