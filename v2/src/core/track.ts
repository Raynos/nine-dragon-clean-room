// A line through the city that a ride runs along: corners in space, rounded, walked by distance. It may climb
// and bend both at once; a lift's is a plain upright line. Plain numbers.
import type { Vec } from './hook';
import type { Quat } from './physics';

export interface TrackPoint extends Vec { /** unit direction of travel */ dx: number; dy: number; dz: number }

/** the turn that points +z along a direction, level across */
export function along(d: { dx: number; dy: number; dz: number }): Quat {
  const y = Math.atan2(d.dx, d.dz) / 2, x = -Math.asin(Math.max(-1, Math.min(1, d.dy))) / 2;
  return { w: Math.cos(y) * Math.cos(x), x: Math.cos(y) * Math.sin(x), y: Math.sin(y) * Math.cos(x), z: -Math.sin(y) * Math.sin(x) };
}

const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add = (a: Vec, b: Vec, k: number): Vec => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const len = (a: Vec) => Math.hypot(a.x, a.y, a.z);
const unit = (a: Vec): Vec => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
/** metres between the points of a bend */
const FINE = 0.5;

export class Track {
  readonly length: number;
  private readonly pts: { p: Vec; d: Vec; s: number }[] = [];

  /** `radius`: of every bend, less where the legs are too short for it */
  constructor(corners: readonly Vec[], readonly loop = false, radius = 0) {
    const n = corners.length;
    if (n < 2) throw new Error('a track needs two corners');
    const push = (p: Vec, d: Vec) => {
      const last = this.pts[this.pts.length - 1];
      this.pts.push({ p, d, s: last ? last.s + len(sub(p, last.p)) : 0 });
    };
    for (let i = 0; i < n; i++) {
      const P = corners[i], inLeg = loop || i > 0 ? sub(P, corners[(i + n - 1) % n]) : null, outLeg = loop || i < n - 1 ? sub(corners[(i + 1) % n], P) : null;
      if (!inLeg || !outLeg) { push(P, unit((inLeg ?? outLeg)!)); continue; }
      const a = unit(inLeg), b = unit(outLeg);
      const bend = Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z)));
      const trim = Math.min(radius * Math.tan(bend / 2), len(inLeg) / 2, len(outLeg) / 2);
      if (bend < 1e-4 || trim < 1e-4) { push(P, a); push(P, b); continue; }
      const r = trim / Math.tan(bend / 2), from = add(P, a, -trim);
      const mid = add(P, unit(sub(b, a)), r / Math.cos(bend / 2)), inward = unit(sub(mid, from));
      const steps = Math.max(2, Math.ceil((r * bend) / FINE));
      for (let k = 0; k <= steps; k++) {
        const f = (bend * k) / steps, c = Math.cos(f), s = Math.sin(f);
        push(add(add(mid, inward, -r * c), a, r * s), unit(add({ x: a.x * c, y: a.y * c, z: a.z * c }, inward, s)));
      }
    }
    if (loop) push(this.pts[0].p, this.pts[0].d);
    this.length = this.pts[this.pts.length - 1].s;
  }

  /** where `s` metres along is: round and round a loop, straight on past the ends of a line (a train stands half over them) */
  at(s: number): TrackPoint {
    const L = this.length, t = this.loop ? ((s % L) + L) % L : s;
    let lo = 0, hi = this.pts.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.pts[m].s <= t) lo = m; else hi = m; }
    const A = this.pts[lo], B = this.pts[hi], k = B.s > A.s ? (t - A.s) / (B.s - A.s) : 0;
    const p = add(A.p, sub(B.p, A.p), k), d = unit(add(A.d, sub(B.d, A.d), k));
    return { ...p, dx: d.x, dy: d.y, dz: d.z };
  }

  /** the distance along at which the track passes nearest to p, and how near */
  nearest(p: Vec): { s: number; off: number } {
    let s = 0, off = Infinity;
    for (let i = 1; i < this.pts.length; i++) {
      const A = this.pts[i - 1], B = this.pts[i], l = B.s - A.s;
      if (l <= 0) continue;
      const u = sub(B.p, A.p), w = sub(p, A.p), k = Math.max(0, Math.min(1, (u.x * w.x + u.y * w.y + u.z * w.z) / (l * l)));
      const d = len(sub(p, add(A.p, u, k)));
      if (d < off) { off = d; s = A.s + l * k; }
    }
    return { s, off };
  }
}
