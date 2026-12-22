// Run a few test files, in line with everybody else's: four runs at once on this Mac, the first to
// come goes first, two workers each, and behind the city's own testers.
//
//   node tools/test.mjs tests/hero/a.test.ts tests/b.test.ts     runs these
//   node tools/test.mjs --for src/hero/a.ts                      runs nothing: names the tests that reach
//                                                                this file, the nearest first
//   --minutes 10     ended after so long (10)
//   -- -t "falls"    everything after -- goes to vitest
//
// It tests the folder you are in. For your files on a clean main, use tools/try.mjs: the same line.
import { spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { setPriority } from 'node:os';
import { basename, join, relative, resolve } from 'node:path';
import { testsOf } from './ship/imports.mjs';
import { inLine } from './ship/slots.mjs';

const here = process.cwd(), home = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2), split = args.indexOf('--'), more = split < 0 ? [] : args.splice(split).slice(1);
const at = args.indexOf('--minutes'), minutes = at < 0 ? 10 : Number(args.splice(at, 2)[1]);
const asks = args.includes('--for');
if (asks) args.splice(args.indexOf('--for'), 1);
const files = args.map((file) => relative(here, resolve(here, file)));
// A folder of tests may be named too.
const tests = files.filter((file) => /\.test\.ts$|^tests(?:\/[^.]*)?$/.test(file)), others = files.filter((file) => !tests.includes(file));
const usage = (why) => {
  console.error(`${why}\nusage: node tools/test.mjs [--minutes 10] <tests/a.test.ts ...> [-- vitest options]\n       node tools/test.mjs --for <changed files>`);
  process.exit(2);
};

if (!files.length || !(minutes > 0)) usage('Name the test files.');
for (const file of files) if (!existsSync(file)) usage(`${file}: no such file.`);
if (asks || others.length) {
  const about = asks ? files : others, near = testsOf(about, here).filter(({ test }) => asks || !tests.includes(test));
  console.log(near.length ? `Tests that reach ${about.join(', ')}, the nearest first:` : `No ${tests.length ? 'other ' : ''}test reaches ${about.join(', ')}.`);
  for (const { test, steps } of near.slice(0, 12)) console.log(`  ${test}   ${steps} ${steps === 1 ? 'import' : 'imports'} away`);
  if (near.length > 12) console.log(`  and ${near.length - 12} farther away`);
  if (asks) process.exit(0);
  if (!tests.length) usage('Nothing was run. Name the tests you want.');
}

setPriority(19);
// The timing lock belongs to the repository, and the folder under test may be a copy outside it.
process.chdir(home);
const { quiet } = await import('./ship/quiet.mjs');
process.chdir(here);

const what = tests.map((file) => (statSync(file).isDirectory() ? `all of ${file}` : basename(file, '.test.ts'))).join(', ').slice(0, 80);
// Vitest ends when this process is gone, so that a slot that comes free is really free.
const LEASH = 'data:text/javascript,const up=process.ppid;setInterval(()=>{if(process.ppid!==up)process.exit(1)},2000).unref()';
let child = null;
const end = () => { try { if (child) process.kill(-child.pid, 'SIGKILL'); } catch { /* gone already */ } };
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { end(); process.exit(130); });

const run = () => new Promise((done) => {
  const vitest = [here, home].map((top) => join(top, 'node_modules/vitest/vitest.mjs')).find(existsSync);
  child = spawn(process.execPath, ['--import', LEASH, vitest, 'run', '--maxWorkers', '2', ...tests, ...more], { cwd: here, stdio: 'inherit', detached: true });
  const late = setTimeout(() => {
    console.error(`Ended after ${minutes} minutes. Name fewer tests, or give it more --minutes.`);
    end();
  }, minutes * 60_000);
  child.on('close', (code) => { clearTimeout(late); done(code ?? 124); });
});
process.exitCode = await inLine('tests', 4, what, () => quiet(run, console.log, `tests: ${what}`));
