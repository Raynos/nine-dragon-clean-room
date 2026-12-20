import type { Vec } from '../../core/hook';
import type { Home } from './homes';

/** The same collision queries used by the playable camera and character. */
export interface Street {
  cast(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number): { t: number; ny: number } | null;
  sweepBall(radius: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number): number;
  holds(radius: number, at: Vec): boolean;
}

const R = 0.151;
export const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);
export const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
export const smooth = (k: number) => ((k = clamp(k)), k * k * (3 - 2 * k));

function supported(city: Street, x: number, y: number, z: number): boolean {
  const hit = city.cast(x, y + 0.096, z, 0, -1, 0, 0.126);
  return !!hit && hit.ny > 0.95 && Math.abs(hit.t - 0.096) < 0.026;
}

/** Check the area under the feet, and space over the head and back. */
function pad(city: Street, x: number, level: number, z: number): Vec | null {
  const top = level + 1.14;
  const hit = city.cast(x, top, z, 0, -1, 0, 1.32);
  if (!hit || hit.ny < 0.975 || hit.t < 0.116) return null;
  const y = top - hit.t;
  if (city.holds(0.188, { x, y: y + 0.23, z }) || city.holds(0.17, { x, y: y + 0.35, z })) return null;
  for (const [i, k] of [
    [0.2, 0],
    [-0.2, 0],
    [0, 0.2],
    [0, -0.2],
  ])
    if (!supported(city, x + i, y, z + k)) return null;
  return { x, y, z };
}

/** Sample once when a street streams in. Steps and shelf edges need all four paws supported. */
export function paving(h: Home, city: Street): Vec[] {
  const spots: Vec[] = [];
  for (let i = -5; i <= 5; i++)
    for (let j = -1; j <= 1; j++) {
      const x = h.x + (h.along === 'x' ? i : j) * 0.715,
        z = h.z + (h.along === 'x' ? j : i) * 0.715;
      const p = pad(city, x, h.y, z);
      if (p) spots.push(p);
    }
  spots.sort((a, b) => gap(a, h) - gap(b, h));
  return spots;
}

export interface Path {
  from: Vec;
  to: Vec;
  length: number;
  seconds: number;
  arc: number;
}

/** Walking requires continuous support. A leap follows gravity and has clearance for the folded legs. */
export function path(city: Street, a: Vec, b: Vec): Path | null {
  const length = gap(a, b),
    dy = b.y - a.y;
  if (length < 0.15 || Math.abs(dy) > 1.02) return null;
  const jumping = Math.abs(dy) > 0.056;
  if (jumping && length > 1.85) return null;
  const apex = Math.max(a.y, b.y) + 0.235,
    gravity = 12.8;
  const seconds = jumping ? Math.sqrt((2 * (apex - a.y)) / gravity) + Math.sqrt((2 * (apex - b.y)) / gravity) : 0;
  const p: Path = { from: a, to: b, length, seconds, arc: (gravity * seconds * seconds) / 2 };
  // Cache no query results for future moves. A shutter may close between visits.
  const n = jumping ? 8 : Math.ceil(length / 0.27);
  let wasX = a.x,
    wasY = a.y,
    wasZ = a.z;
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      x = a.x + (b.x - a.x) * t,
      y = a.y + dy * t + p.arc * t * (1 - t),
      z = a.z + (b.z - a.z) * t;
    if (!jumping && !supported(city, x, y, z)) return null;
    if (jumping || i === n) {
      const dx = x - wasX,
        dz = z - wasZ,
        h = y - wasY,
        d = Math.hypot(dx, dz, h);
      if (city.sweepBall(R, wasX, wasY + 0.198, wasZ, dx / d, h / d, dz / d, d) < d - 0.002) return null;
      wasX = x;
      wasY = y;
      wasZ = z;
    }
  }
  return p;
}
