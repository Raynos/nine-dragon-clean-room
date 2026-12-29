// REAL=1 node tools/walk.mjs deck-hour site
// This is a no-picture run on a real clock. The only input is the approach.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { reachDuel } from '../v3/journey.mjs';

export const brings = ['tests/one/m1-keys.ts'];
export const size = { width: 1440, height: 900 };
export const url = '';
const seconds = Number(process.env.NINE_IDLE_SECONDS ?? 3600);
const full = seconds === 3600;

function stand() {
  const { one } = window, { hero, input } = one.game;
  // M1's cable runs level at 249 m, without sway. The top surface of the
  // opening car is 2.9 m above its floor, including at the home station.
  const roof = 249 + 2.9, start = { ...hero.pos }, from = performance.now(), began = input.now;
  const log = window.deckHour = {
    start, roof, wall: 0, game: 0, samples: 0, keys: 0, hidden: 0, ungrounded: 0,
    offCar: 0, lost: 0, low: Infinity, high: -Infinity, motion: 0, stalls: 0,
  };
  addEventListener('keydown', () => { log.keys++; }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) log.hidden++; });
  function take() {
    const { x, y, z } = hero.pos, gap = y - roof;
    const wall = (performance.now() - from) / 1000;
    if (wall - log.wall > 5) log.stalls++;
    log.wall = wall;
    log.game = input.now - began;
    log.samples++;
    if (!hero.grounded) log.ungrounded++;
    if (!one.game.aboard?.()) log.offCar++;
    if (!one.words.talking || one.visit.file.mine.live.get('beat')?.at.m1 !== 'both-hands' || hero.dead) log.lost++;
    log.low = Math.min(log.low, gap);
    log.high = Math.max(log.high, gap);
    log.motion = Math.max(log.motion, Math.hypot(x - start.x, y - start.y, z - start.z));
    log.end = { x, y, z };
    requestAnimationFrame(take);
  }
  take();
}

async function hold(w) {
  if (!process.env.REAL || process.env.WEBGPU) throw Error('Use REAL=1 on the drawless page');
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > 3600) throw Error('Expected 1–3600 seconds');
  const folder = process.env.NINE_EVIDENCE;
  if (folder) mkdirSync(folder);
  if (!await reachDuel(w, brings[0])) return;
  await w.wait(1000);
  await w.p.evaluate(stand);
  const began = performance.now(), samples = [];
  let last, log;
  do {
    await w.wait(last ? 10000 : 1200);
    log = await w.p.evaluate(() => window.deckHour);
    samples.push(log);
    if (samples.length % 6 === 1) w.say('Idle', JSON.stringify(log));
    if (!Number.isFinite(log.game) || log.game <= (last?.game ?? 0) || log.lost || log.ungrounded ||
        log.offCar || log.keys || log.stalls || log.hidden || log.motion > .001) break;
    last = log;
  } while ((log.game < seconds || log.wall < seconds) && performance.now() - began < (seconds + 480) * 1000);
  const result = JSON.stringify({ full, seconds, samples });
  if (folder) writeFileSync(join(folder, 'idle.json'), result + '\n', { flag: 'wx' });
  w.say('End of wait', JSON.stringify(log));
  w.check(full ? 'One hour on both clocks' : 'Short diagnostic only', log.wall >= seconds && log.game >= seconds);
  w.check('No key, stalled page or hidden interval', !log.keys && !log.stalls && !log.hidden);
  w.check('Stayed in conversation on the car', !log.lost && !log.offCar && !log.ungrounded);
  w.check('Feet held within 1 mm above the roof', log.low >= .025 && log.high <= .035 && log.motion <= .001);
}

export default [[full ? 'Wait with Zhen for an hour' : 'Short roof diagnostic', 5100, hold]];
