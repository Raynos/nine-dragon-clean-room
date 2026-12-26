// Railings, flights and decks that a district sets up itself, as they stop and bear him: the railing is firm for everybody, and over it stands an unseen edge that holds him on foot, and him alone
// (src/core/physics.ts, `edge`). City metres.
import type { Solid } from '../../core/place';

export type Flat = readonly [x: number, z: number];
/** a flight that climbs along z: the middle of it, from where to where, and between which heights */
export interface Flight { x: number; from: number; to: number; y0: number; y1: number }
export interface Deck { x0: number; x1: number; z0: number; z1: number; y: number }
export const RAIL = 1.05;
type Turned = Solid & { rot: NonNullable<Solid['rot']> };
const upright = ([ax, az]: Flat, [bx, bz]: Flat, low: number, top: number, more: number): Turned => { const t = Math.atan2(-(bz - az), bx - ax) / 2; return { tone: 'wall', x: (ax + bx) / 2, y: (low + top) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (top - low) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** A railing from a to b, which may climb: then its wall is one piece that follows the slope (`bar`; cut into six upright ones, each was .5 m over the step at its upper end, and he walked over it), and the edge over it stands in six, each from its lower end to a leap over its upper one. `inside`: a place on his side of it. `holds`: so far over the railing he is held, m; 0: not at all */
export function railing(a: Flat, b: Flat, y0: number, y1: number, inside: Flat, holds = 3.4): Solid[] {
  const level = Math.abs(y1 - y0) < .1, many = level ? 1 : 6, whole: Solid[] = level ? [] : [bar([a[0], y0, a[1]], [b[0], y1, b[1]])], at = (t: number): Flat => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [...whole, ...Array.from({ length: many }, (_, i): Solid[] => {
    const p = at(i / many), q = at((i + 1) / many), u = y0 + (y1 - y0) * i / many, v = y0 + (y1 - y0) * (i + 1) / many, lo = Math.min(u, v), hi = Math.max(u, v), wall = upright(p, q, lo - .1, lo + RAIL, .02); if (!holds) return level ? [wall] : [];
    const e = upright(p, q, lo + RAIL, hi + RAIL + holds, .02), yaw = 2 * Math.atan2(e.rot.y, e.rot.w); return [...level ? [wall] : [], { ...e, edge: (e.x - inside[0]) * Math.sin(yaw) + (e.z - inside[1]) * Math.cos(yaw) > 0 ? 1 : -1 }];
  }).flat()];
}
type V3 = readonly [x: number, y: number, z: number];
/** m: so high a railing's body goes over the steps of a flight. They drop away under whoever runs down them, and at the drawn height he comes over it */
const SLOPES = 1.4, /** and a level one's */ LEVEL = 1.1;
/** One long body for a straight railing as it is drawn, level or climbing, from a to b on the floor under it; its ends are upright. (A box turned with the slope leaves a hole at its foot.) No unseen edge over it: whoever leaps over it, leaps */
export function bar(a: V3, b: V3, high = Math.abs(a[1] - b[1]) < .1 ? LEVEL : SLOPES, thin = .04): Solid {
  const x = (a[0] + b[0]) / 2, y = (a[1] + b[1] + high) / 2, z = (a[2] + b[2]) / 2, long = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / long * thin, nz = (b[0] - a[0]) / long * thin;
  const hull = [a, b].flatMap((q) => [0, high].flatMap((up) => [-1, 1].flatMap((side) => [q[0] + nx * side - x, q[1] + up - y, q[2] + nz * side - z])));
  return { tone: 'wall', x, y, z, hx: Math.abs(b[0] - a[0]) / 2 + Math.abs(nx), hy: (Math.abs(b[1] - a[1]) + high) / 2, hz: Math.abs(b[2] - a[2]) / 2 + Math.abs(nz), hull };
}
/** what bears him on a flight `half` to each side of its middle */
export function slope({ x, from, to, y0, y1 }: Flight, half: number, thick = .16): Solid {
  const run = Math.abs(to - from), long = Math.hypot(run, y1 - y0), a = Math.atan2(y1 - y0, run) * (to > from ? -1 : 1) / 2; return { tone: 'floor', x, y: (y0 + y1) / 2 - thick / 2 * long / run, z: (from + to) / 2, hx: half, hy: thick / 2, hz: long / 2, rot: { x: Math.sin(a), y: 0, z: 0, w: Math.cos(a) } };
}
export const slab = ({ x0, x1, z0, z1, y }: Deck, thick = .16): Solid => ({ tone: 'floor', x: (x0 + x1) / 2, y: y - thick / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: thick / 2, hz: (z1 - z0) / 2 });
const THICK = .5;
/** These as a district gives them to the enemies' ground (src/zone/city/bake.ts): without the unseen edges; and its flights thick underneath, or the ground under their lowest steps would count as well */
export const felt = (all: readonly Solid[]): Solid[] => all.filter((b) => !b.edge).map((b) => {
  if (b.tone !== 'floor' || !b.rot || Math.abs(b.rot.x) < .01) return b; const a = 2 * Math.atan2(b.rot.x, b.rot.w), down = THICK / 2 - b.hy; return { ...b, hy: THICK / 2, y: b.y - Math.cos(a) * down, z: b.z - Math.sin(a) * down };
});
