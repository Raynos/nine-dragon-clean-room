// Nobody leaves Station Road, its street south, the bridge, the street north, the stair up to Tower Road or the walk round the tower's foot over a railing by a jump: tried with the real
// body at the railings, running, with one leap and with two. The gaps in the road's railing are meant, and stay open.
import { beforeAll, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { GAPS, solids as road } from '../../src/districts/station-road/edge';
import { EDGES as BRIDGE } from '../../src/districts/station-road-bridge/plan';
import { solids as stair } from '../../src/districts/station-road-north/climb';
import { EDGES as NORTH } from '../../src/districts/station-road-north/plan';
import { east, west } from '../../src/districts/station-road-south/shapes';
import { solids as walk } from '../../src/districts/tower-walk/plan';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const DEEP = 3.2, parts: Record<string, Solid[]> = { road: road(), south: [...west.solids(), ...east.solids()], bridge: Object.values(BRIDGE).flatMap((e) => e.solids()), north: NORTH.solids(), 'the stair': stair(), 'the walk': walk() };
const yawOf = (g: Solid): number => 2 * Math.atan2(g.rot!.y, g.rot!.w);
/** every third place where he runs at a railing: its middle, and which way the drop lies */
const RAILS = Object.entries(parts).flatMap(([part, all]) => all.filter((g) => g.edge && g.hx > .55).filter((_, i) => i % 3 === 0).map((g) => { const yaw = yawOf(g); return { ...g, part, out: [Math.sin(yaw) * g.edge!, Math.cos(yaw) * g.edge!] as const, foot: g.y - g.hy - 1.1 }; }));
/** each railing alone, 40 m from the next, with paving on its near side that ends there, and with or without what stands over it */
const spot = (i: number): readonly [number, number] => [(i % 12) * 40, Math.floor(i / 12) * 40], FOOT = 100;
const street = (own: boolean): Solid[] => RAILS.flatMap(({ hx, hy, rot, out, edge }, i): Solid[] => { const [x, z] = spot(i); return [
  { tone: 'wall', x, y: FOOT + .55, z, hx, hy: .55, hz: .06, rot }, { tone: 'floor', x: x - out[0] * DEEP / 2, y: FOOT - .25, z: z - out[1] * DEEP / 2, hx, hy: .25, hz: DEEP / 2, rot }, ...(own ? [{ tone: 'wall' as const, x, y: FOOT + 1.1 + hy, z, hx, hy, hz: .06, rot, edge }] : []),
]; });
const places: Place[] = [];
beforeAll(async () => { for (const own of [false, true]) { const p = new Place(await Physics.create(), { solids: street(own), anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: FOOT, z: 0 } }); p.phys.step(); p.phys.refreshQueries(); places.push(p); } }, 60_000);

/** how far he falls, running at that railing and jumping `twice` or once */
function falls(place: Place, i: number, twice: boolean): number {
  const r = RAILS[i]!, [x, z] = spot(i), h = new Climber(place, { x: x - r.out[0] * 2.4, y: FOOT + .05, z: z - r.out[1] * 2.4 }, 0), pad = new CodePad(), look = { yaw: Math.atan2(r.out[0], r.out[1]) + Math.PI, pitch: 0 };
  for (let t = 0, n = 0; t < 2.4; t += M.tick, n++) { pad.now += M.tick; if (n > 10) pad.world(r.out[0], r.out[1], look); if (n % 60 === 16 || (twice && n % 60 === 34)) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); place.phys.step(); if (h.pos.y < FOOT - 5) break; }
  return FOOT - h.pos.y;
}
it('a leap at a railing does not take him over it', () => {
  for (const part of Object.keys(parts)) expect(RAILS.filter((r) => r.part === part).length, part).toBeGreaterThan(1);
  const over = (place: Place): string[] => RAILS.flatMap((r, i) => [false, true].filter((twice) => falls(place, i, twice) > 3).map((twice) => `${r.part} at ${r.x.toFixed(1)}, ${r.z.toFixed(1)}${twice ? ', twice' : ''}`));
  // (and without the edge he does go over: the trial is worth something)
  expect(over(places[1]!)).toEqual([]); expect(over(places[0]!).length).toBeGreaterThan(20);
}, 60_000);
it('the edge stands wherever a railing does, looks the way of the drop, and leaves the meant gaps open', () => {
  for (const g of parts.road!.filter((q) => q.edge)) { expect(GAPS.every(([z, half]) => Math.abs(g.z - z) > half - .2), `gap at ${g.z.toFixed(1)}`).toBe(true); expect(Math.sin(yawOf(g)) * g.edge!, `at ${g.z.toFixed(1)}`).toBeLessThan(0); /* (the drop is in the west) */ }
  for (const g of parts['the walk']!.filter((q) => q.edge && q.hx > 2.4)) { const yaw = yawOf(g); expect((g.x - 120) * Math.sin(yaw) * g.edge! + (g.z - 140) * Math.cos(yaw) * g.edge!).toBeGreaterThan(0); }
});
