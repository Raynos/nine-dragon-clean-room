// Production page on a local server, in a new profile. Inspect the browser's
// dedicated workers and the loader's own blob URLs without replacing Worker.
// node tools/v3/pocket-workers.mjs http://127.0.0.1:54102/one/ /tmp/new-folder
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadavg } from 'node:os';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [address, out] = process.argv.slice(2);
if (!out || !/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/one\/$/.test(address))
  throw Error('Use a local production /one/ page and a new output directory');
const session = process.env.FIGHT_SESSION || 'nine-dragon-v3-firstwalk';
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active)
  throw Error('Use an idle browser session');
mkdirSync(out);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const report = { address, runs: [], errors: [], warnings: [] };
const prefix = 'blob:' + new URL(address).origin + '/';
let page;

async function walk(again) {
  const { send, eval: read } = page;
  const began = performance.now(), elapsed = () => Math.round(performance.now() - began);
  const blobs = new Map(), ids = new Set();
  const record = { reload: again, load: loadavg()[0], workerPeak: 0, basisPeak: 0, selected: 0, ready: 0, samples: [] };
  report.runs.push(record);
  if (again) {
    const loaded = page.once('Page.loadEventFired', 30000);
    await send('Page.reload', { ignoreCache: true });
    await loaded.promise;
  } else await page.open(address);

  while (elapsed() < 105000) {
    const { targetInfos } = await send('Target.getTargets');
    const workers = targetInfos.filter(t => t.type === 'worker');
    const source = workers.filter(t => t.url.startsWith(prefix) && !blobs.has(t.url));
    for (const { url } of source) {
      // Three's KTX2Loader labels its generated script. No script is run
      // or retained here. Other blob workers include the geometry generators.
      const basis = await read('fetch(' + JSON.stringify(url) +
        ').then(x => x.text()).then(t => t.includes("basis_transcoder.js") && t.includes("transcoderBinary")).catch(() => null)');
      if (basis !== null) blobs.set(url, basis);
    }
    const decoding = workers.filter(t => blobs.get(t.url));
    for (const t of decoding) ids.add(t.targetId);
    record.workerPeak = Math.max(record.workerPeak, workers.length);
    record.basisPeak = Math.max(record.basisPeak, decoding.length);
    record.samples.push({ ms: elapsed(), workers: workers.length, decoders: decoding.length });
    if (!record.selected) {
      if (elapsed() > 20000) throw Error('No visible Play or Continue button');
      const p = await read(`(() => {
        const b=[...document.querySelectorAll('button')].find(b =>
          !b.disabled && b.getClientRects().length && /^(Play|Continue)(?:$|\\n)/.test(b.innerText.trim()));
        if(!b) return;
        const r = b.getBoundingClientRect();
        return { x:r.x+r.width/2, y:r.y+r.height/2 };
      })()`);
      if (p) {
        for (const type of ['touchStart', 'touchEnd'])
          await send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [p] : [] });
        record.selected = elapsed();
      }
    } else if (!record.ready) {
      const loaded = await read(`window.one?.game?.hero?.grounded && !one.veiled && !one.playing?.black &&
        !document.body.classList.contains("loading") && {
          at: { ...one.game.hero.pos }, phone: one.game.told.phone, webgpu: !!one.screen.renderer.backend.isWebGPUBackend
        }`);
      if (loaded) {
        record.ready = elapsed();
        record.open = loaded;
        if (!loaded.phone || !loaded.webgpu || Math.abs(loaded.at.z - 120) > .8) throw Error('Wrong tier or start');
      }
    } else if (elapsed() - record.ready > 7000) break;
    await sleep(110);
  }
  record.sources = [...blobs.values()].filter(Boolean).length;
  record.workers = ids.size;
  record.end = record.samples.at(-1).decoders;
  record.afterPlay = record.ready - record.selected;
  record.bytes = await read('window.one?.screen?.renderer.info.memory.total');
  if (!record.ready || !record.basisPeak) throw Error('Did not measure the opening and its decoder workers');
  console.log(JSON.stringify({ ...record, samples: undefined }));
  return ids;
}

try {
  page = await connect(await browserUrlAsync(session));
  page.on(({ method, params }) => {
    if (method === 'Runtime.exceptionThrown') report.errors.push(params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') report.errors.push(params.args[0]?.value);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'warning') report.warnings.push(params.args[0]?.value);
  });
  await page.send('Network.enable');
  await page.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.send('Emulation.setDeviceMetricsOverride', { width: 402, height: 874, deviceScaleFactor: 2, mobile: true });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const first = await walk(false);
  await walk(true);
  const { targetInfos } = await page.send('Target.getTargets');
  report.previous = targetInfos.filter(t => first.has(t.targetId)).length;
  if (report.previous || report.errors.length) throw Error('Surviving workers or a page error');
} finally {
  writeFileSync(join(out, 'workers.json'), JSON.stringify(report, null, 2) + '\n');
  page?.close();
  await closeSession(session);
}
