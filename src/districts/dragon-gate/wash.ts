import { DynamicDrawUsage, type BufferAttribute, type BufferGeometry } from 'three/webgpu';
import { clamp, smooth } from '../../core/rng';
import type { Parted } from '../../look/market/states';
import type { Passing, Rattle } from './garlands';
import { DryingLine } from './drying-line';

const DT = 1 / 60;
const GRAVITY = 9.81;

/** Accumulate triangle area vectors. The mesh is indexed and both
 * sides of a piece share the same stitches. */
export function normals(p: Float32Array, tris: ArrayLike<number>, n: Float32Array) {
  n.fill(0);
  for (let j = 0; j < tris.length; j += 3) {
    const a = 3*tris[j]!, b = 3*tris[j+1]!, c = 3*tris[j+2]!;
    const x = p[b]! - p[a]!, y = p[b+1]! - p[a+1]!, z = p[b+2]! - p[a+2]!;
    const u = p[c]! - p[a]!, v = p[c+1]! - p[a+1]!, w = p[c+2]! - p[a+2]!;
    const i = y*w-z*v, k = z*u-x*w, l = x*v-y*u;
    n[a]! += i; n[a+1]! += k; n[a+2]! += l;
    n[b]! += i; n[b+1]! += k; n[b+2]! += l;
    n[c]! += i; n[c+1]! += k; n[c+2]! += l;
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i]!, y = n[i+1]!, z = n[i+2]!;
    const f = 1 / Math.sqrt(x*x + y*y + z*z + 1e-20);
    n[i] = x*f; n[i+1] = y*f; n[i+2] = z*f;
  }
}

/** The actual cuts, including the sleeves and the slit in each pair
 * of trousers, take the load. Each stitch has a rest length. Across
 * a shared seam a much weaker tie resists folding back on itself. */
export class Wash {
  private readonly wires: DryingLine[];
  private readonly p: Float32Array;
  private readonly last: Float32Array;
  private readonly rest: Float32Array;
  private readonly free: Float32Array;
  private readonly breeze: Float32Array;
  private readonly here: Float32Array;
  private readonly initial: Float32Array;
  private readonly detail: Int8Array;
  private readonly edges: Float32Array;
  private time = 0;
  private left = 0;
  private hush = 0;

  constructor(readonly g: BufferGeometry, moving?: Parted['parts']) {
    const position = g.getAttribute('position') as BufferAttribute;
    const normal = g.getAttribute('normal') as BufferAttribute;
    position.setUsage(DynamicDrawUsage);
    normal.setUsage(DynamicDrawUsage);
    g.userData.writes = ['position', 'normal'];
    const p = this.p = position.array as Float32Array;
    this.wires = moving ? DryingLine.of(moving, p.slice()) : [];
    this.last = p.slice(); this.rest = p.slice();
    this.here = new Float32Array(p.length);
    this.initial = new Float32Array(p.length);
    this.detail = (normal.array as Int8Array).slice();
    const free = this.free = new Float32Array(position.count);
    const wind = g.getAttribute('aWind'), breeze = this.breeze = new Float32Array(position.count * 2);
    for (let i = 0; i < free.length; i++) {
      const phase = 6.283 * wind.getY(i) + .4*p[i*3]! + .34*p[i*3+2]!;
      breeze[i*2] = Math.cos(phase); breeze[i*2+1] = Math.sin(phase);
      free[i] = smooth(.042, .139, wind.getX(i));
    }
    const tris = g.index!.array;
    normals(p, tris, this.initial);
    // The wire and pegs share their corners around the entire section.
    // Take the outward direction there instead of picking one flat side.
    if (moving) for (let i = 0; i < position.count; i++) if (wind.getZ(i) > .99) {
      for (let axis = 0; axis < 3; axis++) {
        const k = 4*i + axis;
        normal.array[k] = this.detail[k] = Math.round(this.initial[3*i + axis]! * 127);
      }
    }
    const edges: number[] = [], opposite = new Map<number, number>();
    const stitch = (a: number, b: number, k: number) => {
      const pull = free[a]! + free[b]!;
      if (pull <= 0) return;
      const i = a*3, j = b*3;
      const len = Math.hypot(p[i]! - p[j]!, p[i+1]! - p[j+1]!, p[i+2]! - p[j+2]!);
      edges.push(i, j, len, k * free[a]! / pull, k * free[b]! / pull);
    };
    for (let i = 0; i < tris.length; i += 3) for (let k = 0; k < 3; k++) {
      const a = tris[i+k]!, b = tris[i+(k+1)%3]!, third = tris[i+(k+2)%3]!;
      const id = Math.min(a,b) * position.count + Math.max(a,b);
      const other = opposite.get(id);
      if (other === undefined) { opposite.set(id, third); stitch(a,b,.96); }
      else stitch(other,third,.215);
    }
    this.edges = new Float32Array(edges);
    g.computeBoundingSphere();
    g.boundingSphere!.radius += 2;
  }

  tick(dt: number, actor?: Passing, hear?: Rattle): void {
    if (!(dt > 0)) return;
    this.left += Math.min(.0834, dt);
    if (this.left < DT) return;
    for (; this.left >= DT; this.left -= DT) {
      this.time += DT;
      this.step(actor, hear);
      this.pull(false);
      this.pull(true);
    }
    this.crease();
    (this.g.attributes.position as BufferAttribute).needsUpdate = true;
    (this.g.attributes.normal as BufferAttribute).needsUpdate = true;
  }

  private step(h?: Passing, hear?: Rattle): void {
    const { p, rest, last, free, breeze, time } = this;
    for (const wire of this.wires) wire.step(h, rest, p, last, free);
    const breezeX = Math.cos(time * 2.04), breezeZ = Math.sin(time * 2.04);
    const speed = h ? Math.min(26, Math.hypot(h.vel.x, h.vel.y, h.vel.z)) : 0;
    const near = h && h.pos.y < 246 && h.pos.y > 233 && Math.abs(h.pos.x - 1) < 12 && Math.abs(h.pos.z - 114) < 12;
    for (let j = 0; j < free.length; j++) {
      const k = free[j]!;
      if (!k) continue;
      const i = j*3, x = p[i]!, y = p[i+1]!, z = p[i+2]!;
      const wind = breeze[2*j]! * breezeX + breeze[2*j+1]! * breezeZ;
      let fx = .7 - wind*1.3, fy = -GRAVITY, fz = .56 + wind*1.66;
      if (near) {
        const dx = x-h.pos.x, dz = z-h.pos.z, dy = y-h.pos.y-1.24-.92*h.open;
        const r2 = dx*dx + dz*dz;
        if (r2 < 10 && Math.abs(dy) < 2.8) {
          const r = Math.sqrt(r2 + .002), wash = smooth(3.12, .3, r) * smooth(2.77, .34, Math.abs(dy));
          const shove = (2.65 + h.open*.65) * speed * wash + 58 * smooth(1.12, .35, Math.abs(dy)) * smooth(.75 + h.open * .52, .3, r);
          const f = shove / r;
          fx += dx*f; fy += h.vel.y * .64 * wash; fz += dz*f;
          if (hear && wash*speed > 5 && time > this.hush) { this.hush = time + .58; hear({ x, y, z }); }
        }
      }
      const a = DT*DT*k;
      p[i] = x + (x-last[i]!)*.951 + (fx + (rest[i]!-x)*29) * a;
      p[i+1] = y + (y-last[i+1]!)*.951 + (fy + (rest[i+1]!-y)*29) * a;
      p[i+2] = z + (z-last[i+2]!)*.951 + (fz + (rest[i+2]!-z)*29) * a;
      last[i] = x; last[i+1] = y; last[i+2] = z;
    }
  }

  private pull(back: boolean): void {
    const p = this.p, e = this.edges;
    const end = back ? -5 : e.length, stride = back ? -5 : 5;
    for (let i = back ? e.length - 5 : 0; i !== end; i += stride) {
      const a = e[i]!, b = e[i+1]!;
      const x = p[b]!-p[a]!, y = p[b+1]!-p[a+1]!, z = p[b+2]!-p[a+2]!;
      const f = 1 - e[i+2]! / Math.sqrt(x*x + y*y + z*z + 1e-12);
      const u = f*e[i+3]!, v = f*e[i+4]!;
      p[a]! += u*x; p[a+1]! += u*y; p[a+2]! += u*z;
      p[b]! -= v*x; p[b+1]! -= v*y; p[b+2]! -= v*z;
    }
  }

  private crease(): void {
    const { p, g, initial: a, here: b, detail } = this, dst = g.attributes.normal!.array;
    normals(p, g.index!.array, b);
    // Carry the artist's finer folds on top of the geometric ones.
    for (let i = 0, j = 0; i < b.length; i += 3, j += 4) {
      const x = detail[j]! + 127 * (b[i]! - a[i]!);
      const y = detail[j+1]! + 127 * (b[i+1]! - a[i+1]!);
      const z = detail[j+2]! + 127 * (b[i+2]! - a[i+2]!);
      const f = 127 / Math.sqrt(x*x + y*y + z*z + 1e-7);
      dst[j] = Math.round(clamp(x*f, -127, 127)); dst[j+1] = Math.round(clamp(y*f, -127, 127)); dst[j+2] = Math.round(clamp(z*f, -127, 127));
    }
  }
}
