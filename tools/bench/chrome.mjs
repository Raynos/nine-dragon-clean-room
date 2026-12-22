// One Chrome of its own for one timing: opens an address, runs code in it, slows it, presses a key. Used by draws.mjs and
// new-parts.mjs. It is headless, silent and thrown away afterwards.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { loadavg, tmpdir } from 'node:os';
import { join } from 'node:path';

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** what to print beside every number */
export const shared = (load = loadavg()[0]) => (load > 4 ? `TAKEN WHILE OTHERS WORKED (load ${load.toFixed(0)}).` : `Quiet machine (load ${load.toFixed(1)}).`);

/** `ready`: code that is true once the page may be timed. An error in the page is thrown here. `free`: pictures come as fast as they can, not 60 a second. */
export async function withPage(address, ready, work, { free = false } = {}) {
  const port = 47800 + (process.pid % 90), dir = mkdtempSync(join(tmpdir(), 'nd-bench-'));
  const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--use-mock-keychain', '--password-store=basic', '--enable-unsafe-webgpu', '--window-size=1440,900', ...(free ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : []), 'about:blank'], { stdio: 'ignore' });
  let ws;
  // (ended from outside, for example because a quiet window is over: the browser goes too)
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'], stop = () => { chrome.kill('SIGKILL'); rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); process.exit(130); };
  for (const s of signals) process.on(s, stop);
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
    const ask = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result?.value;
    };
    await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: address });
    for (const until = Date.now() + 90_000; !(await ask(ready).catch(() => false)); await wait(400)) if (wrong.length || Date.now() > until) throw new Error(`the page did not start. ${wrong[0] ?? ''}`);
    const done = await work({ ask, slow: (rate) => send('Emulation.setCPUThrottlingRate', { rate }), hold: (code, key, n) => send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: n }) });
    if (wrong.length) throw new Error(wrong[0]);
    return done;
  } finally { for (const s of signals) process.off(s, stop); ws?.close(); chrome.kill(); await wait(300); rmSync(dir, { recursive: true, force: true }); }
}
