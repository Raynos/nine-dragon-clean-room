// Nobody leaves Sparrow Town's street over a railing by a jump: tried with the real body on the street's own solids, running, with one leap and with two, at
// every metre of every railing over the drop, straight and aslant.
import { beforeAll, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { DROPS } from '../../src/districts/sparrow-town/rails';
import { footing } from '../../src/districts/sparrow-town/way-down';
import { shapes } from '../../src/districts/sparrow-town/shapes';
import { BACK, CLOSE, FLOOR, HALF, LEAN, LONG, spot } from '../../src/districts/sparrow-town/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const RAD = Math.PI / 180, lies = { x: 0, y: Math.sin(LEAN * RAD / 2), z: 0, w: Math.cos(LEAN * RAD / 2) };
/** in the street's own metres: from s0 to s1 along it, q0 to q1 out, y0 to y1 up */
const box = (tone: Solid['tone'], s0: number, s1: number, y0: number, y1: number, q0: number, q1: number): Solid => { const [x, y, z] = spot((s0 + s1) / 2, (q0 + q1) / 2, (y0 + y1) / 2); return { tone, x, y, z, hx: (q1 - q0) / 2, hy: (y1 - y0) / 2, hz: (s1 - s0) / 2, rot: lies }; };
/** the city's own: the street's slab, the homes behind it, the steps in the north with their railings and the street they come from */
const city: Solid[] = [
  box('floor', 0, LONG, -.6, 0, BACK, HALF), box('wall', 0, LONG, 0, 9, BACK - 1, BACK), box('wall', -.4, 8.2, 0, 9, BACK, CLOSE), box('wall', 33.5, LONG + 2, 0, 9, BACK, CLOSE), box('floor', -4.6, -3.2, .5, 1.12, .8, 2.86), box('floor', -24, -4.6, .5, 1, -10, 14), ...[0, 1, 2, 3].map((i) => box('floor', -3.2 + i * .8, -2.4 + i * .8, -.3, 1 - i * .25, .8, 2.86)),
  ...[.83, 2.83].map((q) => box('wall', -4.2, 0, .1, 2, q - .05, q + .05)),
];
const TRIES = DROPS.flatMap((d) => { const n = Math.max(1, Math.round(d.long)), t = d.to * RAD, cross = Math.abs(Math.sin((d.to - LEAN) * RAD)) > .5; return Array.from({ length: n }, (_, i) => (i + .5) / n * d.long - d.long / 2).flatMap((o) => [-35, 0, 35].map((a) => ({ id: d.id, s: d.s + (cross ? o : 0), q: d.q + (cross ? 0 : o), to: t, way: t + a * RAD }))); });
const places: Place[] = [];
beforeAll(async () => { const mine = shapes({ phone: false }).ground!.solids as Solid[]; for (const own of [false, true]) { const p = new Place(await Physics.create(), { solids: [...city, ...mine.filter((q) => own || !q.edge)], anchors: [], updrafts: [], labels: [], spawn: { x: 190, y: FLOOR, z: 200 } }); p.phys.step(); p.phys.refreshQueries(); places.push(p); } }, 60_000);
/** he is on the steel stair, which begins at an open piece of the rail: whoever runs down it has not gone over. (By his hands at the rail's top his feet hang two thirds of a metre under its floor) */
const [ox, , oz] = spot(0, 0), [sx, , sz] = spot(1, 0), [qx, , qz] = spot(0, 1), onStair = ({ x, y, z }: { x: number; y: number; z: number }): boolean => { const a = x - ox, b = z - oz, f = footing(a * (sx - ox) + b * (sz - oz), a * (qx - ox) + b * (qz - oz)); return f !== null && y > FLOOR + f - 1; };
/** how low he comes, running and jumping once or `twice` */
function low(place: Place, t: (typeof TRIES)[number], twice: boolean): number {
  const steps = t.id.startsWith('steps'), back = steps ? 1 : t.id === 'foot of the steps' ? 1.2 : 2, [x, , z] = spot(t.s, t.q), out = [Math.sin(t.way), Math.cos(t.way)] as const;
  const h = new Climber(place, { x: x - Math.sin(t.to) * back, y: FLOOR + (steps || t.id === 'foot of the steps' ? 1.2 : .05), z: z - Math.cos(t.to) * back }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 }; let least = FLOOR;
  for (let s = 0, n = 0; s < 2.4; s += M.tick, n++) { pad.now += M.tick; if (n > 10) pad.world(out[0], out[1], look); if (n % 60 === 16 || (twice && n % 60 === 34)) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); place.phys.step(); if (!onStair(h.pos)) least = Math.min(least, h.pos.y); if (h.pos.y < FLOOR - 7) break; }
  return least;
}
it('a leap at a railing does not take him over it, and without the edges it does', () => {
  const over = (p: Place): string[] => TRIES.flatMap((t) => [false, true].filter((twice) => low(p, t, twice) < FLOOR - 1).map((twice) => `${t.id}: s ${t.s.toFixed(1)}, q ${t.q.toFixed(1)}, way ${Math.round(t.way / RAD)}${twice ? ', twice' : ''}`));
  const free = over(places[0]!); console.log(TRIES.length * 2, 'tries; over without the edges:', free.length, [...new Set(free.map((q) => q.split(':')[0]))].join(', '));
  const held = over(places[1]!); expect(held, held.join('\n')).toEqual([]); expect(free.length).toBeGreaterThan(20);
}, 170_000);

it('lets him out through the open rail, down the steps and in by the flap, on foot', () => {
  const p = places[1]!, [x, , z] = spot(2.05, 1), h = new Climber(p, { x, y: FLOOR + .05, z }, 0), pad = new CodePad(), at = (): [number, number] => { const a = h.pos.x - ox, b = h.pos.z - oz; return [a * (sx - ox) + b * (sz - oz), a * (qx - ox) + b * (qz - oz)]; };
  for (const [s, q, y] of [[2.05, 3.4, 0], [10.9, 3.6, -6], [10.4, 5.4, -6], [9.5, 5.6, -6], [9.5, 8.6, -6]] as const) {
    for (let t = 0, n = 0; t < 6; t += M.tick, n++) { const [a, b] = at(); if (Math.hypot(a - s, b - q) < .3) break; const [X, , Z] = spot(s, q), dx = X - h.pos.x, dz = Z - h.pos.z, d = Math.hypot(dx, dz), look = { yaw: Math.atan2(dx, dz) + Math.PI, pitch: 0 }; pad.now += M.tick; pad.world(dx / d, dz / d, look); h.tick(pad, look); p.phys.step(); }
    const [a, b] = at(); expect([Math.hypot(a - s, b - q) < .35, Math.abs(h.pos.y - FLOOR - y) < .3], `to ${s}, ${q}: he is at ${a.toFixed(1)}, ${b.toFixed(1)}, ${(h.pos.y - FLOOR).toFixed(1)}`).toEqual([true, true]);
  }
}, 30_000);
it('holds him on the steel stair down to the gantry, on every step and on both landings, whichever way he leaps', () => {
  const p = places[1]!, fell: string[] = []; let on = 0;
  for (const [s, q] of [[1.7, 3.4], [2.3, 3.6], ...Array.from({ length: 8 }, (_, i) => [3.1 + i * .9, 3.55]), [10.9, 3.6], [9.2, 5.6], [10.9, 5.6]] as const) for (let k = 0; k < 8; k++) {
    // (at the head of the steps the street is on one side, and there he may go; at the flap her deck is)
    const f = footing(s, q)!, way = (LEAN + k * 45) * RAD, [x, , z] = spot(s, q), h = new Climber(p, { x, y: FLOOR + f + .05, z }, 0), pad = new CodePad(), look = { yaw: way + Math.PI, pitch: 0 }; let least = 0; on++;
    for (let t = 0, n = 0; t < 1.8; t += M.tick, n++) { pad.now += M.tick; if (n > 10) pad.world(Math.sin(way), Math.cos(way), look); if (n % 40 === 16) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); p.phys.step(); least = Math.min(least, h.pos.y - FLOOR); }
    if (least < -6.4) fell.push(`from ${s.toFixed(1)}, ${q} towards ${k * 45}: ${least.toFixed(1)}`);
  }
  expect(on).toBeGreaterThan(90); expect(fell, fell.join('\n')).toEqual([]);
}, 60_000);
