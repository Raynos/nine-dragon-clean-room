// What one change costs on a street of the look page: the commit before it and the commit itself, by turns, so that whatever
// else the Mac does falls on both alike.
//
//   node tools/bench/two.mjs 7b144352^ 7b144352            the deep street
//   --stand FOLDER         a small page of your own instead (index.html and its script, which takes the game's code from
//                          ../../src/): it goes into both commits, and gives window.__stand its own frame(n) and alone(n)
//   --query place=sunny    another view       --rounds 3    pairs (before, after, after, before ...)       --window    in a quiet window
//   --busy                 only to see whether it works: others go on beside it, so its numbers don't count
//
// Two clocks (src/look/stand/open.ts): the processor's time for one picture, and one picture drawn alone until the chip says
// that it is done, with the processor's share in it. If the two commits lie no further apart than the readings of ONE commit
// do among themselves, the answer is "too small to see here".
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { loadavg, tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { build, named, serve, unpack } from './built.mjs';
import { shared, withPage } from './chrome.mjs';

const ROOT = resolve(import.meta.dirname, '../..'), me = import.meta.filename;
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const run = (args) => new Promise((done) => { child = spawn(process.execPath, args, { cwd: ROOT, stdio: 'inherit', detached: true }).on('close', (code) => { child = null; done(code ?? 1); }); });
let child = null, folder = null;
// (the command and all it started: first politely, then by force, because a job asleep before the lock hears nothing)
const end = (group) => { for (const how of ['SIGTERM', 'SIGKILL']) { try { process.kill(group, how); } catch { return; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500); } };

async function measure(addresses, names) {
  const all = names.map(() => ({})), rounds = Number(arg('rounds', 3));
  console.log(`${arg('query')}, 1920 x 1200. ${shared()}`);
  for (let r = 0; r < rounds; r++) for (const k of r % 2 ? [1, 0] : [0, 1]) await withPage(`${addresses[k]}/${arg('page')}/?still&ratio=1&size=1920x1200&${arg('query')}`, "document.body.dataset.ready === 'yes'", async ({ ask }) => {
    const got = await ask(`(async () => { const s = window.__stand, f = await s.frame(120), a = await s.alone(90); let cloths = 0; s.scene.traverseVisible((o) => { if (o.geometry?.attributes?.aCloth) cloths++; }); return { extra: f.extra ?? {}, processor: f.processor, draws: f.draws, alone: a.ms, low: a.low, high: a.high, cloths }; })()`);
    for (const [what, ms] of Object.entries({ processor: got.processor, 'one picture alone': got.alone, ...got.extra })) (all[k][what] ??= []).push(ms);
    console.log(`  ${names[k]}: processor ${got.processor.toFixed(2)} ms, one picture alone ${got.alone.toFixed(2)} ms (${got.low.toFixed(1)} to ${got.high.toFixed(1)}), ${Math.round(got.draws)} draws, ${got.cloths} pieces of cloth${Object.entries(got.extra).map(([what, ms]) => `, ${what} ${ms.toFixed(3)} ms`).join('')}   [load ${loadavg()[0].toFixed(0)}]`);
  });
  for (const what of Object.keys(all[0])) {
    const [a, b] = all.map((x) => [...x[what]].sort((p, q) => p - q)), mid = (x) => x[Math.floor(x.length / 2)], apart = Math.max(a.at(-1) - a[0], b.at(-1) - b[0]), more = mid(b) - mid(a);
    console.log(`${what}: ${more >= 0 ? '+' : ''}${more.toFixed(2)} ms (${mid(a).toFixed(2)} to ${mid(b).toFixed(2)}); readings of one commit lie up to ${apart.toFixed(2)} apart${Math.abs(more) <= apart ? ': too small to see here' : ''}`);
  }
}

if (arg('build')) await build(arg('build'), [arg('page')]);
else if (arg('measure')) await measure(arg('measure').split(','), arg('names').split(','));
else {
  const servers = [], clear = () => { if (child) end(-child.pid); for (const s of servers) { s.close(); s.closeAllConnections(); } if (folder) rmSync(folder, { recursive: true, force: true }); };
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { clear(); process.exit(130); });
  try {
    folder = mkdtempSync(join(tmpdir(), 'nd-two-'));
    const names = process.argv.slice(2, 4).map(named), sites = names.map((n, i) => join(folder, `${i}-${n}`));
    const own = arg('stand') && resolve(arg('stand')), page = own ? basename(own) : 'look';
    names.forEach((n, i) => { unpack(n, sites[i]); if (own) cpSync(own, join(sites[i], 'pages', page), { recursive: true }); });
    for (const s of sites) { if (await run([join(ROOT, 'tools/timing.mjs'), '--busy', '--label', 'building pages to compare', '--', process.execPath, me, '--build', s, '--page', page])) throw new Error('the pages did not build'); servers.push(await serve(join(s, 'site'))); }
    const how = process.argv.includes('--window') ? [join(ROOT, 'tools/quiet-window.mjs'), '--minutes', '3', '--notice', '60'] : [join(ROOT, 'tools/timing.mjs'), ...(process.argv.includes('--busy') ? ['--busy'] : [])];
    process.exitCode = await run([...how, '--label', `${names.join(' against ')} on the street, 2 min`, '--', process.execPath, me, '--measure', servers.map((s) => `http://127.0.0.1:${s.address().port}`).join(','), '--names', names.join(','), '--page', page, '--query', arg('query', own ? 'on=1' : 'place=gorge'), '--rounds', arg('rounds', '3')]);
  } finally { clear(); }
}
