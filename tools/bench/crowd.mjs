// What a crowd costs (row R1; the page is pages/crowd): 24 bodies, 250 figures and 2,000 shapes, and the same street with
// nobody in it, on a processor slowed to half.
//
//   pnpm next --port 47449
//   node tools/timing.mjs -- node tools/bench/crowd.mjs http://localhost:47449/crowd/ [--slow 2] [--rounds 3] [--secs 20] [--gl]
//
// It fails when a round has fewer people than the row asks for, or more than 80 draws or 450,000 triangles, as the renderer
// counted them, shadows and street included. The numbers are the middle of the rounds. A run on a busy machine says so.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { cpus, loadavg, tmpdir } from 'node:os';
import { join } from 'node:path';
import { endsWithMe } from '../browser-ends.mjs';
import { over, overWhenStopped } from './chrome.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const url = process.argv[2], slow = Number(arg('slow', 2)), rounds = Number(arg('rounds', 3)), secs = Number(arg('secs', 20));
if (!/^https?:/.test(url ?? '')) throw new Error('usage: node tools/bench/crowd.mjs <address of pages/crowd> [--slow 2] [--rounds 3] [--secs 20] [--gl]');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run(address) {
  const port = 47800 + (process.pid % 90), dir = mkdtempSync(join(tmpdir(), 'nd-crowd-'));
  const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--enable-unsafe-webgpu', '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' }), calm = overWhenStopped(chrome, dir); endsWithMe(chrome, dir, { away: true });
  let ws;
  try {
    let page;
    for (let i = 0; i < 80 && !page; i++) { await wait(250); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
    if (!page) throw new Error('Chrome did not start');
    ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
    let id = 0; const open = new Map(), wrong = [];
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data); open.get(d.id)?.(d.result ?? d); open.delete(d.id);
      if (d.method === 'Runtime.exceptionThrown') wrong.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
      if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') wrong.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
    };
    const send = (method, params = {}) => new Promise((ok) => { open.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
    const ask = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.value;
    await send('Runtime.enable'); await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: address });
    for (const until = Date.now() + 90_000; !((await ask('window.__crowd?.read().frames')) > 60);) { if (Date.now() > until || wrong.length) throw new Error(`the page did not start. ${wrong[0] ?? ''}`); await wait(500); }
    await send('Emulation.setCPUThrottlingRate', { rate: slow }); await wait(3000); await ask('window.__crowd.reset()'); await wait(secs * 1000);
    const read = await ask('window.__crowd.read()');
    if (wrong.length) throw new Error(wrong[0]);
    return read;
  } finally { ws?.close(); await over(chrome, dir); calm(); }
}

const load = loadavg()[0], full = [], bare = [], gl = process.argv.includes('--gl');
for (let n = 0; n < rounds; n++) for (const [list, empty] of [[full, false], [bare, true]]) {
  const to = new URL(url);
  to.searchParams.set('gpu', '1');
  if (gl) to.searchParams.set('gl', '1');
  if (empty) to.searchParams.set('empty', '1');
  list.push(await run(to.href));
}
const mid = (list, f) => list.map(f).sort((a, b) => a - b)[Math.floor(list.length / 2)], ms = (v) => v.toFixed(2).padStart(8);
console.log(`${full[0].backend}, ${cpus()[0].model}, slowed ${slow} times, ${rounds} rounds of ${secs} s, 1440 by 900. ${load > 4 ? `TAKEN WHILE OTHERS WORKED (load ${load.toFixed(0)}).` : `Quiet machine (load ${load.toFixed(1)}).`}`);
console.log(`${'ms a frame'.padEnd(34)}${['middle', '1 in 20', 'worst'].map((h) => h.padStart(8)).join('')}   each round's middle`);
for (const [name, list, key] of [['deciding what they do', full, 'think'], ['placing and moving them', full, 'view'], ['drawing, with them', full, 'render'], ['drawing, the street alone', bare, 'render'], ['graphics chip, with them', full, 'gpu'], ['graphics chip, the street alone', bare, 'gpu'], ['from frame to frame, with them', full, 'gap']])
  console.log(`${name.padEnd(34)}${[0, 1, 2].map((k) => ms(mid(list, (r) => r[key][k]))).join('')}   ${list.map((r) => r[key][0].toFixed(2)).join('  ')}`);
const least = (k) => Math.min(...full.map((r) => r[k][0])), most = (k) => Math.max(...full.map((r) => r[k][2]));
const known = [['bodies at least', least('bodies'), 24, 1], ['figures at least', least('figures'), 250, 1], ['shapes at least', least('shapes'), 2000, 1], ['draws at most', most('draws'), 80, -1], ['triangles at most', most('triangles'), 450_000, -1]];
for (const [name, is, want, way] of known) { const ok = (is - want) * way >= 0; if (!ok) process.exitCode = 1; console.log(`${name.padEnd(18)}${String(is).padStart(9)}   the row says ${want}: ${ok ? 'yes' : 'NO'}`); }
console.log(`The street alone: ${bare[0].draws[1]} draws, ${bare[0].triangles[1]} triangles. Dressing everybody took ${full.map((r) => (r.making / 1000).toFixed(1)).join(', ')} s in two workers, and at most ${mid(full, (r) => r.slowest).toFixed(0)} ms of it held the page.`);
