// The still pool at the edge of the last lawn: the evening sky lies in it, and every step makes a ring. The water itself is ringwater.ts; here is where it lies, what
// sky it holds, and the rings of whoever wades through it.
import type { Lamp } from '../../look/parts/shape';
import { ringWater, type Pool } from '../../look/ringwater';
import { MIDDLE, POOL, inCity } from './last';

/** the sky's colours over the hills where the sun goes down, overhead, and at its edge behind him; and where the sun is (degrees), at the hour the city keeps (linear) */
const LOW = [.95, .5, .3] as const, HIGH = [.17, .15, .3] as const, AWAY = [.36, .26, .44] as const, SUN = 268, /** the streak of light under it */ GLOW = [2.2, 1, .4] as const;
const [X, Z] = inCity((POOL.x0 + POOL.x1) / 2, (POOL.z0 + POOL.z1) / 2);
/** m: a step is so long, and with a foot this high over the water nobody touches it */
const STEP = .8, TOUCHES = .3;
export function pool(o: { lamps?: readonly Lamp[]; phone: boolean }): Pool {
  const p = ringWater({ x: X, z: Z, wide: POOL.x1 - POOL.x0, deep: POOL.z1 - POOL.z0, turn: MIDDLE.turn, y: MIDDLE.y + POOL.y, ...(o.lamps ? { lamps: o.lamps.filter(({ at: [x, , z] }) => Math.hypot(x - X, z - Z) < 22) } : {}), phone: o.phone }); p.sky(LOW, HIGH, AWAY, SUN, GLOW); return p;
}
/** the still pool of the city, once it is made: a mission says who has moved in it */ export const STILL: { pool: Pool | null } = { pool: null };
/** is that place in the water? */
export function wades({ x, y, z }: { x: number; y: number; z: number }): boolean {
  const c = Math.cos(MIDDLE.turn * Math.PI / 180), s = Math.sin(MIDDLE.turn * Math.PI / 180), dx = x - MIDDLE.x, dz = z - MIDDLE.z, u = dx * c - dz * s, v = dx * s + dz * c; return y > MIDDLE.y - .5 && y < MIDDLE.y + TOUCHES && u > POOL.x0 && u < POOL.x1 && v > POOL.z0 && v < POOL.z1;
}
/** the rings of one who walks: one for every step, stronger the faster he goes, and one where he comes down */
export function steps(p: Pick<Pool, 'ring'>): (dt: number, at: { x: number; y: number; z: number }) => void {
  let was: { x: number; z: number } | null = null, gone = 0;
  return (dt, at) => {
    if (!wades(at)) { was = null; return; } if (!was) { was = { x: at.x, z: at.z }; gone = 0; p.ring(at.x, at.z, 1); return; }
    const by = Math.hypot(at.x - was.x, at.z - was.z); gone += by; was.x = at.x; was.z = at.z; if (gone < STEP) return; gone = 0; p.ring(at.x, at.z, Math.min(1, .35 + by / Math.max(dt, .001) * .13));
  };
}
