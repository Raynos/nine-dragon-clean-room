// The climb from the Black Streets to The Foundry, tried with the real body: from the city's top landing up the five flights under the lid, out through the hole in the Foundry's
// paving, and down again. The lid hangs low over the last flight: on GitHub he once stuck there, a step before the hole, and only on the way up.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { climbSolids, ROOM } from '../../src/districts/black-streets/climb';
import { type Flat, solidsOf } from '../../src/districts/foundry/shapes';
import { STAIR } from '../../src/districts/foundry/stair';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { CARDS } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';

type XZ = readonly [number, number];
const FOOT = 51, DECK = 65, was = STAIR.open, path = `.vite/films/${now.file.split('/').pop()!}`, here = existsSync(path); let place: Place;
const solid = (tone: Solid['tone']) => (b: Flat): Solid => ({ tone, x: b.x, y: b.y, z: b.z, hx: b.hx, hy: b.hy, hz: b.hz, rot: { x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) } });
beforeAll(async () => {
  if (!here) return; STAIR.open = true; const { floors, walls } = climbSolids(), card = CARDS.find((c) => c.id === 'black-streets')!, gone = card.gone;
  /* (the city makes room for the climb only once it is open) */ if (!ROOM.every((r) => gone?.includes(r))) Object.assign(card, { gone: [...(gone ?? []), ...ROOM] });
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); Object.assign(card, { gone });
  const city = (builtCity(file, places as never).geo.solids as Solid[]).filter((b) => b.x > -75 && b.x < -40 && b.z > 95 && b.z < 130 && b.y + b.hy > 46 && b.y - b.hy < 72);
  place = new Place(await Physics.create(), { solids: [...city, ...floors.map(solid('floor')), ...walls.map(solid('wall')), ...solidsOf().map(solid('wall'))], anchors: [], updrafts: [], labels: [], spawn: { x: -55, y: FOOT, z: 108.6 } }); place.phys.step(); place.phys.refreshQueries();
}, 120_000);
afterAll(() => { STAIR.open = was; });

/** the same corners as in tools/walks/black-climb.mjs */
const UP: readonly XZ[] = [[-54.55, 108.6], [-54.55, 115.8], [-56, 115.7], [-56.2, 112], [-62.3, 112.05], [-62.4, 114.5], [-56.7, 114.6], [-56.6, 109.6]];
function walks(way: readonly XZ[], y: number): { x: number; y: number; z: number } {
  const [[x0, z0]] = way as [XZ], h = new Climber(place, { x: x0, y: y + .05, z: z0 }, 0), pad = new CodePad(); let t = 0;
  for (const [x, z] of way) {
    const until = t + 12; while (Math.hypot(h.pos.x - x, h.pos.z - z) > .45 && t < until) { const l = Math.hypot(x - h.pos.x, z - h.pos.z), d = [(x - h.pos.x) / l, (z - h.pos.z) / l] as const, look = { yaw: Math.atan2(d[0], d[1]) + Math.PI, pitch: 0 }; pad.now += M.tick; pad.world(d[0], d[1], look); h.tick(pad, look); place.phys.step(); t += M.tick; }
    expect(Math.hypot(h.pos.x - x, h.pos.z - z), `to ${x}, ${z}: he stands at ${h.pos.x.toFixed(2)}, ${h.pos.y.toFixed(2)}, ${h.pos.z.toFixed(2)}`).toBeLessThan(.5);
  }
  return h.pos;
}
it.skipIf(!here)('he comes up on the deck of The Foundry on foot', () => { expect(walks(UP, FOOT).y).toBeCloseTo(DECK, 0); }, 60_000);
it.skipIf(!here)('and down again to the city\'s landing', () => { expect(walks([...UP].reverse(), DECK).y).toBeCloseTo(FOOT, 0); }, 60_000);
it.skipIf(!here)('on the last flight, close under the lid, he sticks nowhere, however he comes', () => {
  const stuck: string[] = []; for (const z0 of [114.2, 114.35, 114.5, 114.65, 114.8]) for (const x0 of [-62.4, -62.1, -60.5]) for (const zt of [114.3, 114.6]) {
    const h = new Climber(place, { x: x0, y: x0 < -61.7 ? 59.8 : 60.8, z: z0 }, Math.PI / 2), pad = new CodePad(); let t = 0;
    while (Math.hypot(h.pos.x + 56.7, h.pos.z - zt) > .45 && t < 5) { const l = Math.hypot(-56.7 - h.pos.x, zt - h.pos.z), d = [(-56.7 - h.pos.x) / l, (zt - h.pos.z) / l] as const, look = { yaw: Math.atan2(d[0], d[1]) + Math.PI, pitch: 0 }; pad.now += M.tick; pad.world(d[0], d[1], look); h.tick(pad, look); place.phys.step(); t += M.tick; }
    if (t >= 5) stuck.push(`${x0}, ${z0} to ${zt}: ${h.pos.x.toFixed(2)}, ${h.pos.y.toFixed(2)}, ${h.pos.z.toFixed(2)}`);
  }
  expect(stuck).toEqual([]);
}, 60_000);
