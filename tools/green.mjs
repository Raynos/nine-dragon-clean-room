// The green loop: is main good? Checks the newest commit on the server, away from this folder's
// half-done work: types, tests, and a build of the new pages.
//
//   node tools/green.mjs            once. Exit 0 when green
//   node tools/green.mjs --watch    again for every new commit, until stopped
//   node tools/green.mjs --all      the old game's tests too. That game is published from its tag and
//                                   no longer from main, so they do not count for the site
//   node tools/green.mjs --here     test this folder as it is. The publish job does this on its own copy
//
// The last answer is kept in .vite/green/last.json.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { CHECK, quiet, withRoom } from './ship/quiet.mjs';
import { fetch, git, root, sleep, writeOut } from './ship/repo.mjs';
import { TESTS, TEST_LINE, inLine } from './ship/slots.mjs';

const has = (flag) => process.argv.includes(flag);
const LAST = join(root, '.vite/green/last.json');
const OLD = /^src\/(?:city|world|cityscape|places|chapter)\//;

/** The tests that never reach the old city or story, however far their imports are followed. */
export function newTests(folder) {
  const known = new Map();
  const imports = (file) => {
    if (!known.has(file)) {
      const text = readFileSync(join(folder, file), 'utf8');
      known.set(file, [...text.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"?]*)/g)].flatMap(([, to]) => {
        const at = relative(folder, resolve(folder, dirname(file), to));
        return ['', '.ts', '.mjs', '/index.ts'].map((end) => at + end).filter((path) => /\.\w+$/.test(path) && existsSync(join(folder, path))).slice(0, 1);
      }).filter((path) => /\.(ts|mjs)$/.test(path)));
    }
    return known.get(file);
  };
  const reachesOld = (file) => {
    const seen = new Set([file]);
    for (const at of seen) { if (OLD.test(at)) return true; for (const next of imports(at)) seen.add(next); }
    return false;
  };
  return readdirSync(join(folder, 'tests'), { recursive: true }).filter((name) => name.endsWith('.test.ts'))
    .map((name) => `tests/${name}`).filter((file) => !reachesOld(file)).sort();
}

function checkFolder(folder) {
  const step = (what, script, ...args) => {
    const started = Date.now();
    const done = spawnSync(process.execPath, [join(root, 'node_modules', script), ...args], { cwd: folder, stdio: 'inherit' });
    console.log(`${what}: ${done.status === 0 ? 'passed' : 'FAILED'} in ${((Date.now() - started) / 1000).toFixed(0)} s`);
    return done.status === 0 ? [] : [what];
  };
  const tests = has('--all') ? [] : newTests(folder);
  return [
    ...step('Types', 'typescript/bin/tsc', '--noEmit'),
    ...step('Tests', 'vitest/vitest.mjs', 'run', '--maxWorkers', has('--here') ? '4' : '2', ...tests),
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
