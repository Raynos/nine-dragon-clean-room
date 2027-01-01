// Does the title's first picture (pages/one/first/title-*.avif) still fit the city that comes in behind it? It was taken of that city through the title's own lens, so nothing may jump when the living one fades in.
//   node tools/first-picture.mjs <folder of the built site> [--out <folder>] [--pictures <folder>] [--keep]        a Mac with Chrome, about two minutes for both pictures
// It opens the built title as a wide screen and as an upright one, holds the lens where the picture was taken, takes six pictures 6 s apart and lays them over the first one, in cells of about 12 points.
// A cell counts when it differs in ALL six: craft, people and flickering signs go by, a wall or a haze that is different stays. More than LIMIT of the cells: red, and the first picture has to be taken anew, in the same push.
// --out: what it saw, and the cells that differ marked red. Look at it even when it fits. --pictures: pictures just taken anew, compared in place of those the site was built with. --keep: when both fit, writes tests/page/first-picture.json, what the pictures
// were found to fit to. tests/page/first-picture.test.ts goes red without a browser once that is no longer so.
// WHAT IT MISSES. 1. The test sees the city's file, the evening's light, the lens, the start and the pictures, and nothing else: a change in a district's own code (the New Tower, The Well) leaves it green. Run this tool by hand then.
// 2. The tool misses what is small: three new signs on the hill are about 0.1 % of the cells. It names such spots and marks them in --out, but only somebody who looks at them will know.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url)), NOTE = 'tests/page/first-picture.json', PICTURES = ['1600', '2560', '3840', 'tall'].map((n) => `pages/one/first/title-${n}.avif`);
/** A cell differs by more than this (of 255, the mean of red, green and blue), and at most this share of them may. Measured on 25 December 2026 with this tool, wide and upright: a picture just taken of the built city 1.0 and 1.1 %, the one from before its new house fronts and haze 5.0 and 5.6 % */
export const APART = 12, LIMIT = 0.03;
/** the two pictures, and the cells they are compared in */
export const VIEWS = [{ id: 'wide', view: { width: 1600, height: 900 }, ratio: 1, first: PICTURES[1], cells: [128, 72] }, { id: 'tall', view: { width: 430, height: 932 }, ratio: 2, first: PICTURES[3], cells: [64, 139] }];

/** how far each cell of the first picture is from the one of these moments that is nearest to it. All of them are rows of red, green, blue, 0 to 255 */
export function apart(first, moments) {
  const far = new Float32Array(first.length / 3); if (!moments.length || moments.some((m) => m.length !== first.length)) throw new Error('pictures of one size, and at least one moment');
  for (let i = 0; i < far.length; i++) far[i] = Math.min(...moments.map((m) => (Math.abs(first[3 * i] - m[3 * i]) + Math.abs(first[3 * i + 1] - m[3 * i + 1]) + Math.abs(first[3 * i + 2] - m[3 * i + 2])) / 3));
  return far;
}
/** a picture (rows of red, green, blue, alpha) as w x h cells, each the mean of all its pixels, cut at the edges that stand over, as the title does it. By hand: Chrome's own way of making a picture small leaves pixels out, and two sizes of one picture differed in 3 to 4 % of their cells */
export function averaged(data, width, height, w, h) {
  const k = Math.min(width / w, height / h), left = (width - w * k) / 2, top = (height - h * k) / 2, out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.round(left + x * k), x1 = Math.max(x0 + 1, Math.round(left + (x + 1) * k)), y0 = Math.round(top + y * k), y1 = Math.max(y0 + 1, Math.round(top + (y + 1) * k)), sum = [0, 0, 0];
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) for (let c = 0; c < 3; c++) sum[c] += data[4 * (j * width + i) + c]; const n = (x1 - x0) * (y1 - y0); out.push(sum[0] / n, sum[1] / n, sum[2] / n);
  }
  return out;
}
/** the share of cells that differ, whether it still fits, and the spots where they lie together, the largest first: how many cells, and the middle as a share of the width and the height */
export function judged(far, wide) {
  const on = new Set(); far.forEach((v, i) => { if (v > APART) on.add(i); }); const share = on.size / far.length, high = far.length / wide, spots = [];
  for (const start of on) {
    const group = [start]; on.delete(start);
    for (const i of group) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const at = i % wide + x, j = i + y * wide + x; if (at >= 0 && at < wide && on.delete(j)) group.push(j); }
    const mean = (of) => group.reduce((n, i) => n + of(i) + 0.5, 0) / group.length; spots.push({ cells: group.length, x: mean((i) => i % wide) / wide, y: mean((i) => Math.floor(i / wide)) / high });
  }
  return { share, fits: share <= LIMIT, spots: spots.sort((a, b) => b.cells - a.cells) };
}
/** what the title shows, as far as numbers say it: the city's file, the evening's light and the title's haze, the lens, where he stands, and the pictures themselves. `load`: a module of the repo by its path */
export async function factsOf(load) {
  const { HOURS, SUNS, TITLE } = await load('pages/city/hours.ts'), { WIDE, TALL } = await load('pages/one/living.ts'), { card } = await load('src/districts/dragon-gate/card.ts'), print = (what) => createHash('sha256').update(what).digest('hex').slice(0, 12);
  return { city: JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8')).file.split('/').pop(), light: print(JSON.stringify([HOURS.evening, SUNS.evening, TITLE])), lens: print(JSON.stringify([WIDE, TALL])), start: print(JSON.stringify(card.spots)),
    pictures: Object.fromEntries(PICTURES.map((p) => [p.split('/').pop(), print(readFileSync(join(ROOT, p)))])) };
}
/** which of them are not as they were */
export const changed = (was, is) => Object.keys({ ...was, ...is }).filter((k) => JSON.stringify(was[k]) !== JSON.stringify(is[k]));

/* in the page: the lens rests where the picture was taken, no rain in the air, no name and no buttons, the large craft where it is as the living picture comes in */
const RESTS = () => {
  const o = window.one, l = o.living; Object.defineProperty(l, 't', { get: () => 0, set() {} }); Object.defineProperty(l, 'waits', { get: () => true });
  o.game.scene.traverse((x) => { if (/^Rain( •|$)/.test(x.name)) x.layers.disableAll(); }); const s = document.createElement('style'); s.textContent = 'body > *:not(#gl) { visibility: hidden !important; }'; document.head.append(s);
};
/* in an empty page, which has `averaged` from above */
const CELLS = async ([src, w, h]) => { const i = new Image(); i.src = src; await i.decode(); const c = new OffscreenCanvas(i.naturalWidth, i.naturalHeight).getContext('2d'); c.drawImage(i, 0, 0); return window.averaged(c.getImageData(0, 0, i.naturalWidth, i.naturalHeight).data, i.naturalWidth, i.naturalHeight, w, h); };
const MARKS = ([src, w, far, most]) => { const i = document.createElement('img'), c = document.createElement('canvas'); document.body.replaceChildren(i, c); document.body.style.margin = '0'; i.src = src; i.style.cssText = c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh';
  c.width = w; c.height = far.length / w; const g = c.getContext('2d'); far.forEach((v, n) => { if (v > most) { g.fillStyle = 'rgb(255 0 0 / .6)'; g.fillRect(n % w, Math.floor(n / w), 1, 1); } }); c.style.imageRendering = 'pixelated'; return i.decode(); };

// site.mjs now publishes the entry page at the root. Older and
// standalone builds still carry an index under one of these folders.
export function titleFolder(site, exists = existsSync) {
  return ['next/one', 'one', '.'].find((p) => exists(join(site, p, 'index.html')));
}

async function run([site, ...words]) {
  const after = (word) => (words.includes(word) ? words[words.indexOf(word) + 1] : null), out = after('--out'), anew = after('--pictures'), home = site && titleFolder(site);
  if (!home) { console.error('usage: node tools/first-picture.mjs <folder of the built site> [--out <folder>] [--pictures <folder>] [--keep]'); return 2; } if (out) mkdirSync(out, { recursive: true });
  const { serve } = await import('./built-page.mjs'), { ANYWAY } = await import('./stills.mjs'), pw = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? join(homedir(), '.cache/nine-dragon-tools/browsers/npm/node_modules/playwright-core'));
  /* (a clean copy of the built pictures: the site's own, not the folder's, which may be newer) */ const server = await serve(site), at = `http://127.0.0.1:${server.address().port}/${home}/?mute=1`, url = (bytes, type) => `data:image/${type};base64,${Buffer.from(bytes).toString('base64')}`;
  /* (the game's Chrome ended twice as its page was closed, 25 December 2026: each view has one of its own, and the comparing another) */ const chrome = (...more) => pw.chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-mock-keychain', '--password-store=basic', '--mute-audio', '--hide-scrollbars', ...more] }), counts = await chrome();
  let good = true, ours = true; const own = PICTURES.map((p) => readFileSync(join(ROOT, p)));
  try {
    const desk = await counts.newPage(); await desk.addInitScript(`window.averaged = ${averaged}`); await desk.goto('about:blank');
    for (const { id, view, ratio, first, cells: [w, h] } of VIEWS) {
      const browser = await chrome('--use-angle=metal', '--enable-gpu', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist'); try {
      const context = await browser.newContext({ viewport: view, deviceScaleFactor: ratio }), page = await context.newPage(), wrong = new Set(); page.setDefaultTimeout(400_000); await page.addInitScript(ANYWAY);
      page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) wrong.add(`${r.status()} for ${new URL(r.url()).pathname}`); }); page.on('pageerror', (e) => wrong.add(String(e).slice(0, 200)));
      await page.goto(at); const said = await (await page.waitForFunction(() => { const told = document.getElementById('wait')?.textContent ?? ''; return /does not load/.test(told) ? told : document.body.classList.contains('lives') && window.one?.living && 'lives'; })).jsonValue();
      if (said !== 'lives') throw new Error(`${id}: ${said} ${[...wrong].join(', ')}`);
      await page.evaluate(RESTS); await page.waitForTimeout(9000); await page.evaluate(() => { window.__city?.moving?.greets?.(); window.one.frame(1 / 60); });
      const bare = await page.evaluate(() => [...(window.__city?.dress.all ?? [])].filter(([, v]) => v === 'broken').map(([k]) => k)); if (bare.length) throw new Error(`${id}: these districts are broken: ${bare.join(', ')}`);
      const shots = []; for (let n = 0; n < 6; n++) { if (n) await page.waitForTimeout(6000); shots.push(await page.screenshot({ type: 'png' })); }
      /* the very picture this built page shows */ const name = await page.evaluate(() => /url\("?([^")]+)/.exec(getComputedStyle(document.querySelector('.t-still') ?? document.getElementById('first')).backgroundImage)?.[1] ?? ''); if (!/title-/.test(name)) throw new Error(`${id}: the page shows no first picture`);
      const bytes = anew ? readFileSync(join(anew, first.split('/').pop())) : Buffer.from(await page.evaluate(async (u) => [...new Uint8Array(await (await fetch(u)).arrayBuffer())], name)); ours &&= own.some((o) => o.equals(bytes)); if (out) { shots.forEach((s, n) => writeFileSync(join(out, `${id}-now${n || ''}.png`), s)); writeFileSync(join(out, `${id}-first.avif`), bytes); }
      const cells = (src) => desk.evaluate(CELLS, [src, w, h]), was = url(bytes, extname(name.split('?')[0]).slice(1)), far = apart(await cells(was), await Promise.all(shots.map((s) => cells(url(s, 'png'))))), { share, fits, spots } = judged(far, w); good &&= fits;
      console.log(`${id}: ${(100 * share).toFixed(2)} % of the first picture differs from the city behind it (${100 * LIMIT} % may): ${fits ? 'fits' : `RED, take ${first} anew in this push`}`); if (wrong.size) console.log('  the page said:', [...wrong].slice(0, 6).join(' | '));
      for (const s of spots.slice(0, 5)) console.log(`  ${s.cells} cells round ${Math.round(100 * s.x)} % from the left, ${Math.round(100 * s.y)} % from the top`);
      if (out) { await desk.setViewportSize(view); await desk.evaluate(MARKS, [was, w, [...far], APART]); writeFileSync(join(out, `${id}-differs.png`), await desk.screenshot()); await desk.goto('about:blank'); }
      } finally { await browser.close().catch(() => {}); }
    }
  } finally { await counts.close().catch(() => {}); server.close(); }
  if (good && words.includes('--keep') && !ours) { console.error(`not written: the pictures compared are not those in pages/one/first of this folder`); return 1; }
  if (good && words.includes('--keep')) {
    const { createServer } = await import('vite'), vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
    try { writeFileSync(join(ROOT, NOTE), `${JSON.stringify(await factsOf((path) => vite.ssrLoadModule(`/${path}`)), null, 2)}\n`); console.log(`written: ${NOTE}`); } finally { await vite.close(); }
  }
  return good ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(await run(process.argv.slice(2)));
