// What stands in the rain garden: the jars on their pebbles, the moss under the terraces where it drips, the raked sand, the gate of canes and the low lanterns. The drops are in drops.ts.
import type { Block } from '../../look/kit/block';
import type { Paint, Shape } from '../../look/parts/shape';
import { dyed, plain, turned, type RGB } from '../../look/things/make';
import { FLOOR, MID, R, THICK } from '../tea-terraces/plan';
import { GATE, JARS, LANTERNS, SAND, Y, type Jar } from './where';

const CANE: Paint = { scan: 'wood-planks', tint: [1.1, 1, .5], wet: .1, grime: .3 }, STONE: Paint = { scan: 'concrete-stained', tint: [.8, .82, .78], wet: .3, grime: .6 }, ROPE = dyed([.62, .52, .34]), MOSS = dyed([.16, .26, .1]);
const GLAZE: readonly RGB[] = [[.2, .13, .08], [.3, .2, .11], [.12, .2, .17], [.26, .15, .1], [.1, .14, .17], [.32, .24, .15], [.16, .22, .13]], PEBBLE: readonly RGB[] = [[.42, .42, .4], [.3, .31, .32], [.54, .51, .46]];
const dice = (a: number, b: number): number => { const v = Math.sin(a * 91.7 + b * 251.3) * 43758.5453; return v - Math.floor(v); };
/** the underside of the terrace over a place */
export function over(x: number, z: number): number { const r = Math.hypot(x - MID.x, z - MID.z), k = R.findIndex((q, i) => r <= q && r > (R[i + 1] ?? 0)); return FLOOR[Math.max(0, k)]! - THICK - .03; }
/** the plots of lawn lie so much over the earth; and where the water stands in a jar */ export const LAWN = .19, waterOf = (j: Jar): number => Y + LAWN + j.high * .9;

/** a pebble, flat and round */
const pebble = (s: Shape, x: number, y: number, z: number, r: number, n: number): void => turned(s, [x, y - r * .2, z], [[r * .8, 0], [r, r * .3], [r * .7, r * .62], [0, r * .74]], plain(PEBBLE[n % 3]!, { wet: .7 }), 7);
function jar(s: Shape, j: Jar, n: number): void {
  const { x, z, high: h, r } = j, y = Y + LAWN - .03, paint = plain(GLAZE[n % GLAZE.length]!, { wet: .75 });
  turned(s, [x, y, z], [[r * .56, 0], [r * .82, h * .22], [r * .98, h * .5], [r, h * .64], [r * .86, h * .84], [r * .76, h * .91], [r * .84, h * .97], [r * .82, h], [r * .7, h], [r * .66, h * .88]], paint, 22);
  turned(s, [x, y, z], [[r * 1.005, h * .6], [r * 1.03, h * .625], [r * 1.005, h * .65]], paint, 22); turned(s, [x, waterOf(j), z], [[r * .7, -.01], [0, 0]], plain([.05, .08, .09], { wet: 1 }), 18);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = r * .62 + .1 + .62 * Math.sqrt(i / 26); pebble(s, x + Math.sin(a) * q, y, z + Math.cos(a) * q, .07 + .07 * dice(n, i), n + i); }
  // where it comes from: a dark beard of moss under the terrace, longest where the drop hangs
  const top = over(x, z); turned(s, [x, top - .1, z], [[0, 0], [.5, .03], [.78, .12]], MOSS, 9); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .2 * Math.sqrt(i), long = .75 - .06 * i + .2 * dice(n, i + 40); s.tube([[x + Math.sin(a) * q, top, z + Math.cos(a) * q], [x + Math.sin(a) * q * .8, top - long, z + Math.cos(a) * q * .8]], .035, MOSS, 4); }
}
/** Rings raked into light sand, as if a drop had just fallen between the stones */
function sand(s: Shape): void {
  const line: [number, number][] = [[SAND.r + .06, 0], [SAND.r, .07]], N = 15; for (let i = 0; i < N; i++) { const r = SAND.r - .08 - i * (SAND.r - .2) / N; line.push([r, .09], [r - .09, .035]); } line.push([0, .06]); turned(s, [SAND.x, Y, SAND.z], line, plain([.8, .74, .62], { wet: .05 }), 40);
  for (const [dx, dz, r, h] of [[-.3, .2, .42, .8], [.55, -.2, .32, .42], [.2, .75, .24, .26]] as const) turned(s, [SAND.x + dx, Y + .03, SAND.z + dz], [[r, 0], [r * 1.05, h * .3], [r * .8, h * .7], [r * .45, h * .95], [0, h]], STONE, 8);
}
/** two canes, a third across, and a straw rope with paper on it, over the head of whoever comes in */
function gate(s: Shape): void {
  s.at([GATE.x, Y, GATE.z], GATE.turn, () => {
    for (const e of [-1, 1]) { s.tube([[e * GATE.half, -.1, 0], [e * GATE.half, 3.05, 0]], .06, CANE, 8); s.tube([[e * (GATE.half + .16), -.1, .05], [e * (GATE.half + .13), 2.1, .02]], .045, CANE, 7); } s.tube([[-GATE.half - .5, 2.86, 0], [0, 2.9, 0], [GATE.half + .5, 2.86, 0]], .05, CANE, 7);
    const at = (k: number): readonly [number, number, number] => [-GATE.half + 2 * GATE.half * k, 2.72 - .22 * Math.sin(Math.PI * k), .03]; s.tube(Array.from({ length: 9 }, (_, i) => at(i / 8)), .035, ROPE, 6); for (let i = 1; i < 6; i++) { const [x, y] = at(i / 6), p = dyed([.86, .84, .76]); for (const f of [0, 1]) { const a = [x - .05 + f * .03, y - .04 - f * .13, .05 + f * .015] as const, b = [a[0] + .1, a[1], a[2]] as const, c = [b[0], b[1] - .14, b[2]] as const, d = [a[0], a[1] - .14, a[2]] as const; s.quad([...d], [...c], [...b], [...a], p); s.quad([...a], [...b], [...c], [...d], p); } }
  });
}
const lantern = (s: Shape, x: number, z: number, n: number): void => s.at([x, Y, z], n * 31, () => {
  s.box([-.16, -.05, -.16], [.16, .08, .16], STONE, { bevel: .02 }); s.box([-.07, .08, -.07], [.07, .3, .07], STONE, { bevel: .01 }); s.box([-.15, .3, -.15], [.15, .35, .15], STONE, { bevel: .01 }); s.box([-.1, .35, -.1], [.1, .5, .1], plain([1, .74, .42], { glow: .45 }), { bevel: .01 });
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) s.box([a * .11 - .025, .35, c * .11 - .025], [a * .11 + .025, .5, c * .11 + .025], STONE); turned(s, [0, .5, 0], [[.24, 0], [.23, .05], [.1, .13], [.04, .17], [0, .2]], STONE, 6); s.lamp({ at: [0, .62, 0], colour: [1, .74, .45], power: 5, reach: 4.5, kind: 'lamp' });
});
export function garden(b: Block): void { const s = b.walls; JARS.forEach((j, i) => { jar(s, j, i); }); sand(s); gate(s); LANTERNS.forEach(([x, z], i) => { lantern(s, x, z, i); }); }
