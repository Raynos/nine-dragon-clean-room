// What each part of the deep street costs, in ms a picture, and how the street would run on a slower graphics chip (rows L1, L6).
//
//   node tools/bench/costs.mjs                         every part, by turns with the whole street, dearest first
//   --parts people,mirror     only these        --rounds 2     how often each        --query place=sunny     another street
//   --as 2,3,5                how it would run on a chip so many times slower ("--parts none" for only that)
//   --page people             the page with the finished people; more parts: everyone, bones (no near bodies, nor their work),
//                             bodies, things, figures, peopleshade, shapes, mirrored (nobody in the wet floor); and lite
//                             (nothing left out, but the simpler skin beyond ten metres: what it saves)
//   --window                  in a quiet window                --busy    beside the others' work: only compare its parts
//
// A part's cost is the whole picture less the picture without it, each drawn alone until the chip says it is done
// (src/look/stand/open.ts, alone). Parts share work, so the costs don't add up to the whole. Each cost is given twice: from the
// middle picture of 60, and from the one that a tenth are faster than, which other programs on the Mac disturb less.
//
// A slower chip: every picture is drawn 2, 3 or 5 times over before it is shown, all passes each time, so this chip has to do
// in one picture what a chip so many times slower would need the same time for. The processor's share grows with it, as on a
// slower laptop. It can't tell what another make of chip is good or bad at, nor heat, nor a slower memory.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { loadavg, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build, named, serve, unpack } from './built.mjs';
import { shared, wait, withPage } from './chrome.mjs';

const ROOT = resolve(import.meta.dirname, '../..'), me = import.meta.filename;
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const PARTS = ['people', 'mirror', 'haze', 'shadows', 'lamps', 'rain', 'shade', 'glow'];   // (the street does not start without 'steady')
let child = null, folder = null;
const run = (args) => new Promise((done) => { child = spawn(process.execPath, args, { cwd: ROOT, stdio: 'inherit', detached: true }).on('close', (code) => { child = null; done(code ?? 1); }); });
const end = (group) => { for (const how of ['SIGTERM', 'SIGKILL']) { try { process.kill(group, how); } catch { return; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500); } };
const mid = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)], spread = (list) => Math.max(...list) - Math.min(...list);

/** In the page: draw each picture `n` times over. three.js draws a pass once a frame, so its count of frames goes on in between. */
const again = (n) => `(() => { const s = window.__stand, d = s.dark, one = d.__one ??= d.render.bind(d), f = s.renderer._nodes.nodeFrame; d.render = () => { one(); for (let i = 1; i < ${n}; i++) { f.update(); one(); } }; })()`;
const crowd = arg('page') === 'people';
const page = (at, more, work) => withPage(`${at}/${crowd ? 'people' : 'look'}/?ratio=1&size=1920x1200&${arg('query')}${more}`, crowd ? 'window.__people?.done === true' : "document.body.dataset.ready === 'yes'", work);
const PEOPLE = { everyone: 'empty=1', bones: 'bodies=0', mirrored: 'mirror=0', bodies: 'off=bodies', things: 'off=things', figures: 'off=figures', peopleshade: 'off=shade,sun', shapes: 'off=shapes', lite: 'lite=1' };
const left = (p) => p && `&${(crowd && PEOPLE[p]) || `without=${p}`}`;
const read = (ask) => ask('(async () => { const s = window.__stand, a = await s.alone(60), f = await s.frame(60); return { ms: a.ms, low: a.low, high: a.high, processor: f.processor, draws: f.draws, triangles: f.triangles, seen: window.__people?.people ? { ...window.__people.people.view.seen } : null }; })()');

async function parts(at) {
  const names = arg('parts', PARTS.join(',')).split(',').filter((p) => p !== 'none'); if (!names.length) return;
  const all = new Map([['', []], ...names.map((p) => [p, []])]);
  for (let r = 0; r < Number(arg('rounds')); r++) for (const p of ['', ...(r % 2 ? [...names].reverse() : names)]) try {
    const got = await page(at, left(p), ({ ask }) => read(ask)); all.get(p).push(got);
    console.log(`  ${(p === 'lite' ? 'with simpler skin' : p ? `without ${p}` : 'whole street').padEnd(18)} ${got.ms.toFixed(1)} ms (${got.low.toFixed(1)} to ${got.high.toFixed(1)}), processor ${got.processor.toFixed(1)}, ${Math.round(got.draws)} draws, ${(got.triangles / 1e6).toFixed(2)} M triangles   [load ${loadavg()[0].toFixed(0)}]`);
  } catch (e) { console.log(`  NOT MEASURED, ${p || 'whole street'}: ${e.message.split('\n')[0]}`); process.exitCode = 1; }
  const mids = (p) => all.get(p).map((g) => g.ms), lows = (p) => all.get(p).map((g) => g.low), some = names.filter((p) => all.get(p).length); if (!all.get('').length) return;
  console.log(`Whole street ${mid(mids('')).toFixed(1)} ms (its readings ${spread(mids('')).toFixed(1)} apart), the fastest tenth under ${mid(lows('')).toFixed(1)} (${spread(lows('')).toFixed(1)} apart). What each part takes of it, dearest first by the fastest tenth:`);
  const seen = all.get('')[0].seen; if (seen) console.log(`Drawn: ${seen.bodies} near with a body (${seen.fine} of them cut finer), ${seen.figures} figures farther off, ${seen.shapes} shapes`);
  const cost = (of, p) => { const ms = mid(of('')) - mid(of(p)), apart = Math.max(spread(of(p)), spread(of(''))); return { ms, text: `${ms.toFixed(1).padStart(5)} ms${Math.abs(ms) <= apart ? ` (not told from nothing: ${apart.toFixed(1)} apart)` : ''}` }; };
  for (const p of some.sort((a, b) => cost(lows, b).ms - cost(lows, a).ms)) console.log(`  ${p.padEnd(12)} fastest tenth ${cost(lows, p).text}, middle ${cost(mids, p).text}, ${Math.round(all.get('')[0].draws - all.get(p)[0].draws)} draws, ${((all.get('')[0].triangles - all.get(p)[0].triangles) / 1e6).toFixed(2)} M triangles, processor ${(mid(all.get('').map((g) => g.processor)) - mid(all.get(p).map((g) => g.processor))).toFixed(1)} ms`);
}

async function slower(at) {
  for (const n of (arg('as') ?? '').split(',').filter(Boolean).map(Number)) for (const less of ['', ...(arg('lean') ?? '').split('+').filter(Boolean)]) await page(at, left(less), async ({ ask }) => {
    await ask(again(n)); await wait(800);
    const got = await read(ask), rate = await ask('new Promise((done) => { let k = 0, t0 = 0, last = 0, worst = 0; const f = (t) => { if (!t0) t0 = t; else { k++; worst = Math.max(worst, t - last); } last = t; t - t0 < 3000 ? requestAnimationFrame(f) : done({ rate: k / (t - t0) * 1000, worst }); }; requestAnimationFrame(f); })');
    console.log(`A chip ${n} times slower${less ? `, without ${less}` : ''}: ${rate.rate.toFixed(1)} pictures a second, worst gap ${rate.worst.toFixed(0)} ms, one picture ${got.ms.toFixed(1)} ms   [load ${loadavg()[0].toFixed(0)}]`);
  });
}

if (arg('build')) await build(arg('build'), ['look', 'people']);
else if (arg('measure')) { console.log(`${arg('query')}, 1920 x 1200. ${shared()}`); await parts(arg('measure')); await slower(arg('measure')); }
else {
  let server; const clear = () => { if (child) end(-child.pid); server?.close(); server?.closeAllConnections(); if (folder) rmSync(folder, { recursive: true, force: true }); };
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { clear(); process.exit(130); });
  try {
    folder = mkdtempSync(join(tmpdir(), 'nd-costs-')); const commit = named('HEAD'); unpack(commit, folder);
    if (await run([join(ROOT, 'tools/timing.mjs'), '--busy', '--label', 'building pages to time', '--', process.execPath, me, '--build', folder])) throw new Error('the pages did not build');
    server = await serve(join(folder, 'site')); console.log(`Pages of ${commit}`);
    const how = process.argv.includes('--window') ? [join(ROOT, 'tools/quiet-window.mjs'), '--minutes', '5', '--notice', '60', '--give-up', '12'] : [join(ROOT, 'tools/timing.mjs'), ...(process.argv.includes('--busy') ? ['--busy'] : [])];
    process.exitCode = await run([...how, '--label', 'what each part of the street costs, 3 min (L1, L6)', '--', process.execPath, me, '--measure', `http://127.0.0.1:${server.address().port}`, '--query', arg('query', 'place=gorge'), '--rounds', arg('rounds', '2'), ...['parts', 'as', 'lean', 'page'].flatMap((k) => (arg(k) ? [`--${k}`, arg(k)] : []))]);
  } finally { clear(); }
}
