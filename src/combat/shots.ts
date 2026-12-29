// Everything that flies. Each projectile sweeps the distance it covers in a tick.
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import type { RangedId } from './data';
import type { Tell } from './events';

export interface ShotSpec {
  by: Foe | 'hero'; p: Vec; d: Vec; speed: number; far: number; r: number;
  weapon?: RangedId;
  gravity?: number;
  tell?: Tell;
  onHero?(): void;
  onFoe?(f: Foe, at: Vec): void;
  /** An unscripted shot may only hit a hostile. */
  accepts?(f: Foe): boolean;
  /** A practice target tests the same swept span as a body, after cover. */
  target?(p: Vec, d: Vec, reach: number): { t: number; hit(): void } | null;
  onEnd?(at: Vec): void;
  charged?: boolean;
}
export interface Shot extends ShotSpec { went: number }
const point = (p: Vec, d: Vec, n: number): Vec => ({ x: p.x + d.x * n, y: p.y + d.y * n, z: p.z + d.z * n });

/** closest approach of the segment a..a+d*l to the upright line x,z from y0 to y1: distance, and where along */
export function nearUpright(a: Vec, d: Vec, l: number, x: number, z: number, y0: number, y1: number): { dist: number; t: number; y: number } {
  // level first, then hold the height to the upright's ends and look again along the segment
  const hh = d.x * d.x + d.z * d.z;
  let t = hh > 1e-9 ? ((x - a.x) * d.x + (z - a.z) * d.z) / hh : 0;
  t = Math.min(l, Math.max(0, t));
  for (let i = 0; i < 2; i++) {
    const y = Math.min(y1, Math.max(y0, a.y + d.y * t));
    t = Math.min(l, Math.max(0, (x - a.x) * d.x + (y - a.y) * d.y + (z - a.z) * d.z));
  }
  const y = Math.min(y1, Math.max(y0, a.y + d.y * t));
  return { dist: Math.hypot(a.x + d.x * t - x, a.y + d.y * t - y, a.z + d.z * t - z), t, y };
}

export class Shots {
  readonly live: Shot[] = [];
  constructor(private phys: Physics, private hero: () => Vec, private foes: () => readonly Foe[], private smoky: (p: Vec) => boolean) {}

  fire(s: ShotSpec): Shot {
    const shot: Shot = { ...s, p: { ...s.p }, d: { ...s.d }, went: 0 };
    this.live.push(shot);
    return shot;
  }

  /** Test the short span from the capsule to the shot before accepting a graze.
   * Its swept radius can overlap a body through thin cover even when its line stops at the wall. */
  private contact(p: Vec, d: Vec, body: Vec, n: ReturnType<typeof nearUpright>, reach: number): boolean {
    if (n.dist > reach) return false;
    if (n.dist < 1e-6) return true;
    const q = point(p, d, n.t);
    return !this.phys.cast(body.x, n.y, body.z, (q.x - body.x) / n.dist, (q.y - n.y) / n.dist, (q.z - body.z) / n.dist, n.dist);
  }

  /** A rail discharge traverses its whole line in one tick, stopping at cover, smoke or its last target. */
  ray(p: Vec, d: Vec, range: number, radius: number, limit: number): { to: Vec; hits: { foe: Foe; at: Vec }[] } {
    const wall = this.phys.cast(p.x, p.y, p.z, d.x, d.y, d.z, range);
    let far = wall?.t ?? range;
    for (let t = 0; t < far; t += .6) {
      if (this.smoky(point(p, d, t))) { far = t; break; }
    }
    const candidates: { foe: Foe; t: number }[] = [];
    for (const foe of this.foes()) {
      if (!foe.open) continue;
      const r = foe.kind.radius, n = nearUpright(p, d, far, foe.pos.x, foe.pos.z, foe.pos.y + r, foe.pos.y + foe.kind.height - r);
      if (n.t < far && this.contact(p, d, foe.pos, n, r + radius)) candidates.push({ foe, t: n.t });
    }
    const first = candidates.sort((a, b) => a.t - b.t).slice(0, limit);
    return { to: point(p, d, first.length === limit ? first[limit - 1].t : far), hits: first.map(({ foe, t }) => ({ foe, at: point(p, d, t) })) };
  }
  /** An encounter which leaves the train cannot leave a hostile shot or an attack slot behind. */
  discard(by: Foe): void {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const shot = this.live[i];
      if (shot.by !== by) continue;
      if (shot.tell) shot.tell.flying--;
      this.live.splice(i, 1);
    }
  }

  tick(): void {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const s = this.live[i];
      if (s.gravity) {
        const dx = s.d.x * s.speed, dy = s.d.y * s.speed - s.gravity * M.tick, dz = s.d.z * s.speed;
        s.speed = Math.hypot(dx, dy, dz);
        s.d = { x: dx / s.speed, y: dy / s.speed, z: dz / s.speed };
      }
      const l = Math.min(s.speed * M.tick, s.far - s.went);
      const wall = this.phys.cast(s.p.x, s.p.y, s.p.z, s.d.x, s.d.y, s.d.z, l);
      let reach = wall ? wall.t : l, over = !!wall;
      if (s.by === 'hero') {
        let hit: Foe | null = null;
        for (const f of this.foes()) {
          if (!f.open || (s.accepts && !s.accepts(f))) continue;
          const r = f.kind.radius, n = nearUpright(s.p, s.d, reach, f.pos.x, f.pos.z, f.pos.y + r, f.pos.y + f.kind.height - r);
          if (this.contact(s.p, s.d, f.pos, n, r + s.r)) { hit = f; reach = n.t; }
        }
        const target = s.target?.(s.p, s.d, reach);
        if (target && target.t >= 0 && target.t <= reach) { over = true; reach = target.t; target.hit(); }
        else if (hit) { over = true; s.onFoe?.(hit, point(s.p, s.d, reach)); }
      } else {
        const h = this.hero(), r = M.bodyRadius, n = nearUpright(s.p, s.d, reach, h.x, h.z, h.y + r, h.y + r + 2 * M.bodyHalfHeight);
        if (this.contact(s.p, s.d, h, n, r + s.r)) { over = true; reach = n.t; s.onHero?.(); }
      }
      s.p = point(s.p, s.d, reach);
      s.went += l;
      if (!over && s.went < s.far - 1e-6 && !this.smoky(s.p)) continue;
      s.onEnd?.(wall && reach === wall.t ? point(s.p, s.d, -.1) : s.p);
      if (s.tell) s.tell.flying--;
      this.live.splice(i, 1);
    }
  }
  clear(): void { for (const s of this.live) if (s.tell) s.tell.flying--; this.live.length = 0; }
}
