// The maintenance walk round the outside of the New Tower's foot, on its south side: from the bridge to Station Road round to the bridge to the square, so
// that one may walk from one to the other while the tower itself is shut. The city has a ledge there, 45 to 46.2 m from the tower's middle; the walk's
// grating lies on it and goes on out to 47.5 m. In two places a fan house stands in the way, and one walks round it.
//
// Everything is measured by slices, as the tower is: slice n looks out at (n + 1/2) * 11.25 degrees, from the east over the south. In a slice, x runs
// along its face and z is how far one is out from the 45 m of the wall.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import { TOWER, Y } from '../new-tower/plan';

const RAD = Math.PI / 180, STEP = 360 / TOWER.slices, TAN = Math.tan(STEP / 2 * RAD), R = TOWER.outer;
/** the slices it goes round, and where in the last one it ends (x): at the gap in the railing of the west gate's platform */
export const FIRST = 0, LAST = 15, END = 2.5;
/** m: how wide the walk is, how high its grating lies over the ledge, and its railing */
export const WIDE = 2.5, UP = Y + .04, RAIL = 1.1;
/** half as long as a slice is, `z` out from the wall */
export const half = (z: number): number => (R + z) * TAN;
/** the slices with a fan house, and its measures: x and z to each side; the landings beside it (from, to), and how far out the way round goes */
export const FANS = [4, 10] as const, HOUSE = { x: 1.9, z: 2.62, high: 2.7 } as const, ARM = { from: 1.9, to: 3.7 } as const, OUT = { from: 6, to: 7.7 } as const;
export const frame = (n: number): { at: V3; turn: number } => { const a = (n + .5) * STEP * RAD; return { at: [TOWER.x + Math.cos(a) * R, UP, TOWER.z + Math.sin(a) * R], turn: 90 - a / RAD }; };
/** a place in the city: along slice n's face, and out from the wall */
export const on = (n: number, x: number, z: number, up = 0): V3 => { const { at, turn } = frame(n), t = turn * RAD; return [at[0] + Math.cos(t) * x + Math.sin(t) * z, at[1] + up, at[2] - Math.sin(t) * x + Math.cos(t) * z]; };
/** the pieces of floor in slice n: x from, to, and z from, to */
export function floors(n: number): (readonly [number, number, number, number])[] {
  const h = half(WIDE), all: (readonly [number, number, number, number])[] = [[n === LAST ? END : -h, h, 0, WIDE]]; if (!(FANS as readonly number[]).includes(n)) return all;
  return [...all, [-ARM.to, -ARM.from, WIDE, OUT.to], [ARM.from, ARM.to, WIDE, OUT.to], [-ARM.from, ARM.from, OUT.from, OUT.to]];
}
/** Its railings in slice n, each from one place (x, z) to the next. Round the hole before a fan house as well: whoever ran along the wall bumped into the house, turned out along it, and past its corner
 *  he was over the hole's open side, 72 m above Sparrow Town (mission 18, twice in five walks; 24 December 2026) */
export function rails(n: number): (readonly (readonly [number, number])[])[] {
  const z = WIDE - .06, h = half(z); if (n === LAST) return [[[END, z], [h, z]]]; if (!(FANS as readonly number[]).includes(n)) return [[[-h, z], [h, z]]];
  const a = ARM.to - .06, o = OUT.to - .06, i = ARM.from + .06, b = OUT.from + .06; return [[[-h, z], [-a, z], [-a, o], [a, o], [a, z], [h, z]], [[-i, HOUSE.z], [-i, b], [i, b], [i, HOUSE.z]]];
}
/** m: so high over the railing he is held on foot */ const HOLDS = 8;
export function solids(): Solid[] {
  const out: Solid[] = [], add = (n: number, tone: Solid['tone'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, more = 0): void => { const [x, y, z] = on(n, (x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2), t = (frame(n).turn + more) * RAD / 2; out.push({ tone, x, y, z, hx: Math.abs(x1 - x0) / 2, hy: (y1 - y0) / 2, hz: Math.abs(z1 - z0) / 2, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }); };
  for (let n = FIRST; n <= LAST; n++) {
    for (const [a, b, c, d] of floors(n)) add(n, 'floor', a, b, -.3, 0, c, d);
    for (const line of rails(n)) line.slice(1).forEach((q, i) => { const p = line[i]!; if (p[1] === q[1]) add(n, 'wall', p[0], q[0], 0, RAIL, p[1] - .05, p[1] + .05); else add(n, 'wall', p[0] - .05, p[0] + .05, 0, RAIL, p[1], q[1]); });
    // over each railing an unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`): a leap at a run took him over. The drop lies outside; at the hole before a fan house, inside
    rails(n).forEach((line, k) => line.slice(1).forEach((q, i) => {
      const p = line[i]!, y = RAIL + HOLDS / 2, x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, long = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + .08, flat = p[1] === q[1], [cx, cy, cz] = on(n, x, z, y), t = (frame(n).turn + (flat ? 0 : 90)) * RAD / 2;
      out.push({ tone: 'wall', x: cx, y: cy, z: cz, hx: long, hy: HOLDS / 2 + .05, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, edge: (flat || x > 0) === (k === 1) ? -1 : 1 });
    }));
    if ((FANS as readonly number[]).includes(n)) add(n, 'wall', -HOUSE.x, HOUSE.x, 0, HOUSE.high, -.5, HOUSE.z);
  }
  return out;
}
