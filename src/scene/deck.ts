import type { Car } from '../core/rides';

/** Vertical change per horizontal metre on the sampled deck. Actors stand
 * upright on the carriage, so their eye offsets stay vertical while their
 * marks, prop positions and the lens move up and down with the floor. */
export function deckSlope({ prev, pose }: Pick<Car, 'prev' | 'pose'>, k = 1) {
  const a = prev.rot, b = pose.rot;
  // Match the short rotation of the train between ticks, even across a
  // quaternion sign change. Normalisation cancels in the ratios below.
  const t = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -k : k;
  const x = a.x * (1-k) + b.x * t, y = a.y * (1-k) + b.y * t;
  const z = a.z * (1-k) + b.z * t, w = a.w * (1-k) + b.w * t;
  const up = w*w + y*y - x*x - z*z;
  if (Math.abs(up) < .001) return { x: 0, z: 0 };
  return { x: 2 * (z*w - x*y) / up, z: -2 * (x*w + y*z) / up };
}
