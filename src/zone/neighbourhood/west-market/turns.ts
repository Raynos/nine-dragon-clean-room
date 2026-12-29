// One porch, six flights and five blind corners. Measure horizontal travel
// along the bent stair, including the flat lip at both ends of each flight.
import type { Vec } from '../../../core/hook';
import { stair, turns } from './stops';

const path = [stair(.25, 4.82, 250), ...turns, stair(.25, 2.03, 232.5)];
const straight = (p: Vec, q: Vec) => Math.hypot(q.x - p.x, q.z - p.z);
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const lengths = path.map((p, i) => i ? straight(p, path[i - 1]) : 0);
const distance = [0];
for (let i = 1; i < lengths.length; i++) distance.push(distance[i - 1] + lengths[i]);

export const startOf = (leg: number) => distance[leg ? 2 * leg : 1];
export const endOf = (leg: number) => distance[2 * leg + 2];

/** Centre of the first step is 1.80 m in from the terrace mark. */
export function pointAt(s: number) {
  let i = 1;
  while (i < path.length - 1 && distance[i] < s) i++;
  const p = path[i - 1], q = path[i], d = clamp(s - distance[i - 1], 0, lengths[i]);
  const t = d / lengths[i], lo = i % 4 === 2 ? 1.665 : 1.525;
  // The body spans the next nosing. Walk its slope through sixteen tread
  // widths and the final rise, leaving each ankle to plant on the tread.
  const u = clamp((d - lo) / (17 * .266), 0, 1);
  return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * u, z: p.z + (q.z - p.z) * t,
    facing: Math.atan2(q.x - p.x, q.z - p.z) };
}

/** Look only at the active turn. The same corner occurs two floors down. */
export function along(leg: number, p: Vec): { s: number; gap: number } {
  let s = 0, gap = Infinity;
  for (let i = leg ? 2 * leg + 1 : 2; i <= 2 * leg + 2; i++) {
    const a = path[i - 1], b = path[i];
    const d = clamp(((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / lengths[i], 0, lengths[i]);
    const next = distance[i - 1] + d, q = pointAt(next);
    const e = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    if (e < gap) { gap = e; s = next; }
  }
  return { s, gap };
}

/** As the player cuts the inside corner, the other end sweeps further round
 * the bend. A heavy shutter cannot fold in half to turn the corner. */
export function partner(leg: number, p: Vec, upper: boolean) {
  const sign = upper ? 1 : -1, { s } = along(leg, p);
  let near = .56, far = 2.33;
  for (let i = 0; i < 8; i++) {
    const mid = (near + far) / 2, q = pointAt(s + sign * mid);
    if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 1.48) near = mid;
    else far = mid;
  }
  const pos = pointAt(s + sign * far);
  pos.facing = Math.atan2(p.x - pos.x, p.z - pos.z);
  return pos;
}
