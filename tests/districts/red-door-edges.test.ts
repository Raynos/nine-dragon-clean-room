// Nobody leaves Red Door's terrace, its lane or the south steps over the rail by a jump: tried with the real body at each rail, once and twice in the air.
import { beforeAll, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { onRoof, roofHomeSolids } from '../../src/districts/red-door/roof-homes';
import { TERRACE_PLAN, guards } from '../../src/districts/red-door/shapes';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const FOOT = 192, DEEP = 3.2;
/** where he runs at each: its middle, and which way the drop lies */
const RAILS = guards(TERRACE_PLAN).map((g) => { const yaw = 2 * Math.atan2(g.rot!.y, g.rot!.w); return { ...g, yaw, out: [-Math.sin(yaw), -Math.cos(yaw)] as const, foot: g.y - g.hy - 1.1 }; });
/** a rail as high as the city's, and paving on the near side of it that ends there */
const street: Solid[] = RAILS.flatMap(({ x, z, hx, rot, out, foot }): Solid[] => [
  { tone: 'wall', x, y: foot + 0.56, z, hx, hy: 0.56, hz: 0.07, rot }, { tone: 'floor', x: x - out[0] * DEEP / 2, y: foot - 0.25, z: z - out[1] * DEEP / 2, hx, hy: 0.25, hz: DEEP / 2, rot },
]);
const places: Place[] = [];
beforeAll(async () => { for (const own of [[], guards(TERRACE_PLAN)]) { const p = new Place(await Physics.create(), { solids: [...street, ...own], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: FOOT, z: 0 } }); p.phys.step(); p.phys.refreshQueries(); places.push(p); } }, 60_000);

/** how far he falls in two seconds, running at that rail and jumping `twice` or once */
function falls(place: Place, r: (typeof RAILS)[number], twice: boolean): number {
  const h = new Climber(place, { x: r.x - r.out[0] * 2.2, y: r.foot + 0.05, z: r.z - r.out[1] * 2.2 }, 0), pad = new CodePad(), look = { yaw: Math.atan2(r.out[0], r.out[1]) + Math.PI, pitch: 0 };
  for (let t = 0, n = 0; t < 2.4; t += M.tick, n++) {
    pad.now += M.tick; if (n > 10) pad.world(r.out[0], r.out[1], look); if (n % 60 === 16 || (twice && n % 60 === 34)) pad.press('jump'); else if (n % 5 === 0) pad.release('jump');
    h.tick(pad, look); place.phys.step(); if (h.pos.y < r.foot - 5) break;
  }
  return r.foot - h.pos.y;
}
it('a jump at a rail does not take him over it', () => {
  const long = RAILS.filter((r) => r.hx > 0.7); expect(long.length).toBeGreaterThan(10);
  const over = (place: Place): string[] => long.flatMap((r, i) => [false, true].filter((twice) => falls(place, r, twice) > 3).map((twice) => `rail ${i} at ${r.x.toFixed(1)}, ${r.z.toFixed(1)}${twice ? ', twice' : ''}`));
  // (and without the edge he does go over: the trial is worth something)
  expect(over(places[1]!)).toEqual([]); expect(over(places[0]!).length).toBeGreaterThan(5);
}, 60_000);
it('nobody walks through the rails of the gallery on the roof, and along it he comes to the door', async () => {
  const p = new Place(await Physics.create(), { solids: roofHomeSolids(), anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: FOOT, z: 0 } }); p.phys.step(); p.phys.refreshQueries();
  const walks = (from: readonly [number, number], to: readonly [number, number]): Climber => {
    const [x, y, z] = onRoof(...from, 3.05), [a, , b] = onRoof(...to), long = Math.hypot(a - x, b - z), out = [(a - x) / long, (b - z) / long] as const, h = new Climber(p, { x, y, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 };
    for (let t = 0; t < 1.5; t += M.tick) { pad.now += M.tick; if (Math.hypot(h.pos.x - x, h.pos.z - z) < long - .1) pad.world(out[0], out[1], look); else pad.world(0, 0, look); h.tick(pad, look); p.phys.step(); } return h;
  };
  const floor = onRoof(0, 0, 2.7)[1]; for (const [from, to] of [[[-5, -2.8], [-5, 1]], [[-7, -2.8], [-7, 1]], [[-6.5, -2.8], [-10, -2.8]], [[-4, -2.8], [-6.8, 1]]] as const) expect([to, walks(from, to).pos.y > floor]).toEqual([to, true]);
  const there = walks([-3.9, -2.8], [-6.4, -2.8]).pos, [x, , z] = onRoof(-6.4, -2.8); expect(Math.hypot(there.x - x, there.z - z)).toBeLessThan(.4);
}, 60_000);
