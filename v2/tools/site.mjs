// The public site: a start page, the game under play/ and the graphics proof under look/.
//   node v2/tools/site.mjs <out dir>      (.github/workflows/pages.yml runs it on every push to main)
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
if (!process.argv[2]) throw new Error('usage: node v2/tools/site.mjs <out dir>');
const out = resolve(process.argv[2]);
const vite = join(root, 'node_modules/vite/bin/vite.js');
const run = (args) => new Promise((ok, no) => {
  spawn(process.execPath, args, { cwd: root, stdio: 'inherit' })
    .on('exit', (code) => (code === 0 ? ok() : no(new Error(`${args.join(' ')}: exit ${code}`))));
});
const build = (config, dir) => run([vite, 'build', '--config', config, '--outDir', join(out, dir), '--emptyOutDir', '--base', './', '--logLevel', 'warn']);

mkdirSync(out, { recursive: true });
await Promise.all([build('v2/vite.config.ts', 'play'), build('v2/look/vite.config.ts', 'look')]);
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const page = readFileSync(join(root, 'v2/site/index.html'), 'utf8');
if (!page.includes('%BUILD%')) throw new Error('v2/site/index.html has no %BUILD% to fill in');
const stamp = `Build ${git('rev-parse', '--short', 'HEAD')}, ${git('log', '-1', '--format=%cd', '--date=format:%d %B %Y, %H:%M')}`;
writeFileSync(join(out, 'index.html'), page.replace('%BUILD%', stamp));
copyFileSync(join(root, 'v2/site/square.jpg'), join(out, 'square.jpg'));
