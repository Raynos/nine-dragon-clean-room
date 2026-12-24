// What the low bridge has of its own: paving in the arcade and on the deck, boards on the bridge, the steps down from the temple stair, two gates of bamboo for the paper wind wheels, and lamps on
// the city's stair up to The Well. The wheels themselves turn (wheels.ts).
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { GOLD, RED, WARM } from '../quarter';
import { ARCADE, BRIDGE, by, DECK, FROM, RING, ring, SLANT, stepAt, STEPS, TO, Y, type Frame } from './where';

const RAD = Math.PI / 180, SLAB: Paint = { scan: 'paving-slabs', tint: [.84, .8, .74], wet: .4, grime: .55 }, BOARDS: Paint = { scan: 'wood-planks', tint: [1, .74, .5], wet: .3, grime: .4 }, STONE: Paint = { scan: 'paving-granite', tint: [.8, .75, .68], wet: .5, grime: .6 }, SIDE: Paint = { scan: 'concrete-stained', tint: [.72, .64, .54], wet: .4, grime: .8 };
const BAMBOO: Paint = { scan: 'wood-planks', tint: [.95, .78, .42], wet: .3, grime: .4 }, IRON: Paint = { scan: 'metal-green', tint: [.35, .5, .45], wet: .8, grime: .6 }, GLASS: Paint = { scan: 'plain', tint: [1, .62, .26], glow: .5 };
const OVER: Frame = { at: [BRIDGE.x0, BRIDGE.z], turn: 0 };
/** The floors: in which measures, from corner to corner in them, and of what */
const FIELDS: readonly (readonly [f: Frame, x0: number, z0: number, x1: number, z1: number, paint: Paint])[] = [
  [ARCADE, -3.85, .55, 2.5, 7.4, SLAB], [ARCADE, -3.85, 7.4, 2.5, 14.76, SLAB], [ARCADE, -2.65, 14.76, 1.1, 18, BOARDS], [DECK, 1.2, -3.5, 8.25, 3.5, SLAB],
  [SLANT, -SLANT.long, -SLANT.half - .1, SLANT.long, SLANT.half + .1, BOARDS], [OVER, -.6, -BRIDGE.half - .1, BRIDGE.x1 - BRIDGE.x0, BRIDGE.half + .1, BOARDS],
];
const rot = (turn: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) });
const block = (f: Frame, x0: number, z0: number, x1: number, z1: number, low: number, high: number, tone: 'floor' | 'wall' = 'wall'): Solid => { const [x, z] = by(f, (x0 + x1) / 2, (z0 + z1) / 2); return { tone, x, y: (low + high) / 2, z, hx: (x1 - x0) / 2, hy: (high - low) / 2, hz: (z1 - z0) / 2, rot: rot(f.turn) }; };
const TREAD = (STEPS.z1 - STEPS.z0) / (STEPS.n - 1), TREADS = Array.from({ length: STEPS.n - 1 }, (_, i) => { const z = STEPS.z0 + TREAD * i; return { z, y: stepAt(z + TREAD / 2) }; });
/** the ring in slices, half a bay each */ const N = Math.round((FROM - TO) / 5.625), WIDE = (FROM - TO) / N, SLICES = Array.from({ length: N }, (_, i) => TO + WIDE * i);
export const floors = (): Solid[] => [
  ...FIELDS.map(([f, x0, z0, x1, z1]) => block(f, x0, z0, x1, z1, Y - .4, Y, 'floor')), ...TREADS.map(({ z, y }) => block(ARCADE, STEPS.x0, z - .03, STEPS.x1, z + TREAD, y - .3, y, 'floor')),
  ...SLICES.map((a) => { const deg = a + WIDE / 2, half = RING.wall * Math.tan(WIDE / 2 * RAD); return block({ at: ring(deg, 0), turn: deg }, -half, RING.edge, half, RING.wall, Y - .4, Y, 'floor'); }),
];
/** the gates of wheels over the bridge: x along it; and half their width and their height */ export const GATES = [-90, -51.8] as const, POLE = 2.75, HIGH = 4.2;
/** Where the breakers keep what they took: the back walls of their two alcoves, by the degrees of their middles, m from the tower's middle; the bars of bamboo there, by their height, and half as long */
export const LOOT = { at: [-185.7, -196.9], r: 46.3, bars: [1.5, 2.3, 3.1, 3.9, 4.7], half: 3.5 } as const;
export const solids = (): Solid[] => [
  // the steps' two sides, up to a hand's height
  block(ARCADE, STEPS.x0 - .16, STEPS.z0, STEPS.x0, STEPS.z0 + 1.3, Y - .1, STEPS.top + .9), block(ARCADE, STEPS.x0 - .16, STEPS.z0 + 1.3, STEPS.x0, STEPS.z1, Y - .1, Y + 1.5), block(ARCADE, STEPS.x1, 1, STEPS.x1 + .16, STEPS.z1, Y - .1, Y + 1.4),
  ...GATES.flatMap((x) => [-1, 1].map((e): Solid => ({ tone: 'wall', x, y: Y + HIGH / 2, z: BRIDGE.z + e * POLE, hx: .12, hy: HIGH / 2, hz: .12 }))),
];
function field(s: Shape, f: Frame, x0: number, z0: number, x1: number, z1: number, paint: Paint): void {
  s.at([f.at[0], Y, f.at[1]], f.turn, () => {
    const nx = Math.max(1, Math.round((x1 - x0) / 3)), nz = Math.max(1, Math.round((z1 - z0) / 3)), x = (k: number): number => x0 + (x1 - x0) * k / nx, z = (k: number): number => z0 + (z1 - z0) * k / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = [[x(i), 0, z(j + 1)], [x(i + 1), 0, z(j + 1)], [x(i + 1), 0, z(j)], [x(i), 0, z(j)]] as const; s.quad([...q[0]], [...q[1]], [...q[2]], [...q[3]], paint, { normal: [0, 1, 0], uv: q.map(([a, , b]) => [b, a] as const) }); }
    for (const [a, b, c, d] of [[x0, z0, x1, z0 + .1], [x0, z1 - .1, x1, z1], [x0, z0, x0 + .1, z1], [x1 - .1, z0, x1, z1]] as const) s.box([a, -.12, b], [c, .004, d], paint, { skip: 'y' });
  });
}
/** the city's stair up to The Well: degrees and height of the landings that get a lamp on a bracket */
const LANDINGS: readonly (readonly [deg: number, y: number])[] = [[135, 163.8], [112.5, 171], [90, 178.2], [56.2, 178.2], [33.7, 185.4], [11.2, 192.6], [0, 196.2], [-33.7, 196.2], [-56.2, 202.2], [-78.7, 208.2]];
/** a lantern of paper on a frame, and its light */
const lantern = (s: Shape, [x, y, z]: V3, power: number, reach: number): void => { s.box([x - .15, y - .22, z - .15], [x + .15, y + .22, z + .15], GLASS, { bevel: .04 }); s.box([x - .17, y + .22, z - .17], [x + .17, y + .27, z + .17], RED); s.lamp({ at: [x, y - .1, z], colour: WARM, power, reach, kind: 'lamp' }); };
export function own(b: Block): void {
  const s = b.walls; for (const q of FIELDS) field(s, ...q);
  // (the ring: four quads a slice, from its edge to its wall)
  for (const a of SLICES) for (const [r0, r1] of [[RING.edge, 36], [36, 39], [39, 43], [43, RING.wall]] as const) { const p = (deg: number, r: number): V3 => { const [x, z] = ring(deg, r); return [x, Y, z]; }, q = [p(a, r1), p(a + WIDE, r1), p(a + WIDE, r0), p(a, r0)] as const; s.quad(q[0], q[1], q[2], q[3], SLAB, { normal: [0, 1, 0], uv: q.map(([x, , z]) => [x, z] as const) }); }
  s.at([ARCADE.at[0], 0, ARCADE.at[1]], ARCADE.turn, () => {
    const { x0, x1, z0, z1, top, n } = STEPS, rise = (top - Y) / n; for (const { z, y } of TREADS) { s.box([x0, y - rise - .05, z - .03], [x1, y, z + TREAD], STONE, { bevel: .012 }); s.box([x0 + .05, Y - .3, z], [x1 - .05, y - rise, z + TREAD], SIDE, { skip: 'yY' }); }
    s.box([x0 - .16, Y - .1, z0], [x0, top + .9, z0 + 1.3], SIDE, { bevel: .02 }); s.box([x0 - .16, Y - .1, z0 + 1.3], [x0, Y + 1.5, z1], SIDE, { bevel: .02 }); s.box([x1, Y - .1, 1], [x1 + .16, Y + 1.4, z1], SIDE, { bevel: .02 });
    for (const [x, a, h] of [[x0 - .08, z0 + 1.3, Y + 1.5], [x1 + .08, 1, Y + 1.4]] as const) s.box([x - .11, h, a], [x + .11, h + .06, z1 + .04], RED, { bevel: .015 });
    // a lantern on the wall by the steps, and one in each bay of the arcade
    for (const z of [1, 7.4, 13.9]) { s.tube([[-3.8, Y + 3.7, z], [-3.3, Y + 3.72, z], [-3.3, Y + 3.4, z]], .02, IRON, 5); lantern(s, [-3.3, Y + 3.15, z], 30, 9); }
  });
  // the gates: two poles, two beams, cords between them on which the wheels hang (wheels.ts)
  for (const x of GATES) s.at([x, Y, BRIDGE.z], 90, () => {
    for (const e of [-1, 1]) { s.tube([[e * POLE, 0, 0], [e * POLE, HIGH, 0]], .085, BAMBOO, 9, true); for (const h of [.25, 2.3, 3.1]) s.tube([[e * POLE, h, 0], [e * POLE, h + .16, 0]], .1, RED, 9, true); }
    for (const h of [3, HIGH - .15]) s.tube([[-POLE - .45, h, 0], [0, h + .1, 0], [POLE + .45, h, 0]], .06, BAMBOO, 8, true); for (let k = -4; k <= 4; k++) s.tube([[k * .6, 3, 0], [k * .6, HIGH - .1, 0]], .012, GOLD, 4);
  });
  for (const deg of LOOT.at) { const [x, z] = ring(deg, LOOT.r); s.at([x, Y, z], deg + 180, () => {
    for (const h of LOOT.bars) s.tube([[-LOOT.half - .2, h, 0], [0, h + .03, 0], [LOOT.half + .2, h, 0]], .035, BAMBOO, 6, true); for (const e of [-1, 0, 1]) s.tube([[e * LOOT.half, 0, .02], [e * LOOT.half, 5.5, .02]], .055, BAMBOO, 7, true);
    for (const e of [-2.1, 2.1]) { s.tube([[e, 5.5, 0], [e, 5.75, .5], [e, 5.6, 1.1]], .025, IRON, 5); lantern(s, [e, 5.3, 1.1], 44, 11); }
  }); }
  for (const [deg, y] of LANDINGS) { const [x, z] = ring(deg, 33.3); s.at([x, y, z], deg + 180, () => { s.tube([[0, 0, 0], [0, 2.8, 0], [0, 3, .3], [0, 2.95, .7]], .03, IRON, 6, true); lantern(s, [0, 2.7, .7], 26, 11); }); }
}
