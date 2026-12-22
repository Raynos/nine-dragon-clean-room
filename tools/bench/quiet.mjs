// Everything that waits for a quiet Mac, in one command and under five minutes (rows B8c, B8d, B9b, B9c and L1).
//
//   node tools/bench/quiet.mjs                  the lot
//   node tools/bench/quiet.mjs --only draws     look | page | draws | fight, or several with commas, always in this order
//   --without haze,rain,mirror                  what to leave out of the deep street, one after the other (haze, mirror, shadows, people)
//   node tools/bench/quiet.mjs --window         holds the other helpers' browsers and tests meanwhile (tools/quiet-window.mjs).
//                                               It says "OPEN IN 60 s" when it has the lock: warn the others then, not before.
//                                               --give-up 5: minutes to wait for the lock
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
import { head, lines, measure } from './new-parts.mjs';
import { climb, STEPS } from './room.mjs';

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

/** Everything else that is drawing now, by the share of a core its graphics process takes. The window cannot hold what it does not know, so this stands beside each number. */
function drawing() {
  const all = new Map(spawnSync('ps', ['-Awwo', 'pid=,ppid=,pcpu=,command='], { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\n').flatMap((line) => { const m = line.match(/^\s*(\d+)\s+(\d+)\s+([\d.]+)\s+(.*)$/); return m ? [[Number(m[1]), { up: Number(m[2]), cpu: Number(m[3]), what: m[4] }]] : []; }));
  const found = [];
  for (const [pid, one] of all) {
    if (one.cpu < 2 || !/--type=gpu-process|SimMetalHost|WebKit\.GPU/.test(one.what)) continue;
    let mine = false; for (let up = pid; all.has(up) && up > 1; up = all.get(up).up) if (up === process.pid) mine = true;
    const profile = `${all.get(one.up)?.what ?? ''} ${one.what}`.match(/user-data-dir=\S*\/([^/\s]+)/)?.[1];
    if (!mine) found.push(`${/SimMetalHost|WebKit\.GPU/.test(one.what) ? 'iPhone simulator' : (profile ?? 'an ordinary browser').slice(0, 26)} ${(one.cpu / 100).toFixed(2)}`);
  }
  return found.length ? `also drawing: ${found.join(', ')}` : 'nothing else drawing';
}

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

/** The deep street at the laptop's size (L1, L6): how it comes out at 60, and how many more pixels fit, whole and without each part. */
async function street(at) {
  const say = (text) => console.log(`  ${text}   [${loadavg()[0].toFixed(0)}; ${drawing()}]`), done = [];
  console.log('\nThe deep street, 1920 x 1200 (L1, L6). In [ ]: the load of the Mac at that moment, and what else was drawing, in cores');
  const whole = await climb(at, '', say); done.push(whole);
  const from = Math.max(0, STEPS.indexOf(whole.best));
  for (const part of arg('without', 'haze,mirror,shadows,people').split(',')) try { done.push(await climb(at, part, say, { from })); } catch (e) { say(`NOT MEASURED without ${part}: ${e.message.split('\n')[0]}`); }
  // (the whole street once more, to see whether the Mac has changed meanwhile)
  const again = await climb(at, '', say, { from });
  console.log(`  The last step that holds 60, times the pixels of 1920 x 1200 (steps: ${STEPS.join(', ')}). Whole street: ${whole.best}, and ${again.best} at the end${whole.best === again.best ? '' : ': NOT the same, so do not compare the parts'}`);
  for (const r of done.slice(1).sort((a, b) => b.best - a.best)) console.log(`    ${r.name.padEnd(18)} ${r.best}${r.best === STEPS.at(-1) ? ' or more' : ''}`);
  try { const sun = await climb(at, '', say, { place: 'sunny' }); console.log(`  The sunny street (L14g): ${sun.best}`); } catch (e) { say(`NOT MEASURED, the sunny street: ${e.message.split('\n')[0]}`); }
  await withPage(`${at}/look/?still&ratio=1&size=1920x1200&place=gorge`, "document.body.dataset.ready === 'yes'", async ({ ask, slow }) => {
    // (a check of the look helper's own reading: at the last step that holds 60 it should come near 16.7 ms, if it waits for the chip)
    for (const times of new Set([1, whole.best || 1])) {
      const got = await ask(`(async () => { const s = window.__stand, w = 2 * Math.round(960 * Math.sqrt(${times})), h = 2 * Math.round(600 * Math.sqrt(${times})); s.renderer.setSize(w, h, false); await new Promise((r) => setTimeout(r, 500)); return s.alone(40); })()`);
      say(`one picture drawn alone, ${times} times the pixels: ${got.ms.toFixed(1)} ms (${got.low.toFixed(1)} to ${got.high.toFixed(1)})`);
    }
    await ask('void window.__stand.renderer.setSize(1920, 1200, false)');
    for (const rate of SPEEDS) { await slow(rate); const f = await ask('window.__stand.frame(90)'); say(`processor, ${rate === 1 ? 'full' : 'half'} speed: middle ${f.processor.toFixed(1)} ms, 1 in 20 ${f.worst.toFixed(1)}. ${Math.round(f.draws)} draws, ${(f.triangles / 1e6).toFixed(2)} million triangles, all passes`); }
  });
}

async function all(at) {
  const began = Date.now(), before = loadavg()[0];
  const part = async (name, work) => { if (!only.includes(name)) return; const t = Date.now(); try { await work(); } catch (e) { console.log(`  NOT MEASURED: ${e.message}`); process.exitCode = 1; } console.log(`  (${name}: ${Math.round((Date.now() - t) / 1000)} s, ${load()}, ${drawing()})`); };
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
    process.exitCode = await run(process.execPath, [...(process.argv.includes('--window') ? [join(ROOT, 'tools/quiet-window.mjs'), '--minutes', '5', '--notice', '60', '--give-up', arg('give-up', '5')] : lock), '--label', 'everything that needs a quiet Mac, under 5 min (B8c, B9b, L1)', '--', process.execPath, me, '--measure', `http://127.0.0.1:${server.address().port}`, '--only', only.join(','), ...(arg('without') ? ['--without', arg('without')] : [])]);
  } finally { server?.close(); server?.closeAllConnections(); rmSync(folder, { recursive: true, force: true }); }
}
