// Replay one trip to the parcel register in Chrome. Start at the desk on a fresh chapter fixture.
// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-dispatch.mjs <game URL> <output> [--portrait|--landscape] [--practice]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const [, , base, dir, ...flags] = process.argv;
const portrait = flags.includes('--portrait'), landscape = flags.includes('--landscape');
const practice = flags.includes('--practice'), phone = portrait || landscape;
if (!base || !dir || (portrait && landscape)) throw Error('Expected URL, output directory and at most one phone layout');
const viewport = portrait ? { width: 402, height: 874 } : landscape ? { width: 844, height: 390 } : { width: 1320, height: 780 };
const url = new URL(base);
for (const [key, value] of Object.entries({
  city: 1, stack: 1, dev: 0, go: 1, mute: 1, intro: 0, quest: practice ? 'red-pole' : 'eighteen-down',
  ...(phone ? { tier: 'phone', gl: 1, touch: 1 } : {}),
})) url.searchParams.set(key, value);
mkdirSync(dir, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
  '--enable-unsafe-webgpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
] });
try {
  const page = await browser.newPage({ viewport, hasTouch: phone, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack || e.message));
  const snap = name => page.screenshot({ path: join(dir, name + '.jpg'), quality: 89, timeout: 12000 });
  const cdp = phone && await page.context().newCDPSession(page);
  const finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type,
    touchPoints: x === undefined ? [] : [{ id: 7, x, y, radiusX: 6, radiusY: 6, force: 1 }] });
  async function walk(key, until, args) {
    if (phone) {
      const x = 104, y = portrait ? 654 : 211;
      const [dx, dy] = { s: [0, 53], d: [53, 0], a: [-53, 0] }[key];
      await finger('touchStart', x, y);
      await finger('touchMove', x + dx, y + dy);
    } else await page.keyboard.down(key);
    try { await page.waitForFunction(until, args, { timeout: 3600 }); }
    finally { await (phone ? finger('touchEnd') : page.keyboard.up(key)); }
  }
  async function use() {
    const target = page.locator('#game button.press');
    await target.waitFor({ state: 'visible', timeout: 1800 });
    if (phone) await target.tap({ timeout: 1800 });
    else await page.keyboard.press('e', { delay: 94 });
  }
  await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__city?.play?.game?.time > .2, null, { timeout: 90000 });
  const initial = await page.evaluate(practice => {
    const w = window.__city, g = w.play.game, s = g.chapter.station;
    const at = practice ? s.dispatchPractice : s.dispatchDesk;
    // Sole placement. Movement from here through the third bay uses keys or touch.
    w.hero.teleport({ ...at, y: at.y + .06 }, 0);
    w.cam.turn(w.cam.yaw - Math.PI, w.cam.pitch + .073);
    w.play.faced = true;
    const hud = window.dispatchHud = { frames: 0, multiple: 0, overlaps: 0, clipped: 0 };
    const selectors = ['bark', 'press', 'note', 'banner', 'hint', 'find'];
    function tick() {
      const rects = [];
      for (const name of selectors) {
        const el = document.querySelector('#game .' + name);
        if (!el || !el.offsetWidth || !el.offsetHeight || getComputedStyle(el).visibility === 'hidden'
          || (!el.innerText.trim() && name !== 'find')) continue;
        const a = el.getBoundingClientRect();
        if (a.left < -1 || a.top < -1 || a.bottom > innerHeight + 1 || a.right > innerWidth + 1) {
          hud.clipped++;
          hud.firstClip ??= { name, frame: hud.frames };
        }
        for (const [other, b] of rects) {
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
            hud.overlaps++;
            hud.firstOverlap ??= { name, other, frame: hud.frames };
          }
        }
        rects.push([name, a]);
      }
      hud.frames++;
      if (rects.length >= 2) hud.multiple++;
      requestAnimationFrame(tick);
    }
    tick();
    return { coins: g.progress.save.coins, backend: w.renderer.backend.isWebGLBackend ? 'WebGL2' : 'WebGPU',
      bundle: document.querySelector('script[type="module"][src]')?.src };
  }, practice);
  await page.waitForTimeout(1400);
  await snap('desk');
  await use();
  await page.waitForFunction(mode => window.__city.play.game.chapter.station.dispatch?.mode === mode,
    practice ? 'practice' : 'timed', { timeout: 1800 });
  await page.waitForTimeout(450);
  await snap('scales');
  await walk('s', () => window.__city.hero.pos.z < 41.45);
  await page.waitForTimeout(750);
  const orders = [];
  for (let i = 0; i < 3; i++) {
    const order = await page.evaluate(() => {
      const w = window.__city, d = w.play.game.chapter.station.dispatch;
      const car = d?.cars.find(c => c.code === d.crate);
      if (!car) return null;
      return { x: car.at.x, from: w.hero.pos.x, index: car.index, code: car.code, moved: d.moved };
    });
    assert.equal(order?.moved, i, 'previous load did not reach the car');
    orders.push(order);
    const delta = order.x - order.from;
    if (Math.abs(delta) > .38) await walk(delta > 0 ? 'a' : 'd',
      ([x, sign]) => sign * (x - window.__city.hero.pos.x) < .37, [order.x, Math.sign(delta)]);
    await page.waitForTimeout(300);
    await page.waitForFunction(k => {
      const car = window.__city.play.game.chapter.station.dispatch?.cars[k];
      return car?.loading && car.progress > .24 && car.progress < .595;
    }, order.index, { timeout: 12100 });
    await snap('order-' + (i + 1));
    await use();
    await page.waitForTimeout(510);
    await snap('loaded-' + (i + 1));
  }
  await page.waitForTimeout(500);
  const result = await page.evaluate(() => {
    const g = window.__city.play.game, c = g.chapter;
    return { best: c.challenges.best('station'), coins: g.progress.save.coins, active: !!c.station.dispatch,
      cord: c.challenges.cosmetics.some(item => item.id === 'luggage-cord'),
      practiceDone: document.body.innerText.includes('Dispatch practice complete'), hud: window.dispatchHud };
  });
  const data = { url: url.href, viewport, initial, orders, result, errors };
  writeFileSync(join(dir, 'result.json'), JSON.stringify(data, null, 2) + '\n');
  console.log(JSON.stringify(result));
  assert.deepEqual(errors, []);
  assert.equal(result.active, false);
  assert.equal(result.coins - initial.coins, practice ? 0 : 17);
  assert.equal(result.cord, !practice);
  if (practice) { assert.equal(result.best, null); assert.ok(result.practiceDone); }
  else assert.ok(result.best > 0 && result.best <= 42);
  assert.ok(result.hud.multiple > 0);
  assert.equal(result.hud.overlaps, 0);
  assert.equal(result.hud.clipped, 0);
} finally {
  await browser.close();
}
