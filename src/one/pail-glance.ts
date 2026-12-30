import type { Vec } from '../core/hook';
import { lerp, smooth } from '../core/rng';

const between = (a: Vec, b: Vec, k: number): Vec =>
  ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) });
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Ho's glance on “in the bucket”. His chin moves before the hand
 * rises. Follow the moving far lip, just inside the ring.
 * Standing takes a head target at foot level and an eye target at height. */
export function pailGlance(t: number, ren: Vec, ho: Vec, pail: Vec): { head: Vec; eyes: Vec } | null {
  const neck = smooth(.61, .72, t) * smooth(.91, .78, t);
  if (!neck) return null;
  const lip = { x: pail.x - .054, y: pail.y, z: pail.z + .104 };
  const head = between(ren, { ...lip, y: lip.y - 1.5 }, .66 * neck);
  // The listener is much further away. Blend the two directions so
  // the turn doesn't accelerate into the last few frames.
  const back = { ...ren, y: ren.y + 1.5 };
  const gaze = smooth(.632, .664, t) * smooth(.847, .81, t);
  const a = gaze * distance(ho, back), b = (1 - gaze) * distance(ho, lip);
  return { head, eyes: between(back, lip, a / Math.max(.001, a + b)) };
}
