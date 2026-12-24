// The iron railing on the inner edge of the round tower's galleries: beyond it the court lies 18 m and more below. All five rings have the same one, each in its own old paint; it is open where the
// tower's stair comes in. One sees it, and whoever wants to leaps over it: nothing unseen stands there. (The first ring belongs to ./scrap-yard.)
import type { Solid } from '../core/place';
import type { Paint, Shape, V3 } from '../look/parts/shape';

/** the tower's middle, and how far from it the rail stands: the galleries' floors begin at 20.4 */ export const TOWER = { x: -126, z: 122, rail: 20.56, sides: 24 } as const;
/** a landing of the stair: at how many degrees it comes in (0 south, 90 east), and on which side of it its own bars stand; the flight comes from the other */ export type Landing = readonly [deg: number, bars: 1 | -1];
export interface Ring { y: number; landings: readonly Landing[]; paint: readonly [r: number, g: number, b: number] }
/** the galleries from below, by the height of their floors */
export const RINGS: Readonly<Record<82 | 100 | 120 | 142 | 164, Ring>> = {
  82: { y: 82, landings: [[255, 1], [300, -1]], paint: [.95, .42, .2] }, 100: { y: 100, landings: [[105, 1], [150, -1]], paint: [.34, .5, .4] }, 120: { y: 120, landings: [[300, 1], [345, -1]], paint: [1.15, .72, .22] },
  142: { y: 142, landings: [[135, 1], [180, -1]], paint: [.3, .42, .62] }, 164: { y: 164, landings: [[15, -1]], paint: [.9, .84, .7] },
};
const HIGH = 1.1, RAD = Math.PI / 180, /** half a side of the rail's ring */ SIDE = TOWER.rail * Math.tan(7.5 * RAD);
/** a straight run: the angle of its side's middle, and from where to where along it (m from the middle, towards larger angles) */ interface Run { deg: number; from: number; to: number }
/** A landing comes in at a corner of the ring: the side past it begins later, the side before it ends earlier, by a bit more where the landing's own bars are */
export const runs = ({ landings }: Ring): Run[] => Array.from({ length: TOWER.sides }, (_, i): Run => {
  const deg = 7.5 + i * 15, open = (corner: number, k: 1 | -1): number => { const l = landings.find(([d]) => d === (corner + 360) % 360); return l ? (l[1] === k ? 1.25 : 1) : 0; };
  return { deg, from: -SIDE + open(deg - 7.5, 1), to: SIDE - open(deg + 7.5, -1) };
});
/** a point on a side, so far along it */
const on = (deg: number, x: number, y: number): V3 => { const a = deg * RAD, r = TOWER.rail; return [TOWER.x + Math.sin(a) * r + Math.cos(a) * x, y, TOWER.z + Math.cos(a) * r - Math.sin(a) * x]; };
/** one straight run of it in the drawer's own frame: along x from there to there, its foot at zero; `ends`: whether a thick post closes it at either end */
export function fence(s: Shape, from: number, to: number, paint: Ring['paint'], ends: readonly [boolean, boolean] = [true, true]): void {
  const IRON: Paint = { scan: 'metal-flaking', tint: paint, wet: .4, grime: .8 }, WORN: Paint = { scan: 'metal-flaking', tint: [paint[0] * .5 + .2, paint[1] * .5 + .16, paint[2] * .5 + .12], metal: .5, wet: .7, grime: .4 }, KERB: Paint = { scan: 'concrete-stained', tint: [.62, .56, .5], wet: .5, grime: .9 };
  const n = Math.max(1, Math.round((to - from) / 1.3)), step = (to - from) / n;
  s.box([from, -.02, -.11], [to, .09, .11], KERB, { bevel: .015 }); s.tube([[from, HIGH, 0], [to, HIGH, 0]], .036, WORN, 7, true); for (const h of [.22, .86]) s.box([from, h - .02, -.012], [to, h + .02, .012], IRON);
  for (let i = 0; i <= n; i++) { const x = from + i * step, end = (i === 0 && ends[0]) || (i === n && ends[1]), w = end ? .055 : .028; s.box([x - w, .05, -w], [x + w, HIGH + (end ? .14 : -.02), w], IRON, { bevel: .008 }); if (end) s.box([x - .08, HIGH + .14, -.08], [x + .08, HIGH + .2, .08], WORN, { bevel: .02 }); }
  // between two posts a ring held by four bars: the mark of the works
  for (let i = 0; i < n; i++) { const c = from + (i + .5) * step, r = Math.min(.19, step * .3), mid = .54; s.tube(Array.from({ length: 13 }, (_, k): V3 => [c + Math.sin(k / 12 * 6.2832) * r, mid + Math.cos(k / 12 * 6.2832) * r, 0]), .014, IRON, 4); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) s.tube([[c + a * r * .7, mid + b * r * .7, 0], [c + a * step / 2, mid + b * .32, 0]], .012, IRON, 4); }
}
export function rail(s: Shape, ring: Ring): void { for (const { deg, from, to } of runs(ring)) s.at(on(deg, 0, ring.y), deg, () => fence(s, from, to, ring.paint, [from > -SIDE + .01, to < SIDE - .01])); }
type XZ = readonly [x: number, z: number];
/** the same rail from one point to another, somewhere else on the tower's bridges */
export function fenceTo(s: Shape, [ax, az]: XZ, [bx, bz]: XZ, y: number, paint: Ring['paint'], ends?: readonly [boolean, boolean]): void { s.at([ax, y, az], Math.atan2(-(bz - az), bx - ax) / RAD, () => fence(s, 0, Math.hypot(bx - ax, bz - az), paint, ends)); }
export const fenceSolid = ([ax, az]: XZ, [bx, bz]: XZ, y: number): Solid => { const t = Math.atan2(-(bz - az), bx - ax); return { tone: 'wall', x: (ax + bx) / 2, y: y + HIGH / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2, hy: HIGH / 2, hz: .06, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
export const railSolids = (ring: Ring): Solid[] => runs(ring).map(({ deg, from, to }): Solid => { const [x, , z] = on(deg, (from + to) / 2, 0), t = deg * RAD; return { tone: 'wall', x, y: ring.y + HIGH / 2, z, hx: (to - from) / 2, hy: HIGH / 2, hz: .06, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; });
