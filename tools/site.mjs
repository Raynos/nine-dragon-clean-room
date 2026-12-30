// The public site: the game, and nothing else.
//   index.html    the only playable page
//   next/         hashed assets, game data and films
//
//   node tools/site.mjs <out dir>          .github/workflows/pages.yml runs it on every push to main
//   node tools/site.mjs <out dir> --playable    local release with the city, without the review films
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { publishGame } from './front-door.ts';

const root = resolve(import.meta.dirname, '..');
if (!process.argv[2]) throw new Error('usage: node tools/site.mjs <out dir>');
const out = resolve(process.argv[2]);
// The folder is emptied first, so it must be new, empty, or an earlier site.
const earlier = existsSync(join(out, 'next/one/index.html'));
const current = existsSync(join(out, 'next/assets')) && existsSync(join(out, 'index.html')) &&
  readFileSync(join(out, 'index.html'), 'utf8').includes('<title>Nine Dragon: One Hand</title>');
if (existsSync(out) && readdirSync(out).length && !earlier && !current) {
  throw new Error(`${out} holds something that is not a built site`);
}

const run = (command, args, cwd = root) => {
  const done = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (done.status !== 0) throw new Error(`${command} ${args.join(' ')}: exit ${done.status}`);
};

rmSync(out, { recursive: true, force: true });
run(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--config', 'vite.pages.config.ts',
  '--outDir', join(out, 'next'), '--logLevel', 'warn']);

publishGame(out);
if (process.argv.includes('--playable')) {
  run(process.execPath, [join(root, 'tools/films.mjs'), join(out, 'next/films'), '--playable']);
}
