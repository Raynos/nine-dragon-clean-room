// The high bridge from Tower Road (The Four Towers) to the White Wards: 100 m, straight, 80 m over the gorge. Its western half still belongs to the city (878defec, `high bridge E.0`);
// the eastern one is taken out (card.ts, `gone`) and laid anew here, so that at its end steps can go down to the road, .95 m lower.
//
// Everything is measured along it: s from the clinic's wall to the road, a across, + to the south. y 0 is the deck.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';

const RAD = Math.PI / 180;
export const TURN = 7.5, DECK = 331.04, ROAD = 330.09, FROM = [29.743, -143.916] as const;
const C = Math.cos(TURN * RAD), S = Math.sin(TURN * RAD);
export const on = (s: number, a: number, up = 0): V3 => [FROM[0] + C * s + S * a, DECK + up, FROM[1] - S * s + C * a];
/** m: half the deck, where the railing stands, how high it is, and so high over it he is held on foot */
export const HALF = 3, RAIL = 2.88, HIGH = 1.1, HOLDS = 8;
/** where the city's own half ends, where the deck ends, where the steps end, and the end of the walls beside them at the road's hedge */
export const JOIN = 61.79, END = 97.6, FOOT = 100.62, HEDGE = 101.4;
/** half the steps' width, and how thick the walls beside them are */
export const STEPS = { half: 1.4, wall: .3, n: 6 } as const;
/** Where it is wider, to look out: from, to, how far out, and on which side. The middle ones lie under the roof */
export const BAYS = [{ from: 25, to: 32, out: 5, side: -1 }, { from: 57, to: 66.4, out: 5, side: -1 }, { from: 57, to: 66.4, out: 5, side: 1 }] as const;
/** the roof over its middle, and there the paving changes from the clinic's tiles to the road's stone */
export const ROOF = { from: 55, to: 68.4, posts: [55.6, 59.7, 63.7, 67.8], half: 2.72, eaves: 3.05, top: 4.35 } as const, SEAM = 61.7;
/** the clinic's gate: the middle of its two posts */ export const PORTAL = 2.6;
type P = readonly [s: number, a: number];
/** the railing on one side, from place to place. In the west it begins in the clinic's wall, in the east it goes down with the steps */
export function rail(side: 1 | -1): P[] {
  const out: P[] = [[side < 0 ? -.45 : 1.4, side * RAIL]];
  for (const b of BAYS) if (b.side === side) out.push([b.from, side * RAIL], [b.from, side * (b.out - .12)], [b.to, side * (b.out - .12)], [b.to, side * RAIL]);
  const w = STEPS.half + STEPS.wall / 2; return [...out, [END - .15, side * RAIL], [END - .15, side * w], [HEDGE, side * w]];
}
export const SIDES = [-1, 1] as const;
export const stairs = (): { s0: number; s1: number; up: number }[] => Array.from({ length: STEPS.n }, (_, i) => { const deep = (FOOT - END) / STEPS.n; return { s0: END + i * deep, s1: END + (i + 1) * deep, up: (ROAD - DECK) * (i + 1) / STEPS.n }; });
/** what stands on it and is in the way: s, a, half long, half wide, high */
export const BENCHES = [[28.5, -4.35], [59.4, -4.3], [64, -4.3], [59.4, 4.3], [64, 4.3], [82, 2.3]] as const, TREES = [[77.5, -2.2], [77.5, 2.2], [86.5, -2.2], [86.5, 2.2], [94.6, -2.2], [94.6, 2.2]] as const, TREE = .5;
/** lamps on the railing's posts: s and side */
export const LAMPS = [[12, 1], [22, -1], [36, 1], [47, -1], [73, 1], [82, -1], [91, 1]] as const;

const spin = (deg: number): NonNullable<Solid['rot']> => { const t = deg * RAD / 2; return { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }; };
/** a box on it, from one corner to the other */
const box = (tone: Solid['tone'], s0: number, s1: number, y0: number, y1: number, a0: number, a1: number): Solid => { const [x, y, z] = on((s0 + s1) / 2, (a0 + a1) / 2, (y0 + y1) / 2); return { tone, x, y, z, hx: (s1 - s0) / 2, hy: (y1 - y0) / 2, hz: (a1 - a0) / 2, rot: spin(TURN) }; };
/** one straight piece of railing as a wall `thick` wide, from y0 to y1 */
const run = (p: P, q: P, y0: number, y1: number, thick: number, more: number): Solid & { turn: number } => { const [x, y, z] = on((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (y0 + y1) / 2), turn = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); return { tone: 'wall', x, y, z, hx: Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + more, hy: (y1 - y0) / 2, hz: thick / 2, rot: spin(TURN + turn / RAD), turn }; };
export function solids(): Solid[] {
  const out: Solid[] = [box('floor', JOIN, END, -6, 0, -HALF, HALF)];
  for (const b of BAYS) out.push(box('floor', b.from, b.to, -.4, 0, b.side < 0 ? -b.out : HALF - .1, b.side < 0 ? -HALF + .1 : b.out));
  for (const q of stairs()) out.push(box('floor', q.s0, q.s1, -1.6, q.up, -STEPS.half, STEPS.half)); out.push(box('floor', FOOT, HEDGE, -1.6, ROAD - DECK, -STEPS.half, STEPS.half));
  for (const side of SIDES) {
    const line = rail(side);
    line.slice(1).forEach((q, i) => {
      const p = line[i]!, low = p[0] >= END - .2 && q[0] > END; { const { turn: _, ...wall } = run(p, q, low ? -1.6 : -.1, HIGH, low ? STEPS.wall : .12, .05); out.push(wall); }
      // over it an unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`). The line runs from the west to the east, so the drop is always on the same side of it
      const { turn: _, ...over } = run(p, q, HIGH - .05, HIGH + HOLDS, .1, .08); out.push({ ...over, edge: side });
    });
    for (const s of ROOF.posts) out.push(box('wall', s - .11, s + .11, 0, ROOF.eaves, side * ROOF.half - .11, side * ROOF.half + .11));
    out.push(box('wall', PORTAL - .4, PORTAL + .4, 0, 4.2, Math.min(side * 2.35, side * 3), Math.max(side * 2.35, side * 3)));
  }
  for (const [s, a] of BENCHES) out.push(box('wall', s - .95, s + .95, 0, .5, a - .24, a + .24));
  for (const [s, a] of TREES) out.push(box('wall', s - TREE, s + TREE, 0, .62, a - TREE, a + TREE));
  return out;
}
