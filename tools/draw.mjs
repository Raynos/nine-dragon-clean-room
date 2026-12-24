// Takes pictures of the built game on a machine without a graphics chip: Chrome's own software works WebGPU out. For GitHub's machines (.github/workflows/draw.yml).
//   node tools/draw.mjs site wish.json out        wish.json: {"page":"/one/?city=city","view":"1280x720","steps":[["at","west-market/stop"],["go",2],["shot","a"]]}
// A picture in full size takes long there. So everything is drawn small until one is wanted: nothing is left out, light and shadows are made as ever, only the picture is small.
// The repo and the log are public: no names, no paths of your own machine.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { WEBGPU, serve } from './built-page.mjs';
import { countsFirst } from './first-folk.mjs';
import { ANYWAY, LOOKS, placeOf, windowOf } from './stills.mjs';

const [where, file, out = 'out'] = process.argv.slice(2); if (!where || !file) { console.error('usage: node tools/draw.mjs <folder of the built game> <wish.json> <folder for the pictures>'); process.exit(2); }
const wish = JSON.parse(readFileSync(file, 'utf8')), { width, height, phone } = windowOf(wish.view ?? '1280x720'), SMALL = { width: Math.round(width / 8), height: Math.round(height / 8) }, T0 = Date.now(), rest = (ms) => new Promise((done) => { setTimeout(done, ms); });
const say = (...all) => console.log(`${((Date.now() - T0) / 1000).toFixed(1).padStart(6)} ${all.join(' ')}`);
mkdirSync(out, { recursive: true });
const pw = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? join(homedir(), '.cache/nine-dragon-tools/browsers/npm/node_modules/playwright-core')), server = await serve(where, undefined, { made: true }), ORIGIN = `http://127.0.0.1:${server.address().port}`;
/* (without these Chrome loses its software chip in the first minute: seven trials, 23 December) */ const SOFT = ['--no-sandbox', '--use-angle=swiftshader', '--disable-gpu-rasterization', '--disable-accelerated-2d-canvas'];
const executablePath = [process.env.CHROME, '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((path) => path && existsSync(path));
const browser = await pw.chromium.launch({ executablePath, args: ['--use-mock-keychain', '--password-store=basic', '--mute-audio', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--disable-gpu-watchdog' /* (it ends the chip's process when one piece of work takes long) */, ...(wish.only ?? [...WEBGPU, ...SOFT]), ...(wish.flags ?? [])],
  // (what Chrome itself says of its chip's process)
  logger: { isEnabled: (name) => !!wish.log && name === 'browser', log: (_, __, text) => { const one = String(text); if (/ERROR|FATAL|GPU|gpu|signal|memory|exit/.test(one) && !/<launching>|dbus/.test(one)) say('   Chrome:', one.slice(0, 400)); } } });
browser.on('disconnected', () => say('the browser ended'));
const page = await (await browser.newContext({ viewport: SMALL, screen: { width, height }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone })).newPage(); page.setDefaultTimeout(600_000); await page.addInitScript(ANYWAY); if (wish.first) await page.addInitScript(countsFirst);
let bad = 0; const wrong = new Set(), hears = (t) => { const one = String(t).split('\n').slice(0, 3).join(' | ').replaceAll(`${ORIGIN}/`, '').slice(0, 400); if (!wrong.has(one)) { wrong.add(one); say('   the page:', one); } };
page.on('pageerror', (e) => hears(e.stack ?? e)); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') hears(m.text()); }); page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) hears(`${r.status()} for ${r.url()}`); });
/** so many pictures, one after the other, and how long each took */
const frames = (n, dt = 1 / 60) => page.evaluate(async ([k, d]) => { const o = window.one, t = performance.now(), dev = o.screen?.renderer?.backend?.device; for (let i = 0; i < k; i++) { o.frame(d); await dev?.queue.onSubmittedWorkDone(); await new Promise((r) => { setTimeout(r, 0); }); } return Math.round((performance.now() - t) / k); }, [n, dt]);
try {
  const url = new URL(wish.page, ORIGIN); if (url.origin !== ORIGIN) throw new Error('only a page of the game'); for (const [k, v] of [['new', '1'], ['mute', '1'], ['still', '1'], ['ratio', '1']]) if (!url.searchParams.has(k)) url.searchParams.set(k, v); if (url.pathname.startsWith('/one')) url.pathname = '/';
  await page.goto(String(url)); say('the page is asked for'); let was = '';
  for (let i = 0; ; i++) {
    const is = await page.evaluate(() => { const o = window.one; if (o?.game && !o.veiled && !document.body.classList.contains('loading')) return ''; o?.frame?.(1 / 60); return document.getElementById('wait')?.textContent || document.body.innerText.slice(0, 120) || 'nothing yet'; });
    if (!is) break; if (is !== was) say('  ', was = is); if (Date.now() - T0 > 600_000) throw new Error(`the page did not open in 600 s: ${is}`); await rest(200);
  }
  say('the page stands'); if (wish.first) { const folk = await page.evaluate(() => window.firstFolk ?? null); say('people in the first picture:', JSON.stringify(folk)); if (folk) writeFileSync(join(out, 'first.json'), JSON.stringify(folk)); } if (phone) { if (!await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) throw new Error('this should be a phone, and the page does not take it for one'); say(`a phone: ${width}x${height}, fingers`); } say('the chip:', JSON.stringify(await page.evaluate(async () => { const a = window.one.screen?.renderer?.backend?.device?.adapterInfo; return a ? { vendor: a.vendor, architecture: a.architecture, description: a.description } : 'no WebGPU device'; }))); say('a small picture takes', await frames(3), 'ms');
  for (const [what, as] of wish.steps) { /* (a place by its metres may be written as in stills.mjs) */ const how = what === 'at' && typeof as === 'string' ? placeOf(as) : as;
    if (what === 'at') { say(`at ${typeof how === 'string' ? how : JSON.stringify(how)}:`, await page.evaluate(async (to) => { const g = window.one.game, m = typeof to === 'string' ? g.marks[to] : to, c = window.__city; if (!m) throw new Error(`there is no mark ${to}`); if (c) { await c.ground.round(m.at); await c.dress.round(m.at); } g.put(m);
      const t = performance.now(), waits = () => (c ? [...c.dress.all].filter(([, q]) => q === 'comes' || q.entering).map(([id]) => id) : []); let n = 0; do { window.one.frame(1 / 60); n++; await new Promise((r) => { setTimeout(r, 30); }); } while ((n < 30 || waits().length) && performance.now() - t < 120_000); return `${n} pictures, ${Math.round((performance.now() - t) / 1000)} s; dressed ${c ? [...c.dress.all.keys()].join(', ') : '-'}; still coming: ${waits().join(', ') || 'none'}`; }, how)); }
    else if (what === 'look') await page.evaluate(LOOKS, how);
    else if (what === 'beat') { say(`the beat ${how}:`, await page.evaluate(async (beat) => { const o = window.one, r = o.run, t = performance.now(); if (!r.beats.some((b) => b.id === beat)) throw new Error(`this mission has no beat ${beat}`); r.begin(beat);
      const on = () => r.phase === 'on' && r.beat.id === beat && !o.veiled && !document.body.classList.contains('loading'); let n = 0; do { o.frame(1 / 60); n++; await new Promise((done) => { setTimeout(done, 30); }); } while (!on() && performance.now() - t < 240_000); if (!on()) throw new Error(`the beat ${beat} did not begin: ${r.phase}`); return `${Math.round((performance.now() - t) / 1000)} s, ${n} pictures`; }, how)); }
    else if (what === 'go') { say(`${how} s of the game, a picture`, await frames(Math.max(1, Math.round(how * 10)), 0.1), 'ms'); }
    else if (what === 'wait') await rest(Math.min(how, 60) * 1000); else if (what === 'js') say('  ', JSON.stringify(await page.evaluate(how)));
    else if (what === 'shot') { const from = Date.now(); await page.setViewportSize({ width, height }); await rest(300); /* (a talk's lens lifts the faces over its box, and in the small picture the box is all there is: half a second to come down again) */ const talks = await page.evaluate(() => !!window.one.words?.talking), ms = talks ? await frames(5, 0.1) : await frames(wish.full ?? 3); writeFileSync(join(out, `${String(how).replace(/[^\w-]/g, '')}.png`), await page.screenshot({ timeout: 300_000 })); say(`${how}.png: a picture in full size takes ${ms} ms, all of it ${((Date.now() - from) / 1000).toFixed(0)} s`); await page.setViewportSize(SMALL); }
    else throw new Error(`unknown step ${what}`);
  }
} catch (e) { bad = 1; say('NOT RIGHT:', String(e.stack ?? e).split('\n').slice(0, 4).join(' | ').slice(0, 600)); try { writeFileSync(join(out, 'as-it-was.png'), await page.screenshot({ timeout: 60_000 })); } catch { /* no picture then */ } }
say(bad ? 'NOT RIGHT' : 'ALL RIGHT'); await browser.close().catch(() => {}); server.close(); process.exit(bad);
