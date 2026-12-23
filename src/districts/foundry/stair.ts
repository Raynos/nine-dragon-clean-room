// The stair that comes up through the street's floor from the Black Streets (src/districts/black-streets/climb.ts): the hole in our paving, its rim and railing.
// He steps out to the north, over the whole width; the three other sides are railed.
import type { Shape, V3 } from '../../look/parts/shape';
import { rail } from '../../look/parts/parts';
import type { Flat } from './shapes';
import { FLOOR, outOf, road } from './where';
import { BRICK, IRON, RUST, TIN } from './works';

/** Turned on in one commit with the other side's CLIMB, once both ends have been walked: until then the paving is whole */
export const STAIR: { open: boolean } = { open: false };
/** the hole, in the city's metres, as agreed with who builds the stair */
export const HOLE = { x: [-57.3, -55.9], z: [111.3, 115.4] } as const;
const [W, E] = HOLE.x, [N, S] = HOLE.z, RIM = .14, RAIL = 1.12;
/** along the street: where our paving is cut. (It runs a little aslant to the hole; the rim covers what is left over) */
export const CUT = { from: outOf((W + E) / 2, N).s, to: outOf((W + E) / 2, S).s } as const;
/** how far out from the middle the hole's west or east side lies at `s` */
const across = (s: number, x: number): number => { const r = road(s); return (x - r.x) / r.az; };
export const west = (s: number): number => across(s, W), east = (s: number): number => across(s, E);

/** Our floor round it. Thin, since a flight of the stair passes under it: nothing lower than 64.94 */
const LOW = -.09;
const box = (x0: number, x1: number, z0: number, z1: number, low: number, high: number): Flat => ({ x: (x0 + x1) / 2, y: FLOOR + (low + high) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (high - low) / 2, hz: (z1 - z0) / 2, yaw: 0 });
/** what bears him between these two places along the street, from `-wide` to `wide`; `flat` as in shapes.ts */
export function around(from: number, to: number, wide: number, flat: (s: number, q: number, along: number, out: number, low: number, high: number) => Flat): Flat[] {
  const out: Flat[] = [], n = Math.ceil((to - from) / .5), l = (to - from) / n; for (let i = 0; i < n; i++) {
    const m = from + (i + .5) * l, a = m - l / 2, b = m + l / 2, w = Math.min(west(a), west(b)), e = Math.max(east(a), east(b)), half = l / 2 + .07;
    if (b < CUT.from - .2 || a > CUT.to + .2) out.push(flat(m, 0, half, wide, LOW, -.03)); else out.push(flat(m, (w - wide) / 2, half, (w + wide) / 2, LOW, -.03), flat(m, (wide + e) / 2, half, (wide - e) / 2, LOW, -.03));
  }
  return [...out, /* the step out of it, and the floor south of it, square to the hole */ box(W, E, N - .9, N, LOW, -.03), box(W, E, S, S + .6, LOW, -.03)];
}
/** the railing on three sides, as the feet know it */
export const rails = (): Flat[] => [box(W - RIM, W, N, S + RIM, 0, RAIL), box(E, E + RIM, N, S + RIM, 0, RAIL), box(W - RIM, E + RIM, S, S + RIM, 0, RAIL)];
export function stairHead(s: Shape): void {
  s.at([0, FLOOR, 0], 0, () => {
    for (const [x0, x1, z0, z1] of [[W - RIM, W, N, S + RIM], [E, E + RIM, N, S + RIM], [W, E, S, S + RIM]] as const) s.box([x0, LOW, z0], [x1, .12, z1], BRICK, { bevel: .02 });
    s.box([W - RIM, LOW, N - RIM], [E + RIM, .008, N], IRON, { skip: 'y' });
  });
  const m = RIM / 2, y = FLOOR + .12, corner = (x: number, z: number): V3 => [x, y, z]; rail(s, [corner(W - m, N + .05), corner(W - m, S + m), corner(E + m, S + m), corner(E + m, N + .05)], { paint: RUST, high: RAIL - .12 });
  // a lamp on a post at the corner, low and caged, so that the hole is seen before one stands at it
  s.at([E + m, FLOOR, S + m], 0, () => { s.box([-.035, .1, -.035], [.035, 2.1, .035], IRON, { bevel: .01, skip: 'y' }); s.box([-.13, 2.32, -.13], [.13, 2.37, .13], TIN, { bevel: .015 }); s.box([-.075, 2.1, -.075], [.075, 2.32, .075], { scan: 'plain', tint: [1, .5, .16], glow: .55 }, { bevel: .02 }); s.lamp({ at: [-.7, 2, -.9], colour: [1, .45, .2], power: 46, reach: 9, kind: 'room' }); });
}
