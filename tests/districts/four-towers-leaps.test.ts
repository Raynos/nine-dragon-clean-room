// Nobody leaps off Tower Road or its terrace: he runs at every stretch of the railing with the game's own body, and jumps once or twice. The city is not there, only what the
// district sets: a floor under road and terrace, which goes on behind the railing for a foot as the city's slabs do.
import * as THREE from 'three/webgpu';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { shapes as walk } from '../../src/districts/linen-walk/shapes';
import { starts } from '../../src/districts/linen-walk/site';
import { SILL } from '../../src/districts/four-towers/court';
import { ROAD, ROCK, TERRACE, Y, edge, onTerrace } from '../../src/districts/four-towers/plan';
import { railRuns } from '../../src/districts/four-towers/road';
import { edges, solidsOf, stops } from '../../src/districts/four-towers/shapes';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import type { Running, Zone } from '../../src/zone/open';
import { gantry, spindle } from '../../src/zone/public/tower';
import { SaveShelf } from '../v3/saves/shelf';

let held: Place, bare: Place;
const installed: Running[] = [];
const flat = (x: number, y: number, z: number, hx: number, hz: number, yaw = 0): Solid => stops({ x, y: y - .5, z, hx, hy: .5, hz, yaw });
beforeAll(async () => {
  const floor: Solid[] = []; for (let z: number = ROAD.from; z < ROAD.to; z += 2) { const west = edge(z + 1) - .65; floor.push(flat((west + 142) / 2, Y, z + 1, (142 - west) / 2, 1)); }
  floor.push(flat((142 + SILL.x1) / 2, Y, -105, (SILL.x1 - 142) / 2, 2)); const [x, z] = onTerrace(1.2, 0); floor.push(flat(x, ROCK, z, 6.2, 3.34, TERRACE.turn * Math.PI / 180));
  const made = async (all: Solid[]): Promise<Place> => { const p = new Place(await Physics.create(), { solids: all, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }); p.phys.step(); p.phys.refreshQueries(); return p; };
  const own = solidsOf().filter((b) => b.y < 340).map(stops);
  const additions = walk({ phone: false }).ground.solids;
  const base = [...floor, ...own, ...additions.filter(b => !b.edge)];
  held = await made([...base, ...edges(), ...additions.filter(b => b.edge)]);
  bare = await made(base);
  // Include the real boarding stair, gate and car in both worlds. A bare
  // world has all the same supports and lacks only the one-way guards.
  for (const { phys } of [held, bare]) {
    const hero = { pos: { ...spindle, y: 330.15, x: 132 } };
    const game = { hero, rides: new Rides(phys, []), scene: new THREE.Scene(), fight: { phys }, sound() {} };
    const part = gantry({ game, fight: game.fight, offers() {}, visit: new SaveShelf().visit() } as unknown as Zone);
    installed.push(part);
    part.tick?.(M.tick); phys.step(); phys.refreshQueries();
  }
});
afterAll(() => {
  for (const q of installed) q.end?.();
  held?.phys.world.free();
  bare?.phys.world.free();
});
/** Above the old rim only three crossing decks give a way on. Every
 * tick past it must have real footing overhead from the road and close
 * under the hero. A missing deck or a leap off the far side still fails. */
function supported(p: Place, x: number, z: number, at: { x: number; y: number; z: number }): boolean {
  if (p !== held || Math.abs(x - 128.15) > .46 ||
    !(Math.abs(z - spindle.z) <= .94 || starts.some(centre => Math.abs(z - centre) <= 1.275))) return false;
  const h = p.phys.below(at.x, at.y + .32, at.z, 5.86);
  return !!h && h.ny > .7 && at.y + .32 - h.t >= Y + .84;
}
/** how far he gets past an unsupported edge, and how far he ran at all */
function leap(place: Place, x: number, z: number, foot: number, ox: number, oz: number, run: number, twice: boolean, /** in the free city, where nothing unseen holds him: he dashes instead of leaping */ roams = false): { over: number; ran: number } {
  const from = { x: x - ox * run, y: foot + 1, z: z - oz * run }, down = place.phys.cast(from.x, from.y + .6, from.z, 0, -1, 0, 3)?.t ?? 1; from.y += .65 - down;
  const h = new Climber(place, { ...from }, 0), pad = new CodePad(), look = { yaw: Math.atan2(ox, oz) + Math.PI, pitch: 0 }, key = roams ? 'dodge' : 'jump'; h.roams = roams; let over = -9, ran = 0;
  for (let t = 0, n = 0; t < 2.4; t += M.tick, n++) {
    pad.now += M.tick;
    if (n > 10) pad.world(ox, oz, look);
    if (n % 60 === 16 || (twice && n % 60 === 34)) pad.press(key);
    else if (n % 5 === 0) pad.release(key);
    h.tick(pad, look); place.phys.step();
    const by = (h.pos.x - x) * ox + (h.pos.z - z) * oz;
    if (by > over && (by <= .35 || !supported(place, x, z, h.pos))) over = by;
    ran = Math.max(ran, Math.hypot(h.pos.x - from.x, h.pos.z - from.z));
  }
  return { over, ran };
}
/** every 2.5 m of every railing: where, and the way over it */
// (the two sides of the sill to the cliff's stair as well, which has its floor above. tests/zone/rails-hold.test.ts leaps there too, in the city)
const places = edges().flatMap((e, i) => { const yaw = 2 * Math.atan2(e.rot!.y, e.rot!.w), long = e.hx * 2 - .2, n = Math.max(1, Math.round(long / 2.5)); return Array.from({ length: n }, (_, k) => { const q = ((k + .5) / n - .5) * long; return { x: e.x + Math.cos(yaw) * q, z: e.z - Math.sin(yaw) * q, foot: e.y - e.hy - 1.12, ox: Math.sin(yaw) * e.edge!, oz: Math.cos(yaw) * e.edge!, run: long < 3.5 && i >= railRuns().length ? 1 : 1.9 }; }); });
test('he runs, and no leap takes him over a railing', () => {
  expect(places.length).toBeGreaterThan(55); const over: string[] = []; let still = 0;
  for (const p of places) for (const twice of [false, true]) { const r = leap(held, p.x, p.z, p.foot, p.ox, p.oz, p.run, twice); if (r.ran < .3) still++; if (r.over > .35) over.push(`${p.x.toFixed(1)}, ${p.z.toFixed(1)}${twice ? ', two leaps' : ''}: ${r.over.toFixed(1)} m`); }
  // (a leap in which he never moved proves nothing: that is how one stretch was once passed as safe)
  expect(still, 'leaps in which he did not move').toBeLessThan(places.length * .12); expect(over).toEqual([]);
}, 120_000);
test('whoever roams does not get over a railing by running and dashing', () => {
  const over: string[] = []; for (const p of places) for (const twice of [false, true]) { const r = leap(held, p.x, p.z, p.foot, p.ox, p.oz, p.run, twice, true); if (r.over > .35) over.push(`${p.x.toFixed(1)}, ${p.z.toFixed(1)}${twice ? ', two dashes' : ''}: ${r.over.toFixed(1)} m`); } expect(over).toEqual([]);
}, 120_000);
test('without the edges he does get over: the leaps are real', () => { const gorge = places.filter((p) => p.x < 131 && p.z < -110 && p.ox < -.8); expect(gorge.filter((p) => leap(bare, p.x, p.z, p.foot, p.ox, p.oz, p.run, true).over > 1).length).toBeGreaterThan(gorge.length / 3); }, 120_000);
