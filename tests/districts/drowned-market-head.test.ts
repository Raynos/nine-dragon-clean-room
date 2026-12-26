// At the head of the wall stair, between the rails of the platform and those of the first flight, 0.9 m stood open 11 m over the next floor: on 25 December 2026 two walks on their way to The Foundry ran out
// there. With his real body in the real city: nobody gets out there any more, and the flight is free down and up.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { columns, OPEN, standing } from '../../src/zone/city/bake';
import { Bot } from '../bot';

const DIR = '.vite/films', film = existsSync(DIR) ? readdirSync(DIR).find((f) => f.startsWith(`${now.city}-`) && f.endsWith('.city.gz')) : undefined;
type At = readonly [x: number, z: number];
/** along the platform, on to the flight, and down it as far as the second landing */
const FLOOR = 103.15, FLIGHT: readonly At[] = [[192, 145.5], [195.6, 147], [196.1, 150], [196.5, 153], [196.9, 155.6], [197.3, 158]];
describe.skipIf(!film)('the head of the wall stair', () => {
  let place: Place;
  beforeAll(async () => {
    const want = columns([{ min: { x: 185, y: 80, z: 135 }, max: { x: 205, y: 104, z: 172 } }]), phys = await standing(JSON.parse(gunzipSync(readFileSync(`${DIR}/${film}`)).toString()), OPEN.filter((c) => want.some((w) => w.i === c.i && w.k === c.k)));
    place = new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn: { x: 190, y: FLOOR, z: 146 } });
  }, 400_000);
  /** from there at a run through these places, for so many s: how low he came, and how many he didn't reach */
  const goes = ([x, z]: At, to: readonly At[], secs: number): { low: number; left: number } => {
    const bot = new Bot(place, { x, y: FLOOR, z }), { hero } = bot; let i = 0, low = hero.pos.y;
    for (let t = 0; t < secs && i < to.length; t += M.tick) { const dx = to[i]![0] - hero.pos.x, dz = to[i]![1] - hero.pos.z; if (Math.hypot(dx, dz) < 0.35) { i++; continue; } bot.look.yaw = Math.atan2(-dx, -dz); bot.pad.push(0, 1); bot.tick(); low = Math.min(low, hero.pos.y); }
    bot.remove(); return { low, left: to.length - i };
  };
  it('lets nobody run out between its rails, on either side', () => {
    const fell: string[] = [];
    for (const x of [193, 194.2, 195, 195.8]) for (const z of [146, 146.8, 147.6]) for (const tz of [147.4, 148.2, 149, 149.8, 150.2]) for (const tx of [193.5, 198.5]) { const { low } = goes([x, z], [[tx, tz]], 1.6); if (low < FLOOR - 2) fell.push(`from ${x}, ${z} towards ${tx}, ${tz}: down to ${low.toFixed(1)}`); }
    expect(fell).toEqual([]);
  }, 300_000);
  it('leaves the flight free, down and up', () => {
    for (const way of [FLIGHT, [...FLIGHT].reverse()]) { const { low, left } = goes(way[0]!, way.slice(1), 12); expect(left).toBe(0); expect(low).toBeGreaterThan(FLOOR - 0.5); }
  });
});
