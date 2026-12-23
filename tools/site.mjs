// The public site: the game, and nothing else.
//   index.html    the game. It is the page next/one, at the address people know
//   next/         its files, built from this folder (vite.pages.config.ts)
//
//   node tools/site.mjs <out dir>          .github/workflows/pages.yml runs it on every push to main
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { atTheRoot } from './front-door.ts';

const root = resolve(import.meta.dirname, '..');
if (!process.argv[2]) throw new Error('usage: node tools/site.mjs <out dir>');
const out = resolve(process.argv[2]);
// The folder is emptied first, so it must be new, empty, or an earlier site.
if (existsSync(out) && readdirSync(out).length && !existsSync(join(out, 'next/one/index.html'))) {
  throw new Error(`${out} holds something that is not a built site`);
}

const run = (command, args, cwd = root) => {
  const done = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (done.status !== 0) throw new Error(`${command} ${args.join(' ')}: exit ${done.status}`);
};

rmSync(out, { recursive: true, force: true });
run(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--config', 'vite.pages.config.ts',
  '--outDir', join(out, 'next'), '--logLevel', 'warn']);

// The front door is the game. Every file it names has to be there, or nothing is published.
const door = atTheRoot(readFileSync(join(out, 'next/one/index.html'), 'utf8'));
for (const file of door.files) if (!existsSync(join(out, file))) throw new Error(`The front page asks for ${file}, and it is not there`);
writeFileSync(join(out, 'index.html'), door.html);
