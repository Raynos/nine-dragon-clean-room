// Test pages of one commit, built into a folder of their own and served from there: so nothing is built while something is
// timed, and nobody's half-finished file is in the numbers. Used by quiet.mjs and two.mjs.
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../..');
const git = (...args) => { const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' }); if (r.status) throw new Error(r.stderr.trim()); return r.stdout.trim(); };

export const named = (commit) => git('log', '-1', '--format=%h', commit, '--');

/** the commit's code and story texts, nothing from public/: that is big, and no page here needs it */
export function unpack(commit, folder) {
  const tar = join(folder, 'it.tar'); mkdirSync(folder, { recursive: true });
  git('archive', '-o', tar, commit, ...git('ls-tree', '--name-only', commit, 'src', 'pages', 'story', 'package.json', 'tsconfig.json').split('\n'));
  if (spawnSync('tar', ['-xf', tar, '-C', folder]).status) throw new Error(`${commit} could not be unpacked`);
  rmSync(tar); mkdirSync(join(folder, 'site')); symlinkSync(join(ROOT, 'node_modules'), join(folder, 'node_modules'));
}

/** builds pages/<name>/ for each name into <folder>/site */
export async function build(folder, pages) {
  const { build: vite } = await import('vite');
  const input = Object.fromEntries(pages.map((p) => [p, join(folder, 'pages', p, 'index.html')]));
  await vite({ configFile: false, root: join(folder, 'pages'), base: './', publicDir: false, logLevel: 'error', cacheDir: join(folder, 'cache'), build: { target: 'es2022', outDir: join(folder, 'site'), chunkSizeWarningLimit: 4000, rolldownOptions: { input } } });
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
export const serve = (site) => new Promise((ok) => {
  const server = createServer((q, a) => {
    let file = join(site, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file.startsWith(site) || !existsSync(file)) { if (!q.url.includes('favicon')) console.log(`  NOT FOUND on the built pages: ${q.url}`); a.writeHead(404).end(); return; }
    a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); createReadStream(file).pipe(a);
  }).listen(0, '127.0.0.1', () => ok(server));
});
