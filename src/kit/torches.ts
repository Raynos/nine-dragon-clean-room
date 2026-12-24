// Torches that search a wall, and washing lines to put between them and you (K7: M2, step 1). Also for any lamp that looks
// for somebody: a guard's, a drone's, a searchlight's.
//
// Cost: one ray a torch a tick; the whole logic of the climbing room is 0.2 ms. Drawn: a cone and a spot each, two draws.
import type { Vec } from '../core/hook';
import type { Place } from '../core/place';
import { clamp } from '../core/rng';
import { M } from '../metrics';
import { K } from './numbers';

export interface Torch {
  id: string; from: Vec;
  /** where it looks, one after the other, and how long it takes over the round (s) */
  over: readonly Vec[]; round: number;
  /** half the width of its light (rad), and how far it carries (m) */
  half: number; far: number;
}
export interface Line { id: string; /** its two ends */ a: Vec; b: Vec; /** how far the sheets hang (m) */ drop: number }

const DT = M.tick;
export class Torches {
  t = 0;
  /** how much each has of him, 0 to 1. At 1 there is a shout, and a bolt; under 0 whoever shot is loading again */
  readonly has: number[];
  readonly aim: Vec[];
  /** seconds a cut line's sheets still hang there */
  readonly down = new Map<string, number>();
  /** in a light now */
  lit = false;
  onSeen: ((t: Torch) => void) | null = null;
  constructor(private readonly place: Place, readonly torches: readonly Torch[], readonly lines: readonly Line[] = []) {
    this.has = torches.map(() => 0); this.aim = torches.map((t) => ({ ...t.over[0] }));
  }
  tick(at: Vec): void {
    this.t += DT; this.lit = false;
    for (const [id, s] of this.down) if (s > DT) this.down.set(id, s - DT); else this.down.set(id, 0);
    this.torches.forEach((o, i) => {
      // it rests a moment at each place and moves on
      const n = o.over.length, u = ((this.t / o.round) % 1) * n, k = Math.floor(u), f = clamp((u - k - 0.25) / 0.75, 0, 1), e = f * f * (3 - 2 * f), a = o.over[k], b = o.over[(k + 1) % n], aim = this.aim[i];
      aim.x = a.x + (b.x - a.x) * e; aim.y = a.y + (b.y - a.y) * e; aim.z = a.z + (b.z - a.z) * e;
      if (this.sees(i, at)) { this.lit = true; this.has[i] += DT / K.torchSees; if (this.has[i] >= 1) { this.has[i] = -K.torchLoads / K.torchSees; this.onSeen?.(o); } }
      else this.has[i] = this.has[i] < 0 ? Math.min(0, this.has[i] + DT / K.torchSees) : Math.max(0, this.has[i] - (DT / K.torchSees) * K.torchForget);
    });
  }
  private sees(i: number, at: Vec): boolean {
    const o = this.torches[i], a = this.aim[i], dx = at.x - o.from.x, dy = at.y - o.from.y, dz = at.z - o.from.z, d = Math.hypot(dx, dy, dz);
    if (d > o.far) return false;
    const l = Math.hypot(a.x - o.from.x, a.y - o.from.y, a.z - o.from.z), dot = (dx * (a.x - o.from.x) + dy * (a.y - o.from.y) + dz * (a.z - o.from.z)) / (d * l);
    if (dot < Math.cos(o.half)) return false;
    if (this.lines.some((s) => (this.down.get(s.id) ?? 0) > 0 && crosses(s, o.from, at))) return false;
    return !this.place.phys.cast(o.from.x, o.from.y, o.from.z, dx / d, dy / d, dz / d, d - 0.5);
  }
  /** the line he could cut from here */
  near(at: Vec): Line | null {
    return this.lines.find((l) => !this.down.has(l.id) && Math.hypot(clamp(at.x, Math.min(l.a.x, l.b.x), Math.max(l.a.x, l.b.x)) - at.x, l.a.y - at.y, clamp(at.z, Math.min(l.a.z, l.b.z), Math.max(l.a.z, l.b.z)) - at.z) < K.sheetReach) ?? null;
  }
  cut(l: Line): void { this.down.set(l.id, K.sheetTime); }
}
/** does the way from the light to him go through the hanging sheets? */
function crosses(s: Line, a: Vec, b: Vec): boolean {
  const nx = s.b.z - s.a.z, nz = -(s.b.x - s.a.x), da = (a.x - s.a.x) * nx + (a.z - s.a.z) * nz, db = (b.x - s.a.x) * nx + (b.z - s.a.z) * nz;
  if (da * db >= 0) return false;
  const k = da / (da - db), x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k;
  const lx = s.b.x - s.a.x, lz = s.b.z - s.a.z, u = ((x - s.a.x) * lx + (z - s.a.z) * lz) / (lx * lx + lz * lz);
  return u > -0.02 && u < 1.02 && y < s.a.y + 0.2 && y > s.a.y - s.drop - 0.2;
}
