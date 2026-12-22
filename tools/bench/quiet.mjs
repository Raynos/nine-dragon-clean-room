// Everything that waits for a quiet Mac, in one command and under five minutes (rows B8c, B8d, B9b, B9c and L1).
//
//   node tools/bench/quiet.mjs                  the lot
//   node tools/bench/quiet.mjs --only draws     look | page | draws | fight, or several with commas, always in this order
//   --without haze,rain,mirror                  what to leave out of the deep street, one after the other (all of them, once)
//   node tools/bench/quiet.mjs --window         holds the other helpers' browsers and tests meanwhile (tools/quiet-window.mjs).
//                                               Never the other way round: both take the timing lock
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
import { shaky } from './look-cost.mjs';
import { head, lines, measure } from './new-parts.mjs';

const ROOT = resolve(import.meta.dirname, '../..'), PAGES = ['draws', 'walk', 'kit', 'yard', 'look'], SPEEDS = [1, 2];
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const only = arg('only', 'draws,page,fight,look').split(',');
// Each command is a group of its own, so that stopping this one stops it with all it started.
let group = null, folder = null;
// (first politely, so that a browser is closed; then by force, because a job asleep before the lock hears nothing)
const end = (pid) => { for (const how of ['SIGTERM', 'SIGKILL']) { try { process.kill(pid, how); } catch { return; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500); } };
const run = (command, args) => new Promise((done) => { group = spawn(command, args, { cwd: ROOT, stdio: 'inherit', detached: true }).on('error', () => done(127)).on('close', (code) => { group = null; done(code ?? 1); }); });
if (!arg('measure')) for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (group) end(-group.pid); if (folder) rmSync(folder, { recursive: true, force: true }); process.exit(130); });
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

/** What can be left out of the deep street (not rain: without it the weather is dry, and haze and light change too). `pixels` is the same street with half the pixels: is it the pixels that take the time, or what is drawn? */
const PARTS = ['haze', 'people', 'shadows', 'pixels', 'mirror', 'lamps', 'shade', 'grade', 'glow', 'steam'];
/** The deep street at the laptop's size (L1), then every part alone. Each number is printed as soon as it is there, because the window may end.
 *  For the parts Chrome's limit of 60 a second is lifted: how long a picture takes is then the time for three seconds of them, divided by how many came. That is
 *  the slower of the processor and the chip. (Waiting for `onSubmittedWorkDone` after each picture gave less time than the processor alone needs: it does not
 *  wait for the chip.) A part costs what the picture gets faster without it. */
async function street(at) {
  const open = (more, work, size = '1920x1200', free = false) => withPage(`${at}/look/?still&ratio=1&size=${size}&place=gorge${more}`, "document.body.dataset.ready === 'yes'", work, { free });
  const say = (text) => console.log(`  ${text}   [${loadavg()[0].toFixed(0)}]`);
  console.log('\nThe deep street, 1920 x 1200 (L1, L6). In [ ]: the load of the Mac at that moment');
  await open('', async ({ ask, slow }) => {
    for (const rate of SPEEDS) {
      await slow(rate); await wait(500);
      const g = await ask('new Promise((done) => { const all = []; let last = 0; const next = (now) => { if (last) all.push(now - last); last = now; if (all.length < 150) requestAnimationFrame(next); else { const s = [...all].sort((a, b) => a - b); done([1000 * all.length / all.reduce((a, b) => a + b, 0), s[75], s[142], s[149]]); } }; requestAnimationFrame(next); })');
      say(`${rate === 1 ? 'full' : 'half'} speed: ${g[0].toFixed(1)} pictures a second (the screen allows 60). Between two: middle ${g[1].toFixed(1)} ms, 1 in 20 ${g[2].toFixed(1)}, worst ${g[3].toFixed(1)}`);
    }
    for (const rate of SPEEDS) { await slow(rate); const f = await ask('window.__stand.frame(90)'); say(`processor, ${rate === 1 ? 'full' : 'half'} speed: middle ${f.processor.toFixed(1)} ms, 1 in 20 ${f.worst.toFixed(1)}. ${Math.round(f.draws)} draws, ${(f.triangles / 1e6).toFixed(2)} million triangles, all passes`); }
  });
  const one = async (without) => {
    let got = null;
    try {
      await open(without && without !== 'pixels' ? `&without=${without}` : '', async ({ ask }) => {
        await wait(500);
        got = await ask('new Promise((done) => { const all = []; const from = performance.now(); let last = from; const next = () => { const t = performance.now(); all.push(t - last); last = t; if (t - from > 3000) { const s = all.sort((a, b) => a - b), at = (q) => s[Math.floor((s.length - 1) * q)]; done({ ms: (t - from) / s.length, low: at(.05), high: at(.95) }); } else requestAnimationFrame(next); }; requestAnimationFrame(next); })');
      }, without === 'pixels' ? '1358x848' : undefined, true);
    } catch (e) { if (!got) got = { wrong: e.message }; }
    if (!got || got.wrong) { say(`NOT MEASURED ${without || 'whole'}: ${got?.wrong ?? 'no answer'}`); return null; }
    say(`a picture without the limit, ${(without ? (without === 'pixels' ? 'half the pixels' : `without ${without}`) : 'whole').padEnd(16)} ${got.ms.toFixed(2)} ms (${got.low.toFixed(2)} to ${got.high.toFixed(2)})`);
    return got.ms;
  };
  // (a whole picture before and after every two others, so that a slow drift of the Mac falls on all of them)
  const whole = [], costs = new Map(), order = arg('without', ['haze', 'haze', 'haze', ...PARTS].join(',')).split(',');
  let before = await one(''); if (before) whole.push(before);
  for (let i = 0; i < order.length; i += 2) {
    const names = order.slice(i, i + 2), without = []; for (const n of names) without.push([n, await one(n)]);
    const after = await one(''); if (after) whole.push(after);
    if (before && after) for (const [n, ms] of without) if (ms) costs.set(n, [...(costs.get(n) ?? []), (before + after) / 2 - ms]);
    before = after ?? before;
    const mid = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)], apart = (list) => `${Math.min(...list).toFixed(2)} to ${Math.max(...list).toFixed(2)}`;
    if (i + 2 >= order.length || i % 4 === 2) {
      console.log(`  -- so far. Whole: ${mid(whole).toFixed(2)} ms (${apart(whole)}, moved by ${(shaky(whole) * 100).toFixed(0)}%${shaky(whole) > .15 ? ', NOT quiet' : ''}). Largest first, ms on this Mac:`);
      console.log(`     ${[...costs].map(([n, l]) => [n, mid(l), l]).sort((a, b) => b[1] - a[1]).map(([n, ms, l]) => `${n} ${ms.toFixed(2)}${l.length > 1 ? ` (${apart(l)})` : ''}`).join(', ')}`);
    }
  }
}

async function all(at) {
  const began = Date.now(), before = loadavg()[0];
  const part = async (name, work) => { if (!only.includes(name)) return; const t = Date.now(); try { await work(); } catch (e) { console.log(`  NOT MEASURED: ${e.message}`); process.exitCode = 1; } console.log(`  (${name}: ${Math.round((Date.now() - t) / 1000)} s, ${load()})`); };
  console.log(`Started ${new Date().toTimeString().slice(0, 5)}, ${load()}`);
  await part('look', () => street(at));
  const show = (r) => console.log(`${r.rate === 1 ? 'full speed' : 'half speed'}${r.foes ? `, ${r.foes} foes` : ''}${r.picture && `: ${r.picture}`}\n${lines(r.times)}`);
  for (const [name, path] of WALKS) await part('page', async () => { console.log(`\nThe page: ${name}\n${head()}`); (await measure('page', `${at}/${path}`, { rates: SPEEDS, secs: 5 })).forEach(show); });
  await part('draws', async () => {
    console.log(`\nWays of drawing (B9b, B9c), ms of processor a frame\n  ${'what'.padEnd(28)}${['draws', 'full', '1 in 20', 'half', '1 in 20'].map((t) => t.padStart(9)).join('')}`);
    for (const [name, query] of DRAWS) await withPage(`${at}/draws/?${query}`, 'window.__draws?.read().frames > 60', async (page) => {
      const got = [];
      for (const rate of SPEEDS) { await page.slow(rate); await wait(1000); await page.ask('window.__draws.reset()'); await wait(3500); got.push(await page.ask('window.__draws.read()')); }
      if ((got[0].backend === 'WebGL2') !== query.includes('gl=1')) throw new Error(`${name} ran on ${got[0].backend}`);
      console.log(`  ${name.padEnd(28)}${String(got[0].draws).padStart(9)}${got.flatMap((r) => [r.middle, r.busy]).map((x) => x.toFixed(2).padStart(9)).join('')}`);
    });
  });
  await part('fight', async () => { console.log(`\nA fight, one tick\n${head()}`); (await measure('fight', `${at}/yard/?play=dummy&bot=1`, { rates: SPEEDS, secs: 4, foes: [12] })).forEach(show); });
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
  const me = import.meta.filename, lock = [join(ROOT, 'tools/timing.mjs')];
  folder = mkdtempSync(join(tmpdir(), 'nd-quiet-'));
  let server;
  try {
    const commit = spawnSync('git', ['log', '-1', '--format=%h'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim(), tar = join(folder, 'it.tar');
    // (the spoken lines are big, and no page here needs them)
    if (await run('git', ['archive', '-o', tar, commit, 'src', 'pages', 'package.json', 'tsconfig.json']) || await run('tar', ['-xf', tar, '-C', folder])) throw new Error('the last commit could not be unpacked');
    rmSync(tar); mkdirSync(join(folder, 'site')); symlinkSync(join(ROOT, 'node_modules'), join(folder, 'node_modules'));
    if (await run(process.execPath, [...lock, '--busy', '--label', 'building pages to time (B9b)', '--', process.execPath, me, '--build', folder])) throw new Error('the pages did not build');
    server = await serve(join(folder, 'site'));
    console.log(`Pages of ${commit} are built. Waiting for the timing lock.`);
    process.exitCode = await run(process.execPath, [...(process.argv.includes('--window') ? [join(ROOT, 'tools/quiet-window.mjs'), '--minutes', '5'] : lock), '--label', 'everything that needs a quiet Mac, under 5 min (B8c, B9b, L1)', '--', process.execPath, me, '--measure', `http://127.0.0.1:${server.address().port}`, '--only', only.join(','), ...(arg('without') ? ['--without', arg('without')] : [])]);
  } finally { server?.close(); server?.closeAllConnections(); rmSync(folder, { recursive: true, force: true }); }
}
