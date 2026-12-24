// The shapes of the river's bank, for a worker (src/zone/city/shapes.ts): a trodden way of old slabs, some of them gone, a kerb at the water, an iron rail over the gorge and on the edge of
// the Foundry's deck, boards between the houses, the steps down from the workshop, and a lamp every twenty steps.
import type { Solid } from '../../core/place';
import { rail } from '../../look/parts/parts';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { plain } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { TALL, boards } from '../riverside/crossing';
import { shade } from '../station-road/road';
import { landing, landingSolids } from './landing';
import { BACKS, FENCES, KERB, LAMPS, LEDGE, LINE, RAIL, RISE, STEPS, UNDER, WIDE, Y, down, pairs, solids } from './plan';

const DEG = 180 / Math.PI, STONE: Paint = { scan: 'concrete-stained', tint: [.7, .66, .58], grime: .9, wet: .6 }, EARTH: Paint = { scan: 'concrete-dark', tint: [1.05, .88, .66], grime: .9, wet: .25 };
const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .4, .38], grime: .8, wet: .5 }, BLACK = plain([.01, .01, .01]);

/** the way: rows of three slabs across it, their ends uneven, one in nine gone; trodden earth beneath */
function way(wet: Shape): void {
  const r = dice(29), deep = .94; let left = 0, n = 0;
  for (const [[ax, az], [bx, bz]] of pairs(LINE)) {
    const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, at = (t: number, q: number, y: number): V3 => [ax + dx * t - dz * q, Y + y, az + dz * t + dx * q], h = WIDE / 2 + .25;
    wet.quad(at(-.12, h, .012), at(l + .12, h, .012), at(l + .12, -h, .012), at(-.12, -h, .012), EARTH, { normal: [0, 1, 0], uv: [[ax, az], [ax, az + l], [ax + 3.4, az + l], [ax + 3.4, az]] });
    for (; left < l - deep / 2; left += deep, n++) for (let k = 0; k < 3; k++) {
      if (r() < .11) continue; const w = WIDE / 3, side = -WIDE / 2 + k * w + (n % 2 ? .16 : -.12), q0 = side + .012 - (k ? 0 : r() * .22), q1 = side + w - (k === 2 ? -r() * .22 : 0), v = .72 + r() * .42;
      wet.quad(at(left, q1, .03), at(left + deep - .014, q1, .03), at(left + deep - .014, q0, .03), at(left, q0, .03), { scan: 'paving-granite', tint: [1.5 * v, 1.24 * v, .98 * v], wet: r() < .15 ? .85 : .15 + r() * .25, grime: .55 + r() * .4 }, { normal: [0, 1, 0], u0: r() * 4, v0: r() * 4 });
    }
    left -= l; if (left < 0) left = 0;
  }
}
function lamp(s: Shape, x: number, z: number, turn: number): void {
  s.at([x, Y, z], turn, () => { s.box([-.13, 0, -.13], [.13, .14, .13], STONE, { bevel: .02, skip: 'y' }); s.tube([[0, .1, 0], [0, 2.95, 0], [0, 3.16, .16], [0, 3.2, .72]], .034, IRON, 8); s.tube([[0, 3.2, .7], [0, 3.02, .7]], .012, BLACK, 4); shade(s, [0, 2.74, .7], 46, 10); });
}
export const bankSolids = (): Solid[] => [...solids(TALL), ...landingSolids(), ...LAMPS.map(([x, z]): Solid => ({ tone: 'wall', x, y: Y + 1.5, z, hx: .08, hy: 1.5, hz: .08 }))];
export const shapes: Shapes = () => {
  const s = new Shape(), wet = new Shape(), r = dice(61), up = (h: number) => ([x, z]: readonly [number, number]): V3 => [x, Y + h, z]; way(wet);
  for (const [[ax, az], [bx, bz]] of pairs(KERB)) { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.45)); s.at([ax, Y, az], Math.atan2(bx - ax, bz - az) * DEG, () => { for (let i = 0; i < n; i++) s.box([-.28, -.6, i * l / n + .01], [.28, .1 + r() * .06, (i + 1) * l / n - .01], STONE, { bevel: .03, skip: 'y' }); }); }
  rail(s, RAIL.map(up(0)), { paint: IRON, every: 1.7 }); rail(s, LEDGE.map(up(1)), { paint: IRON, every: 1.7 });
  for (const f of FENCES) boards(s, f, r); s.at([0, 1, 0], 0, () => { for (const f of pairs(BACKS)) boards(s, f, r); });
  const [fx, fz] = down(0); s.at([fx, Y, fz], STEPS.turn * DEG, () => { for (let i = 0; i < STEPS.n - 1; i++) s.box([-STEPS.half, -.05, i ? i * STEPS.run : -UNDER], [STEPS.half, (STEPS.n - 1 - i) * RISE, (i + 1) * STEPS.run + .02], STONE, { bevel: .02, skip: 'z' }); });
  for (const [x, z, turn] of LAMPS) lamp(s, x, z, turn); landing(s);
  return { look: { shapes: { 'the bank': s }, wet }, prints: [], lamps: s.lamps, solids: [], ground: { solids: bankSolids() } };
};
