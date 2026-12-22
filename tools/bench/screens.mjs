// What thirty screens at once cost: the test street with them and without them, by turns (row R7).
//
//   node tools/bench/screens.mjs --build <folder> --commit <commit>     beforehand: builds the page of that commit, in the shared line
//   node tools/bench/screens.mjs --measure <folder>                     100 seconds at most; start it in a quiet window
//
// Both pages are opened first, each in a Chrome of its own, and stand still. Then they are drawn by turns, one at a time, 1920 x 1200:
// ten pictures in a row until the chip says they are done, twenty times over. A film has 24 new pictures in the time the street has 60,
// so two of every five pictures also bring in a new one: drawn in a row, the film itself would hardly move, and the screens look too cheap.
// Every reading goes into <folder>/results.txt at once. The Chromes go away at the end, also when it is stopped from outside.
import { fork, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadavg } from 'node:os';
import { join, resolve } from 'node:path';
import { build, named, serve, unpack } from './built.mjs';
import { shared, withPage } from './chrome.mjs';

const ROOT = resolve(import.meta.dirname, '../..'), me = import.meta.filename, WAYS = ['with', 'without'], LONGEST = 100, ROUNDS = 12;
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? null : process.argv[i + 1]; };
const mid = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

/** In the page: as large as it should be, warmed up, then still */
const START = `(async () => { for (const [k, v] of [['innerWidth', 1920], ['innerHeight', 1200]]) Object.defineProperty(window, k, { value: v, configurable: true }); dispatchEvent(new Event('resize'));
  const s = __stage; await s.ready(); await s.settle(60); s.held = true; const c = s.renderer.domElement, v = [...(__screens.show.two ?? [])].find((p) => p.film)?.video; return { size: c.width + ' x ' + c.height, film: !!v && v.readyState >= 2, screens: !!s.scene.getObjectByName('Screens') }; })()`;
/** In the page: ms a picture, twenty readings of ten, and what of it is the processor's */
const READ = `(async () => { const s = __stage, p = __screens, q = s.renderer.backend.device.queue, all = [], own = [], was = p.channel.drawn; let draws = 0; await q.onSubmittedWorkDone();
  for (let i = 0; i < 20; i++) { const t = performance.now(); for (let k = 0; k < 10; k++) { if (k % 5 === 0 || k % 5 === 2) { p.channel.wanted = true; for (const x of p.show.two) if (x.film) x.picture.needsUpdate = true; } s.renderer._nodes.nodeFrame.update(); s.renderer.info.reset(); s.frame(1 / 60); draws = Math.max(draws, s.renderer.info.render.drawCalls); } const done = performance.now(); await q.onSubmittedWorkDone(); own.push((done - t) / 10); all.push((performance.now() - t) / 10); }
  all.sort((a, b) => a - b); own.sort((a, b) => a - b); return { quick: all[0], tenth: all[2], half: all[10], own: own[10], draws, fresh: p.channel.drawn - was }; })()`;

if (arg('page')) {
  // one of the two: it opens its page, says so, and reads when it is asked
  await withPage(arg('page'), "document.body.dataset.ready === 'yes'", async ({ ask }) => {
    process.send({ open: await ask(START) });
    await new Promise((end, no) => process.on('message', (m) => (m === 'end' ? end() : ask(READ).then((read) => process.send({ read }), no))));
  });
  process.exit(0);
} else if (arg('build') && process.argv.includes('--now')) await build(arg('build'), ['screens']);
else if (arg('build')) {
  const folder = resolve(arg('build')), commit = named(arg('commit') ?? 'HEAD'); if (existsSync(folder)) throw new Error(`${folder} is there already`);
  mkdirSync(folder, { recursive: true }); unpack(commit, folder); writeFileSync(join(folder, 'commit.txt'), commit);
  const r = spawnSync(process.execPath, [join(ROOT, 'tools/timing.mjs'), '--busy', '--label', 'building the screens page to time (R7)', '--', process.execPath, me, '--build', folder, '--now'], { cwd: ROOT, stdio: 'inherit' });
  if (r.status || !existsSync(join(folder, 'site/screens/index.html'))) { console.error('The page did not build.'); process.exit(1); } console.log(`Built ${commit} in ${folder}`);
} else if (arg('measure')) {
  const folder = resolve(arg('measure')), commit = readFileSync(join(folder, 'commit.txt'), 'utf8'), out = join(folder, 'results.txt'), began = Date.now(), secs = () => (Date.now() - began) / 1000;
  const say = (line) => { console.log(line); appendFileSync(out, `${line}\n`); }, server = await serve(join(folder, 'site')), pages = {}, got = { with: [], without: [] };
  const close = () => { for (const p of Object.values(pages)) p.kill('SIGTERM'); server.close(); server.closeAllConnections(); };
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { say(`Stopped from outside after ${secs().toFixed(0)} s.`); close(); setTimeout(() => process.exit(130), 800); });
  const next = (way) => new Promise((ok, no) => { const p = pages[way], off = () => { p.off('message', m); p.off('exit', e); }, m = (x) => { off(); ok(x); }, e = () => { off(); no(new Error(`the page ${way} screens is gone`)); }; p.on('message', m); p.on('exit', e); });
  const late = new Promise((_, no) => { setTimeout(() => no(new Error(`${LONGEST} s are over`)), LONGEST * 1000).unref(); });
  say(`\n${new Date().toISOString()}  commit ${commit}, 1920 x 1200, thirty screens and their film. ${shared()}`);
  const work = async () => {
    // (a moment apart: their Chromes take a port each by their number)
    const open = WAYS.map((way) => { pages[way] = fork(me, ['--page', `http://127.0.0.1:${server.address().port}/screens/?spot=corner&still&ratio=1${way === 'with' ? '' : '&without=screens'}`]); return next(way); });
    const seen = await Promise.all(open); seen.forEach(({ open: o }, i) => { if (o.size !== '1920 x 1200' || o.screens !== (WAYS[i] === 'with') || !o.film) throw new Error(`the page ${WAYS[i]} screens is not right: ${JSON.stringify(o)}`); });
    say(`Both pages open and still after ${secs().toFixed(0)} s.`);
    for (let r = 0; r < ROUNDS && (r < 3 || secs() < LONGEST - 20); r++) for (const way of r % 2 ? [...WAYS].reverse() : WAYS) {
      pages[way].send('read'); const { read } = await next(way); got[way].push(read);
      say(`  round ${r + 1}  ${way.padEnd(8)} quickest ${read.quick.toFixed(2)}, tenth ${read.tenth.toFixed(2)}, half ${read.half.toFixed(2)} ms; processor ${read.own.toFixed(2)}; ${read.draws} draws; film ${read.fresh} of 200   [load ${loadavg()[0].toFixed(1)}, ${secs().toFixed(0)} s]`);
    }
  };
  try { await Promise.race([work(), late]); } catch (e) { say(`NOT FINISHED: ${e.message}`); process.exitCode = 1; }
  const n = Math.min(got.with.length, got.without.length);
  if (n >= 3) for (const [k, name] of [['quick', 'quickest'], ['tenth', 'tenth'], ['half', 'half'], ['own', 'processor']]) {
    const apart = Array.from({ length: n }, (_, i) => got.with[i][k] - got.without[i][k]);
    say(`${name.padEnd(10)} with ${mid(got.with.map((g) => g[k])).toFixed(2)}, without ${mid(got.without.map((g) => g[k])).toFixed(2)}; the screens take ${mid(apart).toFixed(2)} ms (${n} rounds: ${Math.min(...apart).toFixed(2)} to ${Math.max(...apart).toFixed(2)})`);
  }
  say(`${shared()} ${secs().toFixed(0)} s in all.`); // (each page ends its own Chrome and takes its folder away; one that has not after five seconds is ended from here)
  const gone = Object.values(pages).map((p) => p.exitCode !== null || p.signalCode || new Promise((r) => { p.once('exit', r); if (p.connected) p.send('end'); }));
  await Promise.race([Promise.all(gone), new Promise((r) => { setTimeout(r, 5000); })]); close(); setTimeout(() => process.exit(), 500);
} else { console.error('usage: see the top of this file'); process.exit(2); }
