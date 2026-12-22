// Test your files on the last commit, away from everybody else's half-done work.
//
//   node tools/try.mjs src/hero/a.ts tests/hero/a.test.ts                 types, then the tests you named
//   node tools/try.mjs src/hero/a.ts -- tests/hero tests/camera.test.ts   types, then these tests
//
// It writes main plus the files you name into a throwaway folder and removes it afterwards.
import { spawnSync } from 'node:child_process';
import { rmSync, symlinkSync } from 'node:fs';
import { setPriority } from 'node:os';
import { basename, join } from 'node:path';
import { quiet } from './ship/quiet.mjs';
import { Refused, buildTree, named, root, tip, writeOut } from './ship/repo.mjs';
import { inLine } from './ship/slots.mjs';

const args = process.argv.slice(2), split = args.indexOf('--');
const files = split < 0 ? args : args.slice(0, split);
const folder = join(root, '.vite/try', String(process.pid));

process.on('SIGINT', () => { clear(); process.exit(130); });
const clear = () => { for (const path of [folder, `${folder}.index`]) rmSync(path, { recursive: true, force: true }); };
const step = (what, script, ...rest) => {
  const started = Date.now();
  const done = spawnSync(process.execPath, [join(root, 'node_modules', script), ...rest], { cwd: folder, stdio: 'inherit' });
  console.log(`${what}: ${done.status === 0 ? 'passed' : 'FAILED'} in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  return done.status === 0;
};

try {
  const commit = tip(), paths = named(files, commit);
  const tests = split < 0 ? paths.filter((path) => path.endsWith('.test.ts')) : args.slice(split + 1);
  const what = `try ${(tests.length ? tests : paths).map((path) => basename(path, '.test.ts')).join(', ')}`.slice(0, 80);
  setPriority(19);
  // The same line as tools/test.mjs.
  await inLine('tests', 4, what, () => quiet(async () => {
    writeOut(buildTree(commit, paths).tree, folder);
    symlinkSync(join(root, 'node_modules'), join(folder, 'node_modules'));
    const passed = step('Types', 'typescript/bin/tsc', '--noEmit') && (!tests.length || step('Tests', 'vitest/vitest.mjs', 'run', '--maxWorkers', '2', ...tests));
    process.exitCode = passed ? 0 : 1;
  }, console.log, what));
} catch (error) {
  if (!(error instanceof Refused)) throw error;
  console.error(error.message);
  process.exitCode = 1;
} finally { clear(); }
