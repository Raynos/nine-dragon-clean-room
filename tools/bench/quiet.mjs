// Everything that waits for a quiet Mac, in one command and under five minutes (rows B8c, B8d, B9b, B9c and L1).
//
//   node tools/bench/quiet.mjs                  the lot
//   node tools/bench/quiet.mjs --only draws     draws | page | fight | look, or several with commas
//
// It takes the last commit, not the files being worked on, builds the pages it needs into a folder of its own, and only then
// waits for the timing lock. So nothing is built while it measures. The folder goes away at the end.
// Each page is opened once and timed at full speed and at half speed.
import { spawn, spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { createServer } from 'node:http';
import { cpus, loadavg, tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { wait, withPage } from './chrome.mjs';
import { head, lines, measure } from './new-parts.mjs';

const ROOT = resolve(import.meta.dirname, '../..'), PAGES = ['draws', 'walk', 'kit', 'yard', 'look'], SPEEDS = [1, 2];
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const only = arg('only', 'draws,page,fight,look').split(',');
const run = (command, args, cwd = ROOT) => new Promise((done) => spawn(command, args, { cwd, stdio: 'inherit' }).on('close', (code) => done(code ?? 1)));
const load = () => `load ${loadavg()[0].toFixed(1)} on ${cpus().length} cores`;

async function build(folder) {
  const { build: vite } = await import('vite');
  const input = Object.fromEntries(PAGES.map((p) => [p, join(folder, 'pages', p, 'index.html')]));
  await vite({ configFile: false, root: join(folder, 'pages'), base: './', publicDir: false, logLevel: 'error', cacheDir: join(folder, 'cache'), build: { target: 'es2022', outDir: join(folder, 'site'), chunkSizeWarningLimit: 4000, rolldownOptions: { input } } });
}

const DRAWS = [
  ['plain blocks, apart', 'way=own'], ['plain blocks, shared', 'way=shared'],
  ['plan shapes 16 m, apart', 'on=five&cut=16&way=own'], ['plan shapes 16 m, shared', 'on=five&cut=16&way=shared'], ['plan shapes 64 m, shared', 'on=five&cut=64&way=shared'],
  ['16 m, apart, WebGL2', 'on=five&cut=16&way=own&gl=1'], ['16 m, shared, WebGL2', 'on=five&cut=16&way=shared&gl=1'],
];
const WALKS = [
  ['houses', 'walk/?on=houses'], ['blocks, only the far cells that show', 'walk/?on=blocks&at=mid'], ['blocks, every far cell', 'walk/?on=blocks&at=mid&far=all'],
  ['the climbing room, with sound and words', 'kit/?room=climb&bot=well'],
];

async function all(at) {
  const began = Date.now(), before = loadavg()[0];
  const part = async (name, work) => { if (!only.includes(name)) return; const t = Date.now(); try { await work(); } catch (e) { console.log(`  NOT MEASURED: ${e.message}`); process.exitCode = 1; } console.log(`  (${name}: ${Math.round((Date.now() - t) / 1000)} s, ${load()})`); };
  console.log(`Started ${new Date().toTimeString().slice(0, 5)}, ${load()}`);
  await part('draws', async () => {
    console.log(`\nWays of drawing (B9b, B9c), ms of processor a frame\n  ${'what'.padEnd(28)}${['draws', 'full', '1 in 20', 'half', '1 in 20'].map((t) => t.padStart(9)).join('')}`);
    for (const [name, query] of DRAWS) await withPage(`${at}/draws/?${query}`, 'window.__draws?.read().frames > 60', async (page) => {
      const got = [];
      for (const rate of SPEEDS) { await page.slow(rate); await wait(1000); await page.ask('window.__draws.reset()'); await wait(3500); got.push(await page.ask('window.__draws.read()')); }
      if ((got[0].backend === 'WebGL2') !== query.includes('gl=1')) throw new Error(`${name} ran on ${got[0].backend}`);
      console.log(`  ${name.padEnd(28)}${String(got[0].draws).padStart(9)}${got.flatMap((r) => [r.middle, r.busy]).map((x) => x.toFixed(2).padStart(9)).join('')}`);
    });
  });
  const show = (r) => console.log(`${r.rate === 1 ? 'full speed' : 'half speed'}${r.foes ? `, ${r.foes} foes` : ''}${r.picture && `: ${r.picture}`}\n${lines(r.times)}`);
  for (const [name, path] of WALKS) await part('page', async () => { console.log(`\nThe page: ${name}\n${head()}`); (await measure('page', `${at}/${path}`, { rates: SPEEDS, secs: 5 })).forEach(show); });
  await part('fight', async () => { console.log(`\nA fight, one tick\n${head()}`); (await measure('fight', `${at}/yard/?play=dummy&bot=1`, { rates: SPEEDS, secs: 4, foes: [12] })).forEach(show); });
  await part('look', async () => {
    console.log('\nThe look street (L1)');
    // (a chip time longer than the time from one picture to the next cannot be the cost of a picture)
    const gap = await withPage(`${at}/look/?still&ratio=1&size=1920x1200&place=gorge`, "document.body.dataset.ready === 'yes'", (page) => page.ask('new Promise((done) => { const all = []; let last = 0; const next = (now) => { if (last) all.push(now - last); last = now; if (all.length < 120) requestAnimationFrame(next); else done(all.sort((a, b) => a - b)[60]); }; requestAnimationFrame(next); })'));
    console.log(`from one picture to the next: ${gap.toFixed(1)} ms. If the chip's time below is longer than that, DO NOT TRUST it`);
    if (await run(process.execPath, [join(ROOT, 'tools/bench/look-cost.mjs'), '--at', `${at}/look/`, '--whole', '--frames', '50', '--spots', 'gorge'])) throw new Error('look-cost.mjs failed');
  });
  const top = Math.max(before, loadavg()[0]);
  console.log(`\n${Math.round((Date.now() - began) / 1000)} s in all. ${top > 4 ? `TAKEN WHILE OTHERS WORKED (load ${before.toFixed(0)} at the start, ${loadavg()[0].toFixed(0)} at the end).` : 'Quiet machine.'}`);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
const serve = (site) => new Promise((ok) => {
  const server = createServer((q, a) => {
    let file = join(site, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file.startsWith(site) || !existsSync(file)) { if (!q.url.includes('favicon')) console.log(`  NOT FOUND on the built pages: ${q.url}`); a.writeHead(404).end(); return; }
    a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); createReadStream(file).pipe(a);
  }).listen(0, '127.0.0.1', () => ok(server));
});

if (arg('build')) await build(arg('build'));
else if (arg('measure')) await all(arg('measure'));
else {
  const me = import.meta.filename, folder = mkdtempSync(join(tmpdir(), 'nd-quiet-')), lock = [join(ROOT, 'tools/timing.mjs')];
  let server;
  // (stopped half way: the folder goes all the same)
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { rmSync(folder, { recursive: true, force: true }); process.exit(1); });
  try {
    const commit = spawnSync('git', ['log', '-1', '--format=%h'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim(), tar = join(folder, 'it.tar');
    // (the spoken lines are big, and no page here needs them)
    if (await run('git', ['archive', '-o', tar, commit, 'src', 'pages', 'package.json', 'tsconfig.json']) || await run('tar', ['-xf', tar, '-C', folder])) throw new Error('the last commit could not be unpacked');
    rmSync(tar); mkdirSync(join(folder, 'site')); symlinkSync(join(ROOT, 'node_modules'), join(folder, 'node_modules'));
    if (await run(process.execPath, [...lock, '--busy', '--label', 'building pages to time (B9b)', '--', process.execPath, me, '--build', folder])) throw new Error('the pages did not build');
    server = await serve(join(folder, 'site'));
    console.log(`Pages of ${commit} are built. Waiting for the timing lock.`);
    process.exitCode = await run(process.execPath, [...lock, '--label', 'everything that needs a quiet Mac, under 5 min (B8c, B9b, L1)', '--', process.execPath, me, '--measure', `http://127.0.0.1:${server.address().port}`, '--only', only.join(',')]);
  } finally { server?.close(); server?.closeAllConnections(); rmSync(folder, { recursive: true, force: true }); }
}
