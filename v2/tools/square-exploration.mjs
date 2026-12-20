// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/square-exploration.mjs <production URL> <report.json> [--walk-skip] [--opening-only | --table-only | roof-save.json]
// Set SQUARE_SAVE to export the real in-browser rooftop checkpoint from a fresh visit.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { setTimeout as sleep } from 'node:timers/promises';

const [, , url, report, ...options] = process.argv;
const restore = options.find(arg => !arg.startsWith('--'));
const shortcut = options.includes('--walk-skip');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const images = process.env.SQUARE_IMAGES;
async function capture(step) {
  if (!images) return;
  mkdirSync(images, { recursive: true });
  await page.screenshot({ path: join(images, step + '.jpg'), quality: 93 });
}
page.setDefaultTimeout(25_000);
const address = new URL(url), key = 'nine-dragon.v2.dead-drop';
for (const [k, v] of Object.entries({ city: 1, stack: 1, tier: 'desktop', dev: 0 })) address.searchParams.set(k, v);
const data = { errors: [], lines: [], replyAssets: [] };
page.on('pageerror', e => data.errors.push(e.message));
page.on('response', response => {
  const path = new URL(response.url()).pathname;
  if (/\/shan\.radio2\.[12](?:\.[^/]+)?\.(m4a|json)$/.test(path)) data.replyAssets.push({ path, status: response.status() });
});
if (restore) await page.addInitScript(([key, raw]) => localStorage.setItem(key, raw), [key, readFileSync(restore, 'utf8')]);
const state = () => page.evaluate(() => {
  const w = window.__city, g = w.play.game, shan = g.folk.of('shan');
  return { time: g.time, pos: { ...w.hero.pos }, yaw: w.cam.yaw, shan: { ...shan.pos }, framed: g.framed,
    prompt: g.prompt?.text, saying: g.saying?.id, safe: { ...g.save.spot.at }, fighting: g.fight.fighting, downs: g.downs, aim: g.directions.target()?.go,
    quest: g.log.step('dead-drop')?.text, day: g.log.flag('day-fishing') && g.log.flag('day-off'), radio: g.log.flag('radio-square'), shot: g.log.flag('shot'),
    refuge: g.rescue.lastSafe && { ...g.rescue.lastSafe }, den: g.rescue.lastSafe && g.fight.dens.inside(g.rescue.lastSafe, 8) };
});
const diff = r => Math.atan2(Math.sin(r), Math.cos(r));
async function drive(getPoint, seconds, label) {
  const keys = new Set(), until = performance.now() + seconds * 1000;
  try {
    while (performance.now() < until) {
      const s = await state(), p = getPoint(s), next = new Set();
      assert(!s.fighting && !s.shot && s.downs === 0, `${label} became unsafe`);
      if (p === null) return s;
      if (p) {
        const d = diff(Math.atan2(p.x - s.pos.x, s.pos.z - p.z) + s.yaw);
        if (Math.cos(d) > .37) next.add('KeyW');
        if (Math.cos(d) < -.37) next.add('KeyS');
        if (Math.sin(d) > .37) next.add('KeyD');
        if (Math.sin(d) < -.37) next.add('KeyA');
      }
      for (const key of keys) if (!next.has(key)) { await page.keyboard.up(key); keys.delete(key); }
      for (const key of next) if (!keys.has(key)) { await page.keyboard.down(key); keys.add(key); }
      await sleep(45);
    }
    throw new Error(`${label}: ${JSON.stringify(await state())}`);
  } finally { for (const key of keys) await page.keyboard.up(key); }
}
async function resumeRoof() {
  await page.getByRole('button', { name: /^Continue/ }).first().click({ timeout: 90_000 });
  await page.waitForFunction(() => window.__city?.play?.game.time > .4 && window.__city.hero.grounded);
  data.restored = await state();
  await capture('rooftop-continue');
  assert(data.restored.pos.y > 263.8 && data.restored.radio && data.restored.day);
  assert.equal(data.restored.quest, 'Meet Qiao at the noodle house');
  assert(!data.restored.shot);
  assert(Math.hypot(data.restored.shan.x - data.restored.pos.x, data.restored.shan.y - data.restored.pos.y, data.restored.shan.z - data.restored.pos.z) < 2.6, 'Shan is with the player on Continue');
}

async function openSquare(loading) {
  const start = page.getByRole('button', { name: /^New game/ }).first();
  await start.waitFor({ timeout: 90_000 });
  const chosen = performance.now();
  await start.click();
  await page.waitForFunction(() => window.__city?.play?.game?.framed, undefined, { timeout: 90_000 });
  if (shortcut) await page.keyboard.down('KeyW');
  await page.waitForFunction(() => !window.__city.play.game.framed && window.__city.hero.grounded, undefined, { timeout: 90_000 });
  const ready = performance.now(), before = await state();
  if (!shortcut) await page.keyboard.down('KeyW');
  await page.waitForFunction(p => Math.hypot(window.__city.hero.pos.x - p.x, window.__city.hero.pos.z - p.z) > .7, before.pos);
  await page.keyboard.up('KeyW');
  data.intro = { shortcut, titleMs: chosen - loading, revealMs: ready - chosen, controlMs: performance.now() - loading, simulationSeconds: before.time };
  console.log('Opening ready and walk accepted', Math.round(data.intro.controlMs));
}

async function quietDetour() {
  await page.evaluate(() => {
    window.__quietLines = [];
    window.__city.play.game.on(e => { if (e.type === 'line') window.__quietLines.push(e.words.id); });
  });
  await drive(s => s.prompt === 'Talk to Shan' ? null : s.shan, 10, 'approach Shan without taking the table');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__city.play.game.box?.who === 'shan');
  for (let i = 0; i < 24; i++) {
    const next = await page.evaluate(() => {
      const b = window.__city.play.game.box;
      return b?.choices ? 'choice' : b ? 'line' : 'done';
    });
    if (next === 'done') break;
    await page.waitForFunction(() => window.__city.play.game.box?.age > .3);
    if (i === 0 || next === 'choice') await capture(next === 'choice' ? 'plans' : 'talk');
    await page.keyboard.press('KeyE');
    await sleep(45);
  }
  data.afterTalk = await state();
  assert(data.afterTalk.day && !data.afterTalk.shot && !data.afterTalk.fighting);
  assert.equal(data.afterTalk.quest, 'Meet Qiao at the noodle house');
  await page.keyboard.press('KeyM');
  await page.getByRole('button', { name: /Pigeon Roofs radio/ }).first().click();
  await page.getByRole('button', { name: 'Follow pin', exact: true }).first().click();
  data.roof = await drive(s => s.prompt === 'Tune the rooftop set' ? null : s.aim, 100, 'find the roof by the radio route');
  assert(data.roof.pos.y > 263);
  await page.keyboard.press('KeyE');
  const dial = page.getByRole('slider', { name: 'Frequency' });
  await dial.waitFor();
  let value = Number(await dial.inputValue());
  while (Math.abs(value - 956) > 2) {
    const delta = 956 - value, arrow = delta > 0 ? 'ArrowRight' : 'ArrowLeft';
    await dial.press(Math.abs(delta) > 10 ? `Shift+${arrow}` : arrow);
    const current = Number(await dial.inputValue());
    assert(current !== value, 'Tuning changed with a real button press');
    value = current;
  }
  await capture('tune');
  await page.getByRole('button', { name: 'Record', exact: true }).click();
  await page.waitForFunction(() => window.__city.play.game.log.flag('radio-square'));
  data.recorded = await state();
  await page.waitForFunction(() => window.__city.play.game.saying?.id === 'shan.radio2', undefined, { timeout: 45_000 });
  data.reply = await state();
  await capture('reply');
  data.lines = await page.evaluate(() => window.__quietLines);
  const tape = data.lines.indexOf('radio.square');
  assert(tape !== -1);
  assert.deepEqual(data.lines.slice(tape, tape + 3), ['radio.square', 'radio.square-b', 'shan.radio2']);
  assert(Math.hypot(data.reply.shan.x - data.reply.pos.x, data.reply.shan.y - data.reply.pos.y, data.reply.shan.z - data.reply.pos.z) < 5);
  await page.waitForFunction(() => performance.getEntriesByType('resource').some(r => /\/shan\.radio2\.[12]\.[^/]+\.m4a$/.test(new URL(r.name).pathname)));
  assert(data.replyAssets.some(asset => asset.status === 200 && asset.path.endsWith('.m4a')), 'Shan’s delivered voice take was loaded');
  // Walk another stretch of the deck so the rescue marker behind the player also moves onto it.
  const ledge = { x: -89, z: -26 };
  await drive(s => s.safe.y > 263.8 || Math.hypot(ledge.x - s.pos.x, ledge.z - s.pos.z) < .6 ? null : ledge, 10, 'leave a safe step on the roof');
  await page.waitForFunction(() => window.__city.play.game.save.spot.at.y > 263.8);
  data.traffic = await page.evaluate(() => window.__quietTraffic);
  await page.reload();
  await resumeRoof();
  const kept = await page.evaluate(key => localStorage.getItem(key), key);
  assert(kept);
  if (process.env.SQUARE_SAVE) writeFileSync(process.env.SQUARE_SAVE, kept);
  console.log('Shan’s fishing choice and the radio tape survived Continue');
}

async function watchTraffic() {
  await page.evaluate(() => {
    window.__quietTraffic = [];
    let crossing;
    const observe = () => {
      const { game } = window.__city.play, shan = game.chapter.shan;
      if (shan.yielding && !crossing) {
        crossing = { start: game.time, at: { ...game.folk.of('shan').pos } };
        window.__quietTraffic.push(crossing);
      } else if (!shan.yielding && crossing) {
        crossing.seconds = game.time - crossing.start;
        crossing = undefined;
      }
      requestAnimationFrame(observe);
    };
    observe();
  });
}

try {
  const loading = performance.now();
  await page.goto(address.href);
  if (restore) await resumeRoof();
  else {
    await openSquare(loading);
    if (shortcut) assert(data.intro.simulationSeconds < 1, 'Taking the stick cancels the framed reveal');
    await watchTraffic();
    if (options.includes('--table-only')) {
      data.table = await drive(s => s.prompt === 'Sit down with Shan' ? null : s.aim, 45, 'go straight to lunch');
      await page.keyboard.press('KeyE');
      await page.waitForFunction(() => window.__city.play.game.box?.now?.id === 'shan.book');
    } else if (!options.includes('--opening-only')) await quietDetour();
  }
  assert.deepEqual(data.errors, []);
} catch (e) {
  data.failure = e.message;
  data.last = await state().catch(() => null);
  data.lines = await page.evaluate(() => window.__quietLines ?? []).catch(() => []);
  throw e;
}
finally {
  data.traffic ??= await page.evaluate(() => window.__quietTraffic ?? []).catch(() => []);
  writeFileSync(report, JSON.stringify(data, null, 2));
  await browser.close();
}
