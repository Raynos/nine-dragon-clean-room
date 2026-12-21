// The public site: a start page, the game under play/ and the graphics proof under look/.
//   node tools/site.mjs <out dir>      (.github/workflows/pages.yml runs it on every push to main)
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fieldGuide } from './field-guide.mjs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
if (!process.argv[2]) throw new Error('usage: node tools/site.mjs <out dir>');
const out = resolve(process.argv[2]);
const vite = join(root, 'node_modules/vite/bin/vite.js');
const run = (args) => new Promise((ok, no) => {
  spawn(process.execPath, args, { cwd: root, stdio: 'inherit' })
    .on('exit', (code) => (code === 0 ? ok() : no(new Error(`${args.join(' ')}: exit ${code}`))));
});
const build = (config, dir) => run([vite, 'build', '--config', config, '--outDir', join(out, dir), '--emptyOutDir', '--base', './', '--logLevel', 'warn']);

mkdirSync(out, { recursive: true });
await Promise.all([build('vite.config.ts', 'play'), build('tools/look/vite.config.ts', 'look')]);
// A source archive can still build the guide without the repository history.
const revision = spawnSync('git', ['log', '-1', '--format=Build %h, %cd', '--date=format:%d %B %Y, %H:%M'],
  { cwd: root, encoding: 'utf8' });
fieldGuide(out, revision.stdout?.trim() || 'Local build');
