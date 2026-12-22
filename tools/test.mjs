// Run a few test files, in line with everybody else's: four runs at once on this Mac, the first to
// come goes first, two workers each, at the same priority as everything else here. A fifth slot is for
// short runs alone: up to 3 files, ended after 3 minutes. Such a run takes whichever comes free first.
// One file alone that took under 20 seconds the last time, or was never run, and needs no browser, does not wait in the lines:
// three such at a time, ended after a minute. One that was ended there takes its place in the line the next time.
// A run that says nothing for 5 minutes, or whose starter is gone, is ended and gives its slot back.
//
//   node tools/test.mjs tests/hero/a.test.ts tests/b.test.ts     runs these
//   node tools/test.mjs --for src/hero/a.ts                      runs nothing: names the tests that reach
//                                                                this file, the nearest first
//   --minutes 10     ended after so long (10). More than 3 asks for a long slot
//   -- -t "falls"    everything after -- goes to vitest
//
// It tests the folder you are in. For your files on a clean main, use tools/try.mjs: the same line.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { testsOf } from './ship/imports.mjs';
import { TESTS, TEST_LINE, inLine, tookLast } from './ship/slots.mjs';
import { watched } from './ship/watched.mjs';

const here = process.cwd(), home = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2), split = args.indexOf('--'), more = split < 0 ? [] : args.splice(split).slice(1);
const SHORT = { files: 3, minutes: 3 };
const at = args.indexOf('--minutes'), given = at < 0 ? null : Number(args.splice(at, 2)[1]), minutes = given ?? 10;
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

// The timing lock belongs to the repository, and the folder under test may be a copy outside it.
process.chdir(home);
const { CHECK, FEW, quiet, withRoom } = await import('./ship/quiet.mjs');
process.chdir(here);

const what = tests.map((file) => (statSync(file).isDirectory() ? `all of ${file}` : basename(file, '.test.ts'))).join(', ').slice(0, 80);
const run = (limit, why) => watched([here, home].map((top) => join(top, 'node_modules/vitest/vitest.mjs')).find(existsSync), ['run', '--maxWorkers', '2', ...tests, ...more], { cwd: here, minutes: limit, why });
const short = tests.length <= SHORT.files && tests.every((file) => statSync(file).isFile()) && (given ?? 0) <= SHORT.minutes;
const soon = !more.length && given === null && tests.length === 1 && short && !/agent-browser|bench\/chrome/.test(readFileSync(tests[0], 'utf8')) && (tookLast(what) ?? 0) < 20;
// (its place in this Mac's memory first: a run that waits for that must not keep a slot from others)
if (soon) {
  process.env.ROOM_PLACE ||= '-1';
  process.exitCode = await inLine('quick', 4, what, () => quiet(() => run(1, 'It has more than a minute only in the line: run it again.'), console.log, `tests: ${what}`));
} else process.exitCode = await withRoom(() => inLine(TEST_LINE, TESTS, what, (quick) => quiet(() => (quick && minutes > SHORT.minutes
  ? run(SHORT.minutes, 'It had the slot for short runs. Add --minutes 10 to wait for a long one.')
  : run(minutes, 'Name fewer tests, or give it more --minutes.')), console.log, `tests: ${what}`), { short }), `tests: ${what}`, short ? FEW : CHECK);
