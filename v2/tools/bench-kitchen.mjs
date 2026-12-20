// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-kitchen.mjs URL OUT [--portrait|--landscape]
// Make one visit with an open map, then return in a fresh tab with the actual save.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { openStackSave } from './bench-stack.mjs';

const [, , base, dir, layout = 'desktop'] = process.argv;
const portrait = layout === '--portrait', phone = portrait || layout === '--landscape';
if (!dir || (!phone && layout !== 'desktop')) throw Error('Expected URL OUT [--portrait|--landscape]');
const viewport = portrait ? { width: 402, height: 874 } : phone ? { width: 844, height: 390 } : { width: 1320, height: 780 };
const url = new URL(base);
url.search = '?city=1&stack=1&go=1&dev=0&intro=0&' + (phone ? 'tier=phone&gl=1&touch=1' : 'tier=desktop');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
  '--enable-unsafe-webgpu', '--autoplay-policy=no-user-gesture-required', '--disable-renderer-backgrounding',
] });
const result = { url: url.href, browser: browser.version(), viewport, visits: [], errors: [] };
mkdirSync(dir, { recursive: true });
try {
  const context = await browser.newContext({ viewport, hasTouch: phone, deviceScaleFactor: 1 });
  // Keep an empty tab alive so Chrome won't quit between visits. Only the
  // first game tab gets the fixture, the next reads the actual saved game.
  await context.newPage();
  for (const returning of [false, true]) {
    const page = await context.newPage();
    if (!returning) await page.addInitScript(openStackSave);
    page.on('pageerror', e => result.errors.push(e.stack || e.message));
    const shot = name => page.screenshot({ path: join(dir, name + '.jpg'), quality: 91, timeout: 12000 });
    await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__city?.play?.game?.time > .2, null, { timeout: 90000 });
    const initial = await page.evaluate(async () => {
      const w = window.__city, g = w.play.game, { audio, teller, shelf } = w.sound;
      audio.setMuted(false);
      await audio.unlock();
      if (audio.stats().state !== 'running') throw Error('Audio locked');
      const audit = window.kitchen = { rings: [], heard: {}, failures: shelf.failures };
      const play = audio.play.bind(audio);
      audio.play = (id, opts) => {
        play(id, opts);
        if (id === 'ward_phone') audit.rings.push({ t:g.time, at:opts.pos, scheduled:audio.lastPlay.get(id) });
      };
      function sample() {
        const n = teller.now;
        if (n && ['radio.ward','radio.ward-b'].includes(n.id) && audio.stats().speech &&
          shelf.get(n.key)?.buf && g.saying?.id === n.id) audit.heard[n.key] ??= n.t;
        requestAnimationFrame(sample);
      }
      sample();
      w.hero.teleport({ x:-28.7, y:220.08, z:-41.03 }, -Math.PI/2);
      w.cam.turn(w.cam.yaw - Math.PI/2, w.cam.pitch + .06);
      w.play.faced = true;
      return { coins:g.progress.save.coins, saved:g.log.flag('radio-ward'), t:g.time };
    });
    const prompt = returning ? 'Replay · Still ringing' : 'Tune the switchboard';
    await page.waitForFunction(({prompt, t, returning}) => {
      const g = window.__city.play.game;
      return g.prompt?.text === prompt && g.time > t + 1.8 &&
        (returning || window.kitchen.rings.length >= 2);
    }, { prompt, t:initial.t, returning }, { timeout: 16000 });
    assert.equal(initial.saved, returning);
    await shot(returning ? 'return' : 'approach');
    if (phone) await page.locator('#game button.press').tap({ timeout:3000 });
    else await page.keyboard.press('e', { delay:90 });
    if (!returning) {
      const dial = page.getByRole('slider', { name:'Frequency' });
      await dial.waitFor({ state:'visible', timeout:4000 });
      const record = page.locator('.receiver .record');
      assert.equal(await record.isDisabled(), true);
      if (phone) {
        const hit = await dial.boundingBox();
        await dial.tap({ position:{ x:8+(hit.width-16)*.89, y:hit.height/2 } });
        for (let i=0; i<4 && await dial.inputValue() !== '1058'; i++) {
          const step = Number(await dial.inputValue()) < 1058 ? '2' : '-2';
          await page.locator('.receiver [data-step="' + step + '"]').tap();
        }
      } else {
        for (let i=0; i<13; i++) await page.keyboard.press('Shift+ArrowRight');
      }
      assert.equal(await dial.inputValue(), '1058');
      assert.equal(await record.isEnabled(), true);
      await shot('tuned');
      if (phone) await record.tap();
      else await page.keyboard.press('Enter');
    }
    await page.waitForFunction(() => Object.keys(window.kitchen.heard).length === 2, null, { timeout:22000 });
    await shot(returning ? 'replay' : 'clue');
    const visit = await page.evaluate(() => {
      const w = window.__city, g = w.play.game;
      const { pilot } = w.play.stores.sets.find(s => s.group.name === 'FM · Shared Kitchen');
      return { ...window.kitchen, green:pilot.visible && pilot.material === w.play.stores.dial,
        tuning:w.play.stores.wardFace.userData.frequency,
        coins:g.progress.save.coins, saved:g.log.flag('radio-ward'), wrote:w.play.save() };
    });
    result.visits.push({ initial, ...visit });
    assert.ok(visit.green && visit.saved && visit.wrote);
    assert.equal(visit.tuning,1058);
    assert.deepEqual(visit.failures, []);
    assert.equal(visit.coins - initial.coins, returning ? 0 : 8);
    assert.equal(visit.rings.length, returning ? 0 : 2);
    if (!returning) {
      const [a,b] = visit.rings;
      assert.ok(b.scheduled > a.scheduled);
      assert.ok(b.t-a.t > .50 && b.t-a.t < 1);
    }
    await page.close();
  }
  assert.deepEqual(result.errors, []);
  console.log(JSON.stringify(result.visits));
} finally {
  writeFileSync(join(dir, 'kitchen.json'), JSON.stringify(result, null, 2));
  await browser.close();
}
