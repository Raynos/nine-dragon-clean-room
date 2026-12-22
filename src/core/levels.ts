// Streets lie over streets, some only 3 m apart. Whoever asks "what is near?" asks it here, so that the floor above or
// below is never taken for this one. (B17)
import type { Vec } from './hook';

/** feet further apart in height than this are on two levels (m): half of the closest two streets */
export const OTHER = 1.5;
/** a metre up or down counts as so many along: there is a stair to find first (a guess: a stair of 1 in 2, there and back) */
const CLIMB = 4;

/** do two pairs of feet stand on one floor? */
export const oneFloor = (a: Vec, b: Vec): boolean => Math.abs(a.y - b.y) < OTHER;
/** would two bodies stand in one another: nearer than `r` from above, and on one floor */
export const crowds = (a: Vec, b: Vec, r: number): boolean => oneFloor(a, b) && Math.hypot(a.x - b.x, a.z - b.z) < r;
/** how far it is to go, as one who walks: height costs more than ground */
export const wayTo = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, (a.y - b.y) * CLIMB, a.z - b.z);

/** which of these is nearest for one who walks; -1: none. `ok` leaves some out */
export function nearestOf(from: Vec, all: readonly Vec[], ok: (i: number) => boolean = () => true): number {
  let best = -1, far = Infinity;
  for (let i = 0; i < all.length; i++) { if (!ok(i)) continue; const d = wayTo(from, all[i]); if (d < far) { best = i; far = d; } }
  return best;
}

interface Ray { cast(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number): { t: number } | null }
/** Who has something in sight, with no floor or wall between. Asked every frame for a crowd, so an answer is kept for
 *  `KEEP` askings: one ray each, about 0.003 ms, twice a second. */
const KEEP = 30;
export class InSight {
  private readonly known = new Map<string, { yes: boolean; left: number }>();
  /** `slack`: the thing itself is this big, and may stop the ray (m) */
  ask(id: string, eye: Vec, at: Vec, phys: Ray | undefined, slack = 4): boolean {
    if (!phys) return true;
    const was = this.known.get(id);
    if (was && was.left-- > 0) return was.yes;
    const dx = at.x - eye.x, dy = at.y - eye.y, dz = at.z - eye.z, d = Math.hypot(dx, dy, dz);
    const yes = d <= slack || !phys.cast(eye.x, eye.y, eye.z, dx / d, dy / d, dz / d, d - slack);
    this.known.set(id, { yes, left: KEEP });
    return yes;
  }
  /** what they looked at is gone */
  clear(): void { if (this.known.size) this.known.clear(); }
}
