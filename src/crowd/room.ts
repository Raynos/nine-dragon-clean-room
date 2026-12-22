// People make room for whoever comes: a step or two aside, off his line, before he is there; and back again once he has passed. So he is
// never held up in a crowd, however close together they stand. Nobody else is asked: it moves them after their own steps.
import type { Live } from './view';

export interface Comer { x: number; z: number; vx: number; vz: number }
/** a shoulder's width of his and of theirs: nearer than this to his line is in his way (m) */
export const CLEAR = 0.72;
/** they see him so far ahead (s), step aside so fast, and go back so slowly (m/s) */
const SEES = 1.3, STEP = 2.6, BACK = 0.7, SLOW = 0.6;
interface Moved { x: number; z: number; /** where they were put before this */ bx: number; bz: number }

/** who can't step aside: they sit, or work at something that stands there */
export const fixed = (a: Live): boolean => a.seat !== undefined || a.job === 'cook' || a.job === 'sit' || a.pose === 'push' || a.pose === 'pot' || a.pose === 'wash';

export class Room {
  private readonly moved = new Map<string, Moved>();
  /** `most`: how far from the middle anybody may step, or they would stand in a counter (m) */
  constructor(private readonly most: number) {}
  /** after everybody's own steps. `still`: who has not stepped by themselves since, so that their place is still the one from here */
  update(dt: number, him: Comer | null, people: readonly Live[], still: (a: Live) => boolean): void {
    for (const a of people) {
      if (fixed(a)) continue;
      const m = this.moved.get(a.who.id), stays = still(a);
      const bx = m && stays ? m.bx : a.pos.x, bz = m && stays ? m.bz : a.pos.z, now = m ?? { x: 0, z: 0, bx, bz };
      now.bx = bx; now.bz = bz;
      const [tx, tz] = him ? this.aside(him, bx, bz, now) : [0, 0], dx = tx - now.x, dz = tz - now.z, far = Math.hypot(dx, dz);
      if (far < 1e-3 && !m) continue;
      const go = Math.min(far, dt * (tx || tz ? STEP : BACK)), k = far > 1e-6 ? go / far : 0;
      now.x += dx * k; now.z += dz * k;
      a.pos.x = bx + now.x; a.pos.z = bz + now.z;
      // (their feet go along: whoever steps aside is seen to step)
      if (stays) { a.vel.x = dt ? (dx * k) / dt : 0; a.vel.z = dt ? (dz * k) / dt : 0; }
      if (!tx && !tz && Math.hypot(now.x, now.z) < 1e-3) { this.moved.delete(a.who.id); a.pos.x = bx; a.pos.z = bz; if (stays) { a.vel.x = 0; a.vel.z = 0; } } else this.moved.set(a.who.id, now);
    }
  }
  /** how far they should be from their place, for him */
  private aside(him: Comer, x: number, z: number, now: Moved): readonly [number, number] {
    const pace = Math.hypot(him.vx, him.vz), rx = x - him.x, rz = z - him.z;
    if (Math.hypot(rx, rz) > CLEAR + SEES * Math.max(pace, 1)) return [0, 0];
    let nx: number, nz: number, off: number;
    if (pace > SLOW) {
      const ux = him.vx / pace, uz = him.vz / pace, ahead = rx * ux + rz * uz;
      if (ahead < -0.5 || ahead > SEES * pace + 0.5) return [0, 0];
      nx = -uz; nz = ux; off = rx * nx + rz * nz;
      // (whoever has begun to go one way goes on that way)
      const side = Math.abs(off) > 0.12 ? Math.sign(off) : Math.sign(now.x * nx + now.z * nz) || (x * nx >= 0 ? 1 : -1);
      if (side < 0) { nx = -nx; nz = -nz; off = -off; }
    } else { off = Math.hypot(rx, rz); if (off < 1e-3) { nx = x >= 0 ? 1 : -1; nz = 0; } else { nx = rx / off; nz = rz / off; } }
    let by = CLEAR - off;
    if (by <= 0) return [0, 0];
    // never into the counters: as far as there is room
    const at = x + nx * by, edge = Math.max(this.most, Math.abs(x));
    if (Math.abs(at) > edge && Math.abs(nx) > 1e-3) by = Math.max(0, (Math.sign(at) * edge - x) / nx);
    return [nx * by, nz * by];
  }
}
