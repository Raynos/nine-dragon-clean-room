// What a draw costs the processor, for each way of giving three.js the same 395 draws (row B9b; the page is pages/draws).
//
//   pnpm next --port 47361
//   node tools/timing.mjs -- node tools/bench/draws.mjs http://localhost:47361/draws/ [--slow 2] [--rounds 3] [--gl] [--stream] [--five] [--cut 16]
//
// Each way is run in turn, round after round, so that a busy minute on the Mac falls on all of them. The numbers are the
// middle of the rounds. A run on a busy machine says so.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { loadavg, tmpdir } from 'node:os';
import { join } from 'node:path';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const url = process.argv[2], slow = Number(arg('slow', 2)), rounds = Number(arg('rounds', 3)), ways = arg('ways', 'own,material,shared').split(',');
if (!/^https?:/.test(url ?? '')) throw new Error('usage: node tools/bench/draws.mjs <address of pages/draws> [--slow 2] [--rounds 3] [--gl] [--stream]');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run(address) {
  const port = 47800 + (process.pid % 90), dir = mkdtempSync(join(tmpdir(), 'nd-draws-'));
  const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--enable-unsafe-webgpu', '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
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
    await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: address });
    for (const until = Date.now() + 90_000; !((await ask('window.__draws?.read().frames')) > 60);) { if (Date.now() > until || wrong.length) throw new Error(`the page did not start. ${wrong[0] ?? ''}`); await wait(500); }
    await send('Emulation.setCPUThrottlingRate', { rate: slow }); await wait(1500); await ask('window.__draws.reset()'); await wait(6000);
    const read = await ask('window.__draws.read()');
    if (wrong.length) throw new Error(wrong[0]);
    return read;
  } finally { ws?.close(); chrome.kill(); await wait(300); rmSync(dir, { recursive: true, force: true }); }
}

const load = loadavg()[0], seen = Object.fromEntries(ways.map((w) => [w, []]));
for (let n = 0; n < rounds; n++) for (const way of ways) {
  const to = new URL(url); to.searchParams.set('way', way);
  if (process.argv.includes('--gl')) to.searchParams.set('gl', '1'); if (process.argv.includes('--stream')) to.searchParams.set('stream', '1');
  if (process.argv.includes('--five')) { to.searchParams.set('on', 'five'); to.searchParams.set('cut', arg('cut', 16)); }
  seen[way].push(await run(to.href));
}
const mid = (list, k) => list.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(list.length / 2)];
console.log(`${seen[ways[0]][0].backend}, slowed ${slow} times, ${rounds} rounds. ${load > 4 ? `TAKEN WHILE OTHERS WORKED (load ${load.toFixed(0)}).` : `Quiet machine (load ${load.toFixed(1)}).`}`);
console.log(`${'way'.padEnd(10)}${['draws', 'middle', '1 in 20', 'worst', 'stream'].map((h) => h.padStart(9)).join('')}   each round's middle`);
for (const way of ways) console.log(`${way.padEnd(10)}${['draws', 'middle', 'busy', 'worst', 'stream'].map((k) => mid(seen[way], k).toFixed(k === 'draws' ? 0 : 2).padStart(9)).join('')}   ${seen[way].map((r) => r.middle.toFixed(2)).join('  ')}`);
