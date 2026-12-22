// How evenly a page runs: pictures a second, the worst gaps between two, and where its stalls fall.
//
//   node tools/bench/pace.mjs "train/?bot=1&mute=1&from=400" "train/?bot=1&mute=1&from=1700" --renderer train.renderer
//   --secs 12       seconds a page        --size 1920x1200     drawn at this size, if --renderer says where the renderer is
//   --ask "await __stage.batch(40)"   prints the page's own clock instead
//   --busy          only to see whether it works: others go on beside it, so its numbers don't count
//   --window        in a quiet window     --slow 1,2           the processor at full and at half speed (1 if unset)
//
// It takes the last commit, builds the pages first, then waits for the timing lock. The clock runs from the moment the page
// says it is ready, and its first 3 seconds are told apart from the rest. With Chrome's 60 a second a picture may take 16.7 ms.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { loadavg, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build, named, serve, unpack } from './built.mjs';
import { shared, withPage } from './chrome.mjs';

const ROOT = resolve(import.meta.dirname, '../..'), me = import.meta.filename;
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const pages = process.argv.slice(2).filter((a) => /^[\w/-]+\/(\?|$)/.test(a) && !a.startsWith('/'));
let child = null, folder = null;
const run = (args) => new Promise((done) => { child = spawn(process.execPath, args, { cwd: ROOT, stdio: 'inherit', detached: true }).on('close', (code) => { child = null; done(code ?? 1); }); });
const end = (group) => { for (const how of ['SIGTERM', 'SIGKILL']) { try { process.kill(group, how); } catch { return; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500); } };

async function measure(at) {
  const secs = Number(arg('secs', 12)), [w, h] = arg('size', '1920x1200').split('x').map(Number), renderer = arg('renderer');
  console.log(`${shared()} ${secs} s a page${renderer ? `, ${w} x ${h}` : ', in a window of 1440 x 900'}`);
  for (const page of pages) for (const rate of arg('slow', '1').split(',').map(Number)) try {
    await withPage(`${at}/${page}`, "['1', 'yes'].includes(document.body.dataset.ready)", async ({ ask, slow }) => {
      await slow(rate);
      if (arg('ask')) { console.log(`${page}${rate === 1 ? '' : ', half speed'}\n  ${JSON.stringify(await ask(`(async () => ${arg('ask')})()`))}   [load ${loadavg()[0].toFixed(0)}]`); return; }
      const r = await ask(`(async () => { ${renderer ? `const r = ${renderer}; r.setPixelRatio(1); r.setSize(${w}, ${h}, false);` : ''} const start = [], gaps = [], t0 = performance.now(); let last = t0, from = 0;
        await new Promise((done) => { const f = (t) => { const n = performance.now(); (from ? gaps : start).push([n - last, n - t0]); last = n; if (!from && n - t0 > 3000) from = n; !from || n - from < ${secs * 1000} ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
        const all = gaps.map((g) => g[0]).sort((a, b) => a - b), q = (x) => all[Math.floor((all.length - 1) * x)];
        return { start: Math.max(...start.map((g) => g[0])), pace: gaps.length / (last - from) * 1000, middle: q(.5), busy: q(.95), worst: q(1), late: all.filter((x) => x > 25).length, stalls: gaps.filter((g) => g[0] > 100).map((g) => [Math.round(g[0]), +(g[1] / 1000).toFixed(1)]) }; })()`);
      console.log(`${page}${rate === 1 ? '' : ', half speed'}\n  ${r.pace.toFixed(1)} pictures a second. Between two: middle ${r.middle.toFixed(1)} ms, 1 in 20 ${r.busy.toFixed(1)}, worst ${r.worst.toFixed(0)}. Over 25 ms: ${r.late}. Stalls over 100 ms: ${r.stalls.map(([ms, s]) => `${ms} ms at ${s} s`).join(', ') || 'none'}. In its first 3 seconds, worst ${r.start.toFixed(0)}   [load ${loadavg()[0].toFixed(0)}]`);
    });
  } catch (e) { console.log(`${page}\n  NOT MEASURED: ${e.message.split('\n')[0]}`); process.exitCode = 1; }
}

if (arg('build')) await build(arg('build'), arg('names').split(','));
else if (arg('measure')) await measure(arg('measure'));
else {
  let server; const clear = () => { if (child) end(-child.pid); server?.close(); server?.closeAllConnections(); if (folder) rmSync(folder, { recursive: true, force: true }); };
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { clear(); process.exit(130); });
  try {
    if (!pages.length) throw new Error('which page? such as "train/?bot=1"');
    folder = mkdtempSync(join(tmpdir(), 'nd-pace-')); const commit = named('HEAD'); unpack(commit, folder);
    if (await run([join(ROOT, 'tools/timing.mjs'), '--busy', '--label', 'building pages to time', '--', process.execPath, me, '--build', folder, '--names', [...new Set(pages.map((p) => p.replace(/\/(\?.*)?$/, '')))].join(',')])) throw new Error('the pages did not build');
    server = await serve(join(folder, 'site')); console.log(`Pages of ${commit}`);
    const how = process.argv.includes('--window') ? [join(ROOT, 'tools/quiet-window.mjs'), '--minutes', '3', '--notice', '60'] : [join(ROOT, 'tools/timing.mjs'), ...(process.argv.includes('--busy') ? ['--busy'] : [])], pass = ['secs', 'size', 'renderer', 'slow', 'ask'].flatMap((k) => (arg(k) ? [`--${k}`, arg(k)] : []));
    process.exitCode = await run([...how, '--label', `the pace of ${pages.length} pages, ${Math.ceil(pages.length * 0.4)} min`, '--', process.execPath, me, ...pages, '--measure', `http://127.0.0.1:${server.address().port}`, ...pass]);
  } finally { clear(); }
}
