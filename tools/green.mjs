// The green loop: is main good? Checks the newest commit on the server, away from this folder's
// half-done work: types, tests, and a build of the new pages.
//
//   node tools/green.mjs            once. Exit 0 when green
//   node tools/green.mjs --watch    again for every new commit, until stopped
//   node tools/green.mjs --here     test this folder as it is. GitHub does this on its own copy (tests.yml)
//   node tools/green.mjs --here --part 2/4    the types, and the second of four parts of the tests
//
// The last answer is kept in .vite/green/last.json.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CHECK, quiet, withRoom } from './ship/quiet.mjs';
import { fetch, git, root, sleep, writeOut } from './ship/repo.mjs';
import { TESTS, TEST_LINE, inLine } from './ship/slots.mjs';
import { skipsOf } from './skips.mjs';

const has = (flag) => process.argv.includes(flag);
const LAST = join(root, '.vite/green/last.json');
/** `--part 2/4`: the second of four parts of the tests, each on a machine of its own */
const PART = has('--part') ? process.argv[process.argv.indexOf('--part') + 1] : '';

/** On GitHub: what was left out has to be on the list in skips.mjs */
const SAYS = '.vite/tests.json', LISTS = process.env.CI && has('--here');
function left(folder) {
  const file = join(folder, SAYS); if (!LISTS) return []; if (!existsSync(file)) { console.log('Nobody knows what was left out: the tests have written no list.'); return ['Skips']; }
  const { bad, fine } = skipsOf(JSON.parse(readFileSync(file, 'utf8')), folder); console.log(`Left out: ${fine} that may be (tools/skips.mjs)${bad.length ? '' : ', and no other'}.`);
  for (const { file: test, names } of bad) console.log(`::error file=${test},title=Left out::${test}: ${names.length} left out, such as "${names[0]}". What it asks for is not on this machine: fetch it in .github/workflows/tests.yml, or say in tools/skips.mjs why not`);
  return bad.length ? ['Skips'] : [];
}

function checkFolder(folder) {
  const step = (what, script, ...args) => {
    const started = Date.now();
    const done = spawnSync(process.execPath, [join(root, 'node_modules', script), ...args], { cwd: folder, stdio: 'inherit' });
    console.log(`${what}: ${done.status === 0 ? 'passed' : 'FAILED'} in ${((Date.now() - started) / 1000).toFixed(0)} s`);
    return done.status === 0 ? [] : [what];
  };
  return [
    ...step('Types', 'typescript/bin/tsc', '--noEmit'),
    ...step('Tests', 'vitest/vitest.mjs', 'run', '--maxWorkers', has('--here') ? '4' : '2', ...(PART ? ['--shard', PART] : []),
      ...(LISTS ? ['--reporter=default', '--reporter=github-actions', '--reporter=json', `--outputFile.json=${SAYS}`] : [])),
    ...left(folder),
    ...(existsSync(join(folder, 'vite.pages.config.ts')) && !has('--here')
      ? step('Pages', 'vite/bin/vite.js', 'build', '--config', 'vite.pages.config.ts', '--logLevel', 'warn') : []),
  ];
}

async function newest() {
  const commit = fetch();
  const last = existsSync(LAST) ? JSON.parse(readFileSync(LAST, 'utf8')) : {};
  if (has('--watch') && last.commit === commit) return;
  const folder = join(root, '.vite/green/tree');
  const failed = await withRoom(() => inLine(TEST_LINE, TESTS, 'the green loop', () => quiet(() => {
    writeOut(commit, folder);
    if (!existsSync(join(folder, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(folder, 'node_modules'));
    return checkFolder(folder);
  }, console.log, 'the green loop')), 'the green loop', CHECK);
  const green = failed.length ? last.green : commit;
  mkdirSync(dirname(LAST), { recursive: true });
  writeFileSync(LAST, JSON.stringify({ commit, green, failed, at: new Date().toISOString() }, null, 1));
  if (!failed.length) { console.log(`GREEN ${commit.slice(0, 8)}`); return; }
  process.exitCode = has('--watch') ? 0 : 1;
  console.log(`RED ${commit.slice(0, 8)}: ${failed.join(', ')}. The lane that broke it fixes it first.`);
  if (green) console.log(`Commits since the last green one:\n${git(['log', '--oneline', `${green}..${commit}`])}`);
}

if (import.meta.main) {
  if (has('--here')) process.exitCode = checkFolder(root).length ? 1 : 0;
  else {
    do {
      await newest();
      if (has('--watch')) sleep(60_000);
    } while (has('--watch'));
  }
}
