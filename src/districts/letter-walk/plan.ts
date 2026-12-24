// The letter walk: a terrace six metres wide round the north side of the New Tower's foot, from the platform before the west gate to the bridge
// before the east gate. People stand on it and wave up at the lit windows. It is measured by slices, as the maintenance walk in the south is
// (../tower-walk/plan.ts): in a slice, x runs along its face and z is how far one is out from the 45 m of the wall. One goes round towards -x.
import type { MovingName } from '../../look/catalogue/moving';
import type { Solid } from '../../core/place';
import { LETTERS, NORTH, TOWER } from '../new-tower/plan';
import { ABOVE, STANDS } from '../tower-stair/stands';
import { UP, frame, half, on } from '../tower-walk/plan';

export { UP, frame, half, on };
const RAD = Math.PI / 180;
/** The slices it goes round. In the first it begins at x = START, where the railing of the west gate's platform ends; of the last it has only the corner north of the east
 *  bridge, up to that bridge's own edge (z 132.3) */
export const FIRST = 16, LAST = 31, START = NORTH.start;
export const SLICES = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
/** m: how wide it is, how thick its slab, its railing, and how far in from the edge that and the lamps stand */
export const WIDE = 6, THICK = .3, RAIL = 1.1, EDGE = WIDE - .1, POSTS = WIDE - .42;
/** the rooms between the tower's feet that stand open: buns and tea, where letters are handed in, and paper and string */
export const [TEA, ROOM, PAPER] = LETTERS;
/** m: so far in the letter room goes, and where its counter stands (z from, to) */
export const DEEP = 4.6, COUNTER = [-2.5, -1.95] as const, TEA_AT = -.35;
/** half as wide as the bay between two feet is, so far out */
export const bay = (z: number): number => half(z) - 1.83;
/** the slice where along the wall stands what was never carried up */
export const YARD = 27;
/** what comes out of the art catalogue (src/look/catalogue/moving.ts): slice, the middle of its foot, and its turn from looking out over the drop */
export const THINGS: readonly (readonly [name: MovingName, n: number, x: number, z: number, turn: number])[] = [
  ['sheeted-wardrobe', YARD, 3.2, .88, 0], ['wrapped-bed', YARD, 1, .92, 0], ['mattresses', YARD, -2.65, .88, 0],
  ['post-trolley', ROOM, -3.5, .62, 0], ['letter-table', ROOM, -1.75, -.72, 0], ['letter-stool', ROOM, -1.75, -1.32, 0],
];
/** what is solid of them: slice, x and z from, to, and how high. (Of the bed the head is higher; the stool holds nobody up) */
const HEAPS: readonly (readonly [n: number, x0: number, x1: number, z0: number, z1: number, high: number])[] = [
  [YARD, 2.25, 4.15, .36, 1.4, 2.1], [YARD, 0, 2.02, .38, 1.46, .8], [YARD, -.02, .2, .38, 1.46, 1.4], [YARD, -3.63, -1.67, .36, 1.4, .7], [ROOM, -4.08, -2.92, .35, .89, 1.1], [ROOM, -2.34, -1.16, -1.01, -.43, .75],
];
/** benches whose backs are to the drop: slice, x of the middle. 1.8 m long */
export const BENCHES: readonly (readonly [n: number, x: number])[] = [[19, 2.3], [20, -2.3], [21, 2.6]];
export const BENCH = { z: [4.75, 5.2], half: .9, high: .45 } as const;
/** from where to where slice n goes, `z` out from the wall */
export const side = (n: number, z: number): readonly [from: number, to: number] => [n === LAST ? 3.307 - .0985 * z : -half(z), n === FIRST ? START : half(z)];
/** (the first has a gap where the stair from the market comes up) its railings in slice n, each from one place (x, z) to the next. At both ends it goes on in the railing of a bridge */
export function rails(n: number): (readonly (readonly [number, number])[])[] {
  const h = half(EDGE); return n === FIRST ? (STANDS ? [[[-h, EDGE], [ABOVE[0], EDGE]], [[ABOVE[1], EDGE], [START, EDGE], [START, NORTH.out]]] : [[[-h, EDGE], [START, EDGE], [START, NORTH.out]]]) : [[[side(n, EDGE)[0], EDGE], [h, EDGE]]];
}
/** m: so high over the railing he is held on foot */ const HOLDS = 8;
/** what one stands on and bumps into, in the city's metres */
export function solids(): Solid[] {
  const out: Solid[] = [], add = (n: number, tone: Solid['tone'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, more: Partial<Solid> = {}): void => { const [x, y, z] = on(n, (x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2), t = frame(n).turn * RAD / 2; out.push({ tone, x, y, z, hx: Math.abs(x1 - x0) / 2, hy: (y1 - y0) / 2, hz: Math.abs(z1 - z0) / 2, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, ...more }); };
  for (const n of SLICES) {
    add(n, 'floor', ...side(n, WIDE), -THICK, 0, 0, WIDE);
    for (const line of rails(n)) line.slice(1).forEach((q, i) => {
      const [ax, az] = line[i]!, [bx, bz] = q; if (az === bz) add(n, 'wall', Math.min(ax, bx), Math.max(ax, bx), 0, RAIL, az - .07, az + .07); else add(n, 'wall', ax - .07, ax + .07, 0, RAIL, Math.min(az, bz), Math.max(az, bz));
      // over each an unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`): the drop lies outside
      const flat = az === bz, t = (frame(n).turn + (flat ? 0 : 90)) * RAD / 2, long = Math.hypot(bx - ax, bz - az) / 2 + .1; add(n, 'wall', 0, 0, RAIL, RAIL + HOLDS, 0, 0, { ...at(n, (ax + bx) / 2, (az + bz) / 2, RAIL + HOLDS / 2 - .05), hx: long, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, edge: 1 });
    });
    if (n > FIRST && n < LAST) add(n, 'wall', -.1, .1, 0, 3.4, POSTS - .1, POSTS + .1);
  }
  // the letter room's back wall and its counter; the counters of the two shops, and the wall behind each
  add(ROOM, 'wall', -bay(-DEEP), bay(-DEEP), 0, 4.9, -DEEP - .2, -DEEP); add(ROOM, 'wall', -bay(-2.2), bay(-2.2) - .95, 0, 1.05, ...COUNTER); /* (the cabinet with the pigeonholes on it) */ add(ROOM, 'wall', -bay(-DEEP), bay(-DEEP), 0, 3.1, -DEEP, -DEEP + .46);
  for (const n of [TEA, PAPER]) { add(n, 'wall', -bay(TEA_AT), bay(TEA_AT), 0, 1, TEA_AT - .5, TEA_AT + .08); add(n, 'wall', -bay(-2), bay(-2), 0, 4.9, TEA_AT - 1.75, TEA_AT - 1.55); }
  for (const [n, x] of BENCHES) add(n, 'wall', x - BENCH.half, x + BENCH.half, 0, BENCH.high, ...BENCH.z);
  for (const [n, a, b, c, d, high] of HEAPS) add(n, 'wall', a, b, 0, high, c, d);
  add(YARD - 1, 'wall', -3.6, -1.6, 0, 1.2, .5, 1.5);
  return out;
}
const at = (n: number, x: number, z: number, up: number): { x: number; y: number; z: number } => { const [a, b, c] = on(n, x, z, up); return { x: a, y: b, z: c }; };
export { at };
