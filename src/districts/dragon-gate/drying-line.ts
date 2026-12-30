import type { Parted } from '../../look/market/states';
import type { Passing } from './garlands';
import { clamp, smooth } from '../../core/rng';
import { CLOTHESLINES } from './clotheslines';

// The nine spans of line() at walking distance. Length and sag in metres.
const N = 9;
type Span = typeof CLOTHESLINES[number];

/** Integrate a damped transverse wave on the wire at the same 60 Hz as the
 * garments. A taut cord swings up as it swings out, taking up the sag. */
export class DryingLine {
  private readonly samples: Float32Array;
  private readonly length: number;
  private readonly x: number;
  private readonly z: number;
  private old = new Float32Array(N+1);
  private now = new Float32Array(N+1);
  private next = new Float32Array(N+1);

  constructor(private readonly span: Span, private readonly first: number, to: number,
      private readonly start: Float32Array) {
    const { a, b } = span, dx = b[0] - a[0], dz = b[2] - a[2];
    this.length = Math.hypot(dx, dz);
    this.x = dx / this.length; this.z = dz / this.length;
    this.samples = new Float32Array(to - first);
    for (let j = first; j < to; j++) {
      const x = start[3*j]! - a[0], z = start[3*j+2]! - a[2];
      const t = N * (this.x * x + this.z * z) / this.length;
      this.samples[j-first] = t < .003 ? 0 : t > N - .003 ? N : t;
    }
  }

  static of(parts: Parted['parts'], start: Float32Array): DryingLine[] {
    const out: DryingLine[] = [];
    for (const span of CLOTHESLINES) {
      const part = parts.find(p => p[0] === span.name);
      if (part) out.push(new DryingLine(span, part[3], part[4], start));
    }
    return out;
  }

  private touch(h: Passing): void {
    const { a, b } = this.span, x = h.pos.x - a[0], z = h.pos.z - a[2];
    const t = (this.x*x + this.z*z) / this.length;
    if (t < .09 || t > .91) return;
    const across = z*this.x - x*this.z;
    if (Math.abs(across) > 2.8) return;
    const at = t*N, i = Math.floor(at), u = at-i;
    const off = (1-u)*this.next[i]! + u*this.next[i+1]!;
    const height = a[1] + t*(b[1]-a[1]) - .05*this.length*Math.sin(Math.PI*t) + lift(off);
    // Feel the rising air ahead of the crown. As the rim passes, the
    // rider's shoulders keep the line out until it can spring back.
    const dy = height - h.pos.y;
    const speed = Math.min(1, Math.abs(h.vel.y)*.1);
    const rim = h.open * 1.37 * smooth(1.34 + speed*.37, .42, Math.abs(dy - 2.46));
    const shoulders = .62 * smooth(1.67, .67, Math.abs(dy - 1.13));
    const radius = Math.max(rim, shoulders), contact = off - across;
    if (Math.abs(contact) >= radius) return;
    const correction = (contact < 0 ? -radius : radius) - contact;
    // Give the impulse to the neighbouring spans too. A hat pressing
    // midway between two knots must move both of them by the full gap.
    const weight = (j: number) => Math.max(0, 1 - Math.abs(j-at)*.29);
    const gain = correction / ((1-u)*weight(i) + u*weight(i+1));
    for (let j = 1; j < N; j++) {
      const d = gain * weight(j);
      this.next[j]! += d;
      this.now[j]! += .82*d;
    }
  }

  step(h: Passing | undefined, rest: Float32Array, p: Float32Array, last: Float32Array, free: Float32Array): void {
    const { old, now, next, start, samples } = this;
    for (let i = 1; i < N; i++) {
      const bend = now[i-1]! + now[i+1]! - 2*now[i]!;
      next[i] = now[i]! + .936*(now[i]!-old[i]!) + .136*bend - .005*now[i]!;
    }
    if (h) this.touch(h);
    for (let i = 1; i < N; i++) next[i] = clamp(next[i]!, -1.55, 1.55);
    this.old = now; this.now = next; this.next = old;

    for (let k = 0; k < samples.length; k++) {
      const t = samples[k]!, i = Math.min(N-1, Math.floor(t)), u = t-i;
      const move = (1-u)*next[i]! + u*next[i+1]!;
      const rise = (1-u)*lift(next[i]!) + u*lift(next[i+1]!);
      const point = this.first + k, j = 3*point;
      const x = start[j]! - move*this.z, y = start[j+1]! + rise, z = start[j+2]! + move*this.x;
      const take = 1 - .81*free[point]!;
      const dx = (x - rest[j]!)*take, dy = (y - rest[j+1]!)*take, dz = (z - rest[j+2]!)*take;
      rest[j] = x; rest[j+1] = y; rest[j+2] = z;
      p[j]! += dx; p[j+1]! += dy; p[j+2]! += dz;
      last[j]! += dx; last[j+1]! += dy; last[j+2]! += dz;
    }
  }
}

function lift(d: number): number {
  return .32 * d*d;
}
