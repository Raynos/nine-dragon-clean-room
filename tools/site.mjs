// The public site, in two halves:
//   next/              the new game and its test pages, built from this folder (vite.pages.config.ts)
//   everything else    the old game: the guide, play/ and look/, built from the tag `dead-drop` and never changed
//
//   node tools/site.mjs <out dir>          .github/workflows/pages.yml runs it on every push to main
//
// The old half never changes, so it is built once and kept in .vite/frozen/<commit>. On the publishing
// machine it must match the fingerprints in dead-drop.ts, or nothing is published. A Mac rounds some of the
// baked heads differently, so there a difference in play/ is expected and only said out loud.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { changedParts } from './dead-drop.ts';
import { goesWithMe } from './ship/goes.mjs';

const TAG = 'dead-drop';
const root = resolve(import.meta.dirname, '..');
if (!process.argv[2]) throw new Error('usage: node tools/site.mjs <out dir>');
const out = resolve(process.argv[2]);
// The folder is emptied first, so it must be new, empty, or an earlier site.
if (existsSync(out) && readdirSync(out).length && !existsSync(join(out, 'play/index.html'))) {
  throw new Error(`${out} holds something that is not a built site`);
}

const read = (command, args) => execFileSync(command, args, { cwd: root, encoding: 'utf8' }).trim();
const run = (command, args, cwd = root) => {
  const done = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (done.status !== 0) throw new Error(`${command} ${args.join(' ')}: exit ${done.status}`);
};

function tagCommit() {
  const known = spawnSync('git', ['rev-parse', '--verify', '--quiet', `${TAG}^{commit}`], { cwd: root, encoding: 'utf8' });
  if (known.status === 0) return known.stdout.trim();
  // A copy with only the newest commit, as on the publishing machine, does not have the tag yet.
  run('git', ['fetch', '--depth', '1', 'origin', `refs/tags/${TAG}:refs/tags/${TAG}`]);
  return read('git', ['rev-parse', `${TAG}^{commit}`]);
}

/** The old site as the tag builds it, by the tag's own tools and its own packages. */
function frozenSite() {
  const kept = join(root, '.vite/frozen', tagCommit());
  if (existsSync(kept)) return kept;
  const work = mkdtempSync(join(tmpdir(), 'dead-drop-')), landing = `${kept}.${process.pid}`;
  // It is about 800 MB, and a run that is interrupted here never comes to its `finally`.
  goesWithMe(work, landing);
  try {
    const source = join(work, 'source'), built = join(work, 'site');
    run('git', ['-c', 'advice.detachedHead=false', 'clone', '--quiet', '--depth', '1', '--branch', TAG, pathToFileURL(root).href, source]);
    run('pnpm', ['install', '--frozen-lockfile', '--prefer-offline'], source);
    run(process.execPath, ['tools/site.mjs', built], source);
    mkdirSync(dirname(kept), { recursive: true });
    // Copy beside the final place first, so that a build cut short never looks finished.
    cpSync(built, landing, { recursive: true });
    if (existsSync(kept)) rmSync(landing, { recursive: true });
    else renameSync(landing, kept);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  return kept;
}

const old = frozenSite();
rmSync(out, { recursive: true, force: true });
cpSync(old, out, { recursive: true });
run(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--config', 'vite.pages.config.ts',
  '--outDir', join(out, 'next'), '--logLevel', 'warn']);

// Last, on the very folder that is uploaded.
const changed = changedParts(out);
if (changed.length) {
  const says = `The old game is not the one that was public. Changed: ${changed.join(', ')}`;
  if (process.platform === 'linux') throw new Error(says);
  console.warn(`${says}. Expected for play/ on ${process.platform}; the publishing machine decides.`);
} else console.log('The old game is byte for byte the one that was public.');
