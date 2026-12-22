// The clear space round a railway (row K28), taken from its own line and nothing else, so that it holds on test ground and in the
// city alike: the coach and a metre on each side of it and over it, and every place the lens may go. Nothing may stand in it that
// is not the railway's own: its rock, its flats and its beams, which are where line.ts says they are.
import type { Vec } from '../core/hook';
import { clamp, lerp } from '../core/rng';
import { about, type Course } from './line';
import { CAR } from './train';
import { along } from './turn';

/** a metre beside and over a coach; the lens goes further than that, over the roof only: so far from the middle, and over the roof (m) */
export const CLEAR = { by: 1, lens: { side: 5.25, up: 4.7 }, /** it stays off a wall by so much */ wall: 0.34, /** and goes under what hangs from the flats' ceiling, which is so long */ washing: 1.8 } as const;
const ROOF = CAR.roof, AHEAD = 18, EASE = 0.22, NEAR = 0.26;

/** Between which walls the lens may be, that far along (m from the middle of a coach, and over its floor, which is where the line is): it draws in before a tunnel's mouth, not at it */
export function room(c: Course, s: number): { left: number; right: number; top: number } {
  let left = Infinity, right = Infinity, top = Infinity;
  for (let d = -8; d <= AHEAD; d += 1) { const a = about(c, s + d), more = Math.max(0, Math.abs(d) - 1) * EASE; left = Math.min(left, a.left + more); right = Math.min(right, a.right + more); top = Math.min(top, a.over - (a.stretch.sort === 'flats' ? CLEAR.washing : 0.5) + more); }
  const off = (gap: number): number => gap - Math.min(CLEAR.wall, gap * 0.9);
  return { left: CAR.hx + off(left), right: CAR.hx + off(right), top: ROOF + top };
}

/** something that stands there: a box, its half sizes, and how it is turned about the upright (rad) */
export interface Stands { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number }
/** The first metre of the line where it stands in the clear space, or null. Every half metre the space is a box across the rails, leaning as the coach leans */
export function blocks(c: Course, b: Stands, from = 0, to = c.points.length - 1): number | null {
  const reach = Math.hypot(b.hx, b.hz) + CLEAR.lens.side + 1, co = Math.cos(b.yaw ?? 0), si = Math.sin(b.yaw ?? 0);
  for (let s = from; s <= to; s += 0.5) {
    const k = Math.min(Math.floor(s), c.points.length - 2), u = s - k, p = c.points[k], q = c.points[k + 1], x = lerp(p.x, q.x, u), y = lerp(p.y, q.y, u), z = lerp(p.z, q.z, u);
    if (Math.abs(x - b.x) > reach || Math.abs(z - b.z) > reach || b.y - b.hy > y + ROOF + CLEAR.lens.up + 1 || b.y + b.hy < y - 2) continue;
    const r = along(q.x - p.x, q.y - p.y, q.z - p.z, c.bank(s)), wall = room(c, s);
    // (points across it, each taken into the thing's own frame. They are less than twice NEAR apart every way, so that nothing is too thin to be met; what stands less than NEAR outside is met too)
    for (const [side, low, high] of [[CAR.hx + CLEAR.by, 0.1 - CAR.rails, ROOF + CLEAR.by], [CLEAR.lens.side, ROOF, ROOF + CLEAR.lens.up]] as const) for (let i = 0; i <= 24; i++) for (let j = 0; j <= 20; j++) {
      const X = clamp(lerp(-side, side, i / 24), side > CAR.hx + CLEAR.by ? -wall.right : -Infinity, side > CAR.hx + CLEAR.by ? wall.left : Infinity), Y = Math.min(lerp(low, high, j / 20), side > CAR.hx + CLEAR.by ? wall.top : Infinity), v = turn(r, X, Y), dx = x + v.x - b.x, dy = y + v.y - b.y, dz = z + v.z - b.z;
      if (Math.abs(dy) < b.hy + NEAR && Math.abs(dx * co - dz * si) < b.hx + NEAR && Math.abs(dx * si + dz * co) < b.hz + NEAR) return s;
    }
  }
  return null;
}
/** (x, y, 0) turned by q */
function turn(q: { x: number; y: number; z: number; w: number }, x: number, y: number): Vec {
  const tx = -2 * q.z * y, ty = 2 * q.z * x, tz = 2 * (q.x * y - q.y * x);
  return { x: x + q.w * tx + q.y * tz - q.z * ty, y: y + q.w * ty + q.z * tx - q.x * tz, z: q.w * tz + q.x * ty - q.y * tx };
}
