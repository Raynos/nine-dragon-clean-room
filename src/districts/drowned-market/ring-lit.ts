// The light and the trade on ring 1. Where five shuttered homes stand in a row it was nearly black: now what came up from below is sold there out of lit tanks, neon hangs over the shutters, lanterns on
// arms over the gallery; and both stairs up from the hall have lamps on their outer side. In the hall's metres (where.ts). None of it stands on the inner 4 m, or within 1.5 m of a door one can go in at.
import type { Set4 } from '../../look/hall/build';
import { P } from '../../look/hall/paints';
import { bigNeon, lanterns } from '../../look/doors/fronts';
import type { Lamp, Paint, V3 } from '../../look/parts/shape';
import { WARM } from '../../look/parts/parts';
import type { Puddle } from '../../look/water';
import { dyed, plain, type RGB } from '../../look/things/make';
import drum from './drum.json';
import { AT, RING, round, toCity } from './where';

const SEA: RGB = [.16, .85, 1], ROSE: RGB = [1, .16, .4], AMBER: RGB = [1, .5, .1], MOSS: RGB = [.25, 1, .45];
/** the tanks before the shutters: hall degrees of their middle. One pane each, out of the same picture as the counters' in the hall (tanks.ts) */
export const TANKS = [82.3, 73.4, 52.2, 40.4, -107.6] as const;
const TANK = { r: 29.75, half: .9, deep: .5, high: .85 } as const;
/** neon over a shutter: hall degrees, the word, its colour. Not over the five doors, which have their own */
const SIGNS: readonly (readonly [deg: number, word: string, hue: RGB, size: number])[] = [[84.4, '海鮮', SEA, .85], [73.1, '冰', ROSE, 1.05], [61.9, '酒', AMBER, 1.05], [50.6, '鮮', MOSS, 1.05], [39.4, '海鮮', ROSE, .85], [-84.4, '鮮', SEA, 1.05], [-106.9, '冰', MOSS, 1.05], [-28.1, '酒', ROSE, 1.05]];
/** the arms that hold the lanterns, on the piers between two homes: from which pier to which (one every 11.25 degrees) */
const RUNS = [[2, 8], [-10, -7], [-6, -2], [10, 14]] as const;
const ARM = { r: 28.5, up: 4.3 } as const, STEEL: Paint = P.iron;
const GOODS: readonly Paint[] = [dyed([.5, .5, .46], { wet: .6 }), dyed([.55, .14, .08], { wet: .6 }), dyed([.2, .32, .34], { wet: .6 })];

/** a tank on a wooden foot, its lamp under the lid; beside it two baskets with what isn't alive any more */
function tank(s: Set4, deg: number, n: number): void {
  const { shape } = s, [x, z] = round(deg, TANK.r), { half: w, deep: d, high: h } = TANK, a = ((deg + 180) * Math.PI) / 360;
  shape.at([x, RING.y, z], deg + 180, () => {
    shape.box([-w, 0, -d], [w, .14, d], P.planks, { bevel: .01 }); shape.box([-w, .14, -d], [w, h - .17, d - .04], P.black); shape.box([-w - .03, h - .17, -d], [w + .03, h, d + .03], { ...P.planks, tint: [.6, .4, .26], wet: .7 }, { bevel: .015 });
    for (const u of [-w, w]) shape.box([u - .05, .14, d - .08], [u + .05, h - .17, d + .04], STEEL, { bevel: .01 });
    for (const [i, u] of [-.5, .42].entries()) {
      shape.tube([[u, h, -.02], [u, h + .16, -.02]], .3, { ...P.wood, tint: [.9, .7, .42] }, 12);
      for (let k = 0; k < 7; k++) { const t = k * 2.4 + n, q = .06 + .03 * k; shape.tube([[u + Math.cos(t) * q - .11, h + .15 + (k % 3) * .025, Math.sin(t) * q], [u + Math.cos(t) * q + .11, h + .17 + (k % 3) * .025, Math.sin(t) * q + .05]], .035, GOODS[(n + i) % 3]!, 6, true); }
    }
    shape.lamp({ at: [0, .5, d + .5], colour: [.2, .95, .85], power: 9, reach: 5, kind: 'sign' });
    // (a bulb on a crook over the goods: whoever sells is seen by it)
    shape.tube([[w - .1, h, -d + .08], [w - .1, 2.05, -d + .08], [w - .3, 2.2, -.1], [.1, 2.15, .15]], .018, STEEL, 6); shape.tube([[.1, 1.98, .15], [.1, 2.12, .15]], .055, plain(WARM, { glow: .9 }), 9, true); shape.lamp({ at: [.1, 1.9, .3], colour: WARM, power: 16, reach: 7, kind: 'lamp' });
  });
  s.solids.push({ x, y: RING.y + .55, z, hx: w, hy: .55, hz: d, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, tone: 'wall' });
}
const armAt = (k: number): V3 => { const [x, z] = round(k * RING.bay, ARM.r); return [x, RING.y + ARM.up, z]; };
/** lamps on posts along the outer side of both stairs from the hall, at their foot and at every second landing */
function stairs({ shape }: Set4): void {
  const flights = (drum.flights as unknown as number[][]).filter((f) => f[1]! < RING.y - 2);
  for (const [i, f] of flights.entries()) {
    const foot = f[1]! < 1; if (i % 2 && !foot) continue; for (const [fx, y, fz] of foot ? [[f[0]!, f[1]!, f[2]!], [f[3]!, f[4]!, f[5]!]] as const : [[f[3]!, f[4]!, f[5]!]] as const) { const deg = (Math.atan2(fx, fz) * 180) / Math.PI, [x, z] = round(deg, 24.05), [ix, iz] = round(deg, 23.6);
    shape.tube([[x, y - .1, z], [x, y + 2.25, z], [ix, y + 2.4, iz]], .024, STEEL, 6); shape.tube([[ix, y + 2.26, iz], [ix, y + 2.4, iz]], .06, plain(WARM, { glow: .9 }), 9, true); shape.lamp({ at: [ix, y + 2.15, iz], colour: WARM, power: 17, reach: 9, kind: 'lamp' }); }
  }
}
export function lit(s: Set4): void {
  const { shape } = s, { y, front, bay } = RING;
  for (const [n, deg] of TANKS.entries()) tank(s, deg, n);
  for (const [n, [deg, word, hue, size]] of SIGNS.entries()) { const [x, z] = round(deg, front); shape.at([x, y + 2.95, z], deg + 180, () => { bigNeon(shape, word, { size, colour: hue, seed: 31 + n }); shape.lamp({ at: [0, .4, 1.6], colour: hue, power: 15, reach: 8, kind: 'sign' }); }); }
  for (const [n, [a, b]] of RUNS.entries()) for (let k = a; k <= b; k++) {
    const at = armAt(k), [px, pz] = round(k * bay, front); shape.tube([[px, at[1] + .1, pz], at], .026, STEEL, 6); shape.tube([[px, at[1] - .75, pz], [(px + at[0]) / 2, at[1] + .05, (pz + at[2]) / 2]], .016, STEEL, 5);
    if (k < b) lanterns(shape, at, armAt(k + 1), { seed: 11 + n * 5 + k, count: 5 });
    if ((k - a) % 2 === 1) shape.lamp({ at: [at[0], at[1] - .8, at[2]], colour: [1, .42, .16], power: 20, reach: 10, kind: 'lamp' });
  }
  stairs(s);
}
/** what lies on the gallery's boards since it dripped from above, in the city's metres: hall degrees, metres from the middle, half as long and half as wide */
const PLACES = [[87, 27.7, 2, .9], [80, 27.2, 2.4, 1.1], [74.5, 28.2, 1.7, .8], [69, 27.3, 2.4, 1.1], [60, 27.9, 2.2, 1], [51, 27.3, 2.3, 1], [44, 28, 1.7, .8], [37, 27.2, 2, .9], [-88, 27.5, 2.3, 1], [-79, 28, 1.8, .8], [-103, 27.6, 2.2, 1]] as const;
export const POOLS: readonly Puddle[] = PLACES.map(([deg, r, long, wide]) => { const [x, z] = round(deg, r), at = toCity(x, 0, z); return [at.x - AT.x, at.z - AT.z, long, wide, deg + 90] as const; });
/** and what of the light lies in them beside the district's own lamps: the lanterns, which light nothing themselves, and the neon as bright as it looks. As the lamps are told: from the hall's middle, turned as it lies in the city */
const lies = (at: V3, colour: RGB, power: number): Lamp => { const q = toCity(...at); return { at: [q.x - AT.x, q.y - AT.y, q.z - AT.z], colour, power, reach: 6, kind: 'sign' }; };
export const LIE: readonly Lamp[] = [
  ...RUNS.flatMap(([a, b]) => Array.from({ length: b - a }, (_, i) => { const p = armAt(a + i), q = armAt(a + i + 1); return lies([(p[0] + q[0]) / 2, p[1] - .6, (p[2] + q[2]) / 2], [1, .36, .12], 90); })),
  ...SIGNS.map(([deg, , hue]) => { const [x, z] = round(deg, RING.front - .5); return lies([x, RING.y + 3.6, z], hue, 200); }),
];
