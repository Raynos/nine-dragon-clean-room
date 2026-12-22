// Test your files on the last commit, away from everybody else's half-done work.
//
//   node tools/try.mjs src/hero/a.ts tests/hero/a.test.ts                 types, then the tests you named
//   node tools/try.mjs src/hero/a.ts -- tests/hero tests/camera.test.ts   types, then these tests
//   node tools/try.mjs src/hero/a.ts                                      the types alone: seconds, and no waiting in the line for memory
//
//   --minutes 10     the tests are ended after so long (10). Up to 3 test files may take the short slot: 3 minutes
//
// It writes main plus the files you name into a throwaway folder, once its turn has come, and removes it
// afterwards, also when it is killed. Pictures and films in docs/ and project/ are left out: no test reads
// them, and they are three quarters of the project. At most four such folders exist at once.
import { rmSync, symlinkSync } from 'node:fs';
import { basename, join } from 'node:path';
import { goesWithMe, mine } from './ship/goes.mjs';
import { CHECK, quiet, typesOnly, withRoom } from './ship/quiet.mjs';
import { Refused, buildTree, named, root, tip, writeOut } from './ship/repo.mjs';
import { TESTS, TEST_LINE, inLine } from './ship/slots.mjs';
import { watched } from './ship/watched.mjs';

const args = process.argv.slice(2), at = args.indexOf('--minutes'), given = at < 0 || (args.includes('--') && args.indexOf('--') < at) ? null : Number(args.splice(at, 2)[1]), split = args.indexOf('--');
const files = split < 0 ? args : args.slice(0, split);
const alone = split < 0 ? !args.some((path) => path.endsWith('.test.ts')) : split === args.length - 1;
const folder = join(root, alone ? '.vite/types' : '.vite/try', String(process.pid));
const PICTURES = ['docs', 'project'].flatMap((top) => ['jpg', 'jpeg', 'png', 'webp', 'mp4', 'webm', 'gif'].map((kind) => `:(glob)${top}/**/*.${kind}`));

process.on('exit', () => clear());
const clear = () => { for (const path of [folder, `${folder}.index`]) rmSync(path, { recursive: true, force: true }); };
const step = async (minutes, what, script, ...rest) => {
  const started = Date.now();
  const code = await watched(join(root, 'node_modules', script), rest, { cwd: folder, minutes, why: 'Name fewer tests, or give it more --minutes.' });
  console.log(`${what}: ${code === 0 ? 'passed' : 'FAILED'} in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  return code === 0;
};

try {
  const commit = tip(), paths = named(files, commit);
  const tests = split < 0 ? paths.filter((path) => path.endsWith('.test.ts')) : args.slice(split + 1);
  const what = `try ${(tests.length ? tests : paths).map((path) => basename(path, '.test.ts')).join(', ')}`.slice(0, 80);
  // The same line as tools/test.mjs.
  const short = tests.length > 0 && tests.length <= 3 && tests.every((test) => test.endsWith('.test.ts')) && (given ?? 0) <= 3;
  const work = async (quick) => {
    if (!alone) while (mine(join(root, '.vite/try')).length >= 4) await new Promise((next) => setTimeout(next, 1000));
    goesWithMe(folder, `${folder}.index`);
    writeOut(buildTree(commit, paths).tree, folder, PICTURES);
    symlinkSync(join(root, 'node_modules'), join(folder, 'node_modules'));
    const passed = await step(5, 'Types', 'typescript/bin/tsc', '--noEmit') && (!tests.length || await step(quick ? 3 : given ?? 10, 'Tests', 'vitest/vitest.mjs', 'run', '--maxWorkers', '2', ...tests));
    process.exitCode = passed ? 0 : 1;
  };
  await (alone ? typesOnly(work, console.log, what.replace(/^try/, 'types with')) : withRoom(() => inLine(TEST_LINE, TESTS, what, (quick) => quiet(() => work(quick), console.log, what), { short }), what, CHECK));
} catch (error) {
  if (!(error instanceof Refused)) throw error;
  console.error(error.message);
  process.exitCode = 1;
} finally { clear(); }
