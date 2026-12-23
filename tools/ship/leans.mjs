// After a push: which tests lean on what was pushed. Twice in one night a change to a shared file turned tests red that its builder did not know of, and it took an hour until the
// server said so. It only names them, with the line that runs them, and holds nothing back.
import { spawnSync } from 'node:child_process';

/** at most so many are named */ const MOST = 5;
/** tests that read all the files for a word: whoever writes that word anew has to put it on their list */
const READS = [[/hands: 'none'/, 'tests/zone/way-out.test.ts'], [/new THREE\.(?:Point|Spot|Directional|Hemisphere|Ambient|RectArea)Light\(/, 'tests/look/same-lamps.test.ts']];
const git = (folder, ...args) => spawnSync('git', args, { cwd: folder, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout ?? '';

/** The tests for what `commit` changed and that are not part of it: first those of a file that few others test, for half of all tests touch the largest files, and then those that use most of it */
export function leansOn(commit, folder) {
  const score = new Map(), add = (test, n) => { score.set(test, (score.get(test) ?? 0) + n); }, files = git(folder, 'show', '--first-parent', '--format=', '--name-only', commit).split('\n').filter((f) => /^(?:src|pages)\/.*\.ts$/.test(f));
  if (!files.length) return []; const own = new Set(git(folder, 'show', '--first-parent', '--format=', '--name-only', commit).split('\n'));
  for (const [word, test] of READS) if (git(folder, 'show', '--first-parent', '--format=', '--unified=0', commit, '--', ...files).split('\n').some((l) => l.startsWith('+') && word.test(l)) && !own.has(test)) add(test, 1e6);
  for (const file of files) {
    const tests = git(folder, 'grep', '-l', '-F', `../${file.replace(/\.ts$/, '')}'`, commit, '--', 'tests').split('\n').filter((l) => l.endsWith('.test.ts')).map((l) => l.slice(l.indexOf(':') + 1));
    const names = [...git(folder, 'show', `${commit}:${file}`).matchAll(/^export (?:async )?(?:const|function|class|let) (\w+)/gm)].map((m) => m[1]); if (!names.length || !tests.length) continue;
    const uses = new Map(git(folder, 'grep', '-c', '-w', '-E', names.join('|'), commit, '--', ...tests).split('\n').filter(Boolean).map((l) => [l.slice(l.indexOf(':') + 1, l.lastIndexOf(':')), Number(l.slice(l.lastIndexOf(':') + 1))]));
    for (const test of tests) if (!own.has(test)) add(test, (1 + Math.log1p(uses.get(test) ?? 0) / 10) / tests.length);
  }
  return [...score].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, MOST).map(([test]) => test);
}

export function sayLeans(commit, folder, say) {
  try { const tests = leansOn(commit, folder); if (tests.length) say(`These tests lean on it most. If you have not run them since your change:\n  python3 tools/ship/room.py run --gb 1.5 --kind types --what "tests after ${commit.slice(0, 8)}, 2 min" -- npx vitest run ${tests.join(' ')}`); } catch { /* it is only a hint */ }
}
