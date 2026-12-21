// PLAYWRIGHT_MODULE=/path/to/playwright node tools/playtest/navigation-browser.mjs <production URL> <journey-saves.json> <report.json> [--board-only]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [, , url, save, report] = process.argv;
const boardOnly = process.argv.includes('--board-only');
const images = process.env.NAVIGATION_IMAGES;
if (images) mkdirSync(images, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const original = JSON.parse(readFileSync(save, 'utf8')).extra.ending;
const address = new URL(url);
for (const [key, value] of Object.entries({ city: 1, stack: 1, tier: 'desktop', dev: 0 })) address.searchParams.set(key, value);
const data = { clocks: [], errors: [] };
let browser, page;

async function open(spot) {
  await browser?.close();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu'] });
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => data.errors.push(e.message));
  const loaded = JSON.parse(original);
  loaded.state.spot = spot;
  await page.addInitScript(raw => localStorage.setItem('nine-dragon.v2.dead-drop', raw), JSON.stringify(loaded));
  await page.goto(address.href);
  await page.getByRole('button', { name: /^Continue/ }).first().click({ timeout: 90_000 });
  await page.waitForFunction(() => window.__city?.play?.game.time > .1 && window.__city.hero.grounded);
}
const state = () => page.evaluate(() => {
  const w = window.__city, g = w.play.game;
  return { pos: { ...w.hero.pos }, yaw: w.cam.yaw, text: g.prompt?.text, held: g.prompt?.held ?? 0,
    note: g.note, solved: g.log.flag('room-minute'), rail: g.riding, time: g.time,
    work: g.directions.work?.phase, mark: g.directions.target()?.go, coins: g.progress.save.coins };
});
const angle = x => Math.atan2(Math.sin(x), Math.cos(x));
const photo = async name => {
  if (images) await page.screenshot({ path: join(images, name + '.jpg'), quality: 88 });
};
async function walk(x, z, radius = .25) {
  return drive(s => Math.hypot(x - s.pos.x, z - s.pos.z) < radius ? null : { x, z }, 8, `walk to ${x}, ${z}`);
}
async function drive(waypoint, seconds, label) {
  const keys = new Set(), until = performance.now() + seconds * 1000;
  try {
    while (performance.now() < until) {
      const s = await state(), at = waypoint(s);
      if (at === null) return s;
      if (!at) {
        for (const key of keys) await page.keyboard.up(key);
        keys.clear();
        await sleep(50);
        continue;
      }
      const dx = at.x - s.pos.x, dz = at.z - s.pos.z;
      const d = angle(Math.atan2(dx, -dz) + s.yaw);
      const next = new Set();
      if (Math.cos(d) > .37) next.add('KeyW');
      if (Math.cos(d) < -.37) next.add('KeyS');
      if (Math.sin(d) > .37) next.add('KeyD');
      if (Math.sin(d) < -.37) next.add('KeyA');
      for (const key of keys) if (!next.has(key)) { await page.keyboard.up(key); keys.delete(key); }
      for (const key of next) if (!keys.has(key)) { await page.keyboard.down(key); keys.add(key); }
      await sleep(33);
    }
    throw new Error(`${label}: ${JSON.stringify(await state())}`);
  } finally { for (const key of keys) await page.keyboard.up(key); }
}

async function hiddenRoom() {
  await open({ at: { x: 45, y: 255, z: 34.7 }, on: 'through-tower-station/T2' });
  await walk(45, 32.9);
  await page.keyboard.down('KeyE');
  await sleep(700);
  await walk(46.32, 30.55);
  const fresh = await state();
  assert.equal(fresh.text, 'Wind the small green clock');
  assert.equal(fresh.held, 0);
  assert(!fresh.solved);
  await page.keyboard.up('KeyE');
  data.walkedHolding = fresh;
  await photo('clock-workshop');
  // Two neighbouring choices are both in reach along this row. Alternate both sides five times.
  for (let i = 0; i < 10; i++) {
    const left = i % 2 === 0;
    await walk(left ? 43.68 : 45, 30.39);
    const s = await state();
    assert.equal(s.text, left ? 'Wind the brass clock' : 'Wind the station dial');
    await page.keyboard.down('KeyE'); await sleep(660); await page.keyboard.up('KeyE');
    data.clocks.push({ ...s, result: (await state()).note });
    assert(!s.rail && !s.solved);
    await sleep(360);
  }
  await walk(46.32, 30.55);
  await page.keyboard.down('KeyE'); await sleep(690); await page.keyboard.up('KeyE');
  data.room = await state();
  assert(data.room.solved);
  console.log('10 competing clock choices and the hidden room reward verified');
}

async function takeJob() {
  await open({ at: { x: -50.3, y: 250, z: -37.6 }, on: 'dragon-gate-square:square-board' });
  const board = await page.evaluate(() => window.__city.play.game.chapter.contracts.boardAt('square'));
  const approach = await state();
  if (approach.text !== 'Read the work board') await walk(board.x, board.z, .5);
  assert.equal((await state()).text, 'Read the work board');
  await page.keyboard.press('KeyE');
  const cards = page.locator('#screen .posting');
  await cards.first().waitFor();
  assert.equal(await cards.count(), 4);
  await photo('square-work-board');
  await page.locator('#screen [data-job="square-recover"][data-act="follow"]').click();
  await page.waitForFunction(() => window.__city.play.game.directions.work?.contract.id === 'square-recover');
  data.board = await page.evaluate(() => {
    const g = window.__city.play.game, d = g.directions;
    return { job: d.work?.contract.id, route: d.route()?.walk.length, marked: d.target()?.at, quest: g.log.tracked()?.quest.id ?? null };
  });
  assert(data.board.route > 2);
  const before = (await state()).coins;
  await drive(s => s.text === 'Pick up the tool bag' ? null : s.mark, 50, 'reach the tool bag with the walking marker');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__city.play.game.directions.work?.phase === 'return');
  await drive(s => s.text === 'Read the work board' ? null : s.mark, 50, 'return by the walking marker');
  await page.keyboard.press('KeyE');
  await page.locator('#screen [data-act="claim"]').click();
  const after = await state();
  data.board.paid = after.coins - before;
  assert.equal(data.board.paid, 16);
  assert.equal(after.work, undefined);
  console.log('Square recovery contract accepted, followed and paid');
}

try {
  if (!boardOnly) await hiddenRoom();
  await takeJob();
  assert.deepEqual(data.errors, []);
} catch (e) { data.failure = e.message; throw e; }
finally { writeFileSync(report, JSON.stringify(data, null, 2)); await browser?.close(); }
