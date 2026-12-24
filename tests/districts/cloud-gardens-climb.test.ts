// The gardeners' stair of Cloud Gardens, tried with the real body: on foot from the lane up into the garden and down again, and no leap takes him off it.
import { beforeAll, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { EDGES, FLIGHTS, LANDINGS, LANE, WICKET, climbSolids } from '../../src/districts/cloud-gardens/climb';
import { solidsOf } from '../../src/districts/cloud-gardens/shapes';
import { Y, type XZ } from '../../src/districts/cloud-gardens/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const slab = (x0: number, x1: number, z0: number, z1: number, top: number): Solid => ({ tone: 'floor', x: (x0 + x1) / 2, y: top - .3, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: .3, hz: (z1 - z0) / 2 });
/** the lane, and the garden's own slabs */
const city: readonly Solid[] = [slab(190, 205.4, -160, -110, LANE), slab(205.925, 235.4, -143.5, -116.3, Y)];
let place: Place;
beforeAll(async () => { place = new Place(await Physics.create(), { solids: [...city, ...climbSolids(), ...solidsOf().map((q): Solid => ({ ...q, tone: 'wall' }))], anchors: [], updrafts: [], labels: [], spawn: { x: 203, y: LANE, z: -145 } }); place.phys.step(); place.phys.refreshQueries(); }, 60_000);

const middle = (n: number, z: number): XZ => [(LANDINGS[n]!.x0 + LANDINGS[n]!.x1) / 2, z];
/** the way up: along each flight, across each landing, and through the wicket */
const UP: readonly XZ[] = [[FLIGHTS[0]!.x, FLIGHTS[0]!.from - .5], [FLIGHTS[0]!.x, WICKET.z0 + .6], middle(0, WICKET.z0 + .65), [FLIGHTS[1]!.x, WICKET.z0 + .5], [FLIGHTS[1]!.x, FLIGHTS[1]!.to - .55], [FLIGHTS[2]!.x, FLIGHTS[1]!.to - .55], [FLIGHTS[2]!.x, WICKET.z0 + .65], [WICKET.x, WICKET.z0 + .65], [208.3, -130]];
function walks(way: readonly XZ[], y: number): { x: number; y: number; z: number } {
  const [[x0, z0]] = way as [XZ], h = new Climber(place, { x: x0, y: y + .05, z: z0 }, 0), pad = new CodePad(); let t = 0;
  for (const [x, z] of way) {
    const until = t + 14; while (Math.hypot(h.pos.x - x, h.pos.z - z) > .32 && t < until) { const l = Math.hypot(x - h.pos.x, z - h.pos.z), d = [(x - h.pos.x) / l, (z - h.pos.z) / l] as const, look = { yaw: Math.atan2(d[0], d[1]) + Math.PI, pitch: 0 }; pad.now += M.tick; pad.world(d[0], d[1], look); h.tick(pad, look); place.phys.step(); t += M.tick; }
    expect(Math.hypot(h.pos.x - x, h.pos.z - z), `to ${x.toFixed(1)}, ${z.toFixed(1)}: he stands at ${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)}`).toBeLessThan(.4);
  }
  return h.pos;
}
it('on foot he comes from the lane up into the garden, and down again', () => { expect(walks([[202, -143], ...UP], LANE).y).toBeCloseTo(Y, 0); expect(walks([...UP].reverse(), Y).y).toBeCloseTo(LANE, 0); }, 60_000);
it('no leap takes him off the stair', () => {
  const away = { west: [-1, 0], east: [1, 0], north: [0, 1], south: [0, -1] } as const, over: string[] = [];
  for (const [[ax, az], [bx, bz], y0, y1, side] of EDGES) for (const k of [.12, .35, .6, .88]) for (const twice of [false, true]) {
    const out = away[side], y = y0 + (y1 - y0) * k, x = ax + (bx - ax) * k - out[0] * .55, z = az + (bz - az) * k - out[1] * .55, h = new Climber(place, { x, y: y + .08, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 };
    // (from the first flight's foot he may step down on to the lane)
    for (let t = 0, n = 0; t < 2.4; t += M.tick, n++) { pad.now += M.tick; if (n > 4) pad.world(out[0], out[1], look); if (n % 60 === 10 || (twice && n % 60 === 28)) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); h.tick(pad, look); place.phys.step(); if (h.pos.y < Math.min(y, y0, y1) - 1) break; }
    if (h.pos.y < Math.min(y0, y1) - 1 || (h.pos.x < 202.6 && y > LANE + 1) || h.pos.x > 206.6 && y < Y - 1) over.push(`${side} at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}${twice ? ', twice' : ''}: ${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)}`);
  }
  expect(over).toEqual([]);
}, 60_000);
// (24 December 2026: wedged under the steps at 203.2, -137.8, for 60 s and for good)
it('nobody is wedged under the lowest flight: he runs in there from every side and comes out again', () => {
  const stuck: string[] = [], runs = (h: Climber, dx: number, dz: number, secs: number): void => { const pad = new CodePad(), look = { yaw: Math.atan2(dx, dz) + Math.PI, pitch: 0 }; for (let t = 0, n = 0; t < secs; t += M.tick, n++) { pad.now += M.tick; pad.world(dx, dz, look); if (n === 8) pad.press('dodge'); if (n === 14) pad.release('dodge'); h.tick(pad, look); place.phys.step(); } };
  for (const [x, z, dx, dz] of [[203.55, -133.4, 0, -1], [203.2, -133.4, 0, -1], [203.9, -133.6, 0, -1], [203.4, -133.6, -.2, -.98], [201.6, -136.5, 1, 0], [201.6, -138, 1, 0], [201.6, -135.2, .7, -.71]] as const) {
    const h = new Climber(place, { x, y: LANE + .05, z }, 0); runs(h, dx, dz, 2.5); const was = { ...h.pos }; if (h.pos.y > LANE + .5) continue; runs(h, -.77, -.64, 1); runs(h, -dx, -dz, 1.5); if (Math.hypot(h.pos.x - was.x, h.pos.z - was.z) < 2) stuck.push(`from ${x}, ${z}: ${JSON.stringify(h.pos)}`);
  }
  expect(stuck).toEqual([]);
}, 60_000);
// (24 December 2026: by the arrow up the uppermost flight he went over its low rail at 202.6, 407.3, -138.3 and fell 12 m)
// (`roams`: as in the free city, where nothing unseen holds him. In a dash down he passed over the rail)
it.each([['in a mission', false], ['roaming', true]] as const)('running along a rail, up or down, straight or in a dodge, he stays on the flight, %s', (_, roams) => {
  const over: string[] = [];
  for (const [i, { x, from, to, y0, y1 }] of FLIGHTS.entries()) for (const up of [true, false]) for (const side of [-1, 1]) for (const lean of [.3, 1.3]) for (const dodge of ['', 'running'] as const) {
    const a = up ? from : to, dz = Math.sign(to - from) * (up ? 1 : -1), l = Math.hypot(lean, 1), dx = side * lean / l, look = { yaw: Math.atan2(dx, dz / l) + Math.PI, pitch: 0 }, h = new Climber(place, { x, y: (up ? y0 : y1) + .06, z: a + dz * .3 }, 0), pad = new CodePad(); h.roams = roams;
    for (let t = 0, n = 0; t < 2.2; t += M.tick, n++) { pad.now += M.tick; pad.world(dx, dz / l, look); if (dodge && n === 12) pad.press('dodge'); h.tick(pad, look); place.phys.step(); const k = (h.pos.z - from) / (to - from); if (k < 0 || k > 1) break; if (Math.abs(h.pos.x - x) > .75) { over.push(`flight ${i} ${up ? 'up' : 'down'}, side ${side}, lean ${lean}${dodge && `, ${dodge}`}: ${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)}`); break; } }
  }
  // (and as he did it: from the landing to the inner side, and slantwise over)
  for (const [x, z] of [[203.8, -139.2], [203.6, -139.5], [203.9, -138.6]] as const) for (const dz of [.4, .75, 1.2]) for (const run of [false, true]) {
    const l = Math.hypot(1.2, dz), h = new Climber(place, { x, y: LANE + (Y - LANE) * 2 / 3 + (z + 139.7) / 9.2 * 5.67 + .06, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(-1.2, dz) + Math.PI, pitch: 0 }; h.roams = roams;
    for (let t = 0, n = 0; t < 2; t += M.tick, n++) { pad.now += M.tick; pad.world(-1.2 / l, dz / l, look); if (run && n === 1) pad.press('dodge'); h.tick(pad, look); place.phys.step(); if (h.pos.x < 202.75) { over.push(`from ${x}, ${z} by ${dz}${run ? ', running' : ''}: ${h.pos.x.toFixed(1)}, ${h.pos.y.toFixed(1)}, ${h.pos.z.toFixed(1)}`); break; } }
  }
  expect(over).toEqual([]);
}, 60_000);
