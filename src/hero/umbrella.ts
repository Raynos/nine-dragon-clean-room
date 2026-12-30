import { DynamicDrawUsage, type BufferAttribute, type BufferGeometry } from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Canopy, RIB } from '../move/canopy';
import { Cut, JOINT, SHADE, umbrellaGeo } from './props';

const STAY2 = (JOINT.r - .016) ** 2 + (JOINT.y - SHADE.runner) ** 2;
const TOP = SHADE.hub;

// The canopy has packed xyz streams and a fixed triangle list. Accumulate
// the same area weights as BufferGeometry directly into the upload buffer.
function canopyNormals(p: BufferAttribute['array'], faces: ArrayLike<number>, n: BufferAttribute['array']): void {
  n.fill(0);
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i] * 3, b = faces[i + 1] * 3, c = faces[i + 2] * 3;
    const ux = p[c] - p[b], uy = p[c + 1] - p[b + 1], uz = p[c + 2] - p[b + 2];
    const vx = p[a] - p[b], vy = p[a + 1] - p[b + 1], vz = p[a + 2] - p[b + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z;
    n[b] += x; n[b + 1] += y; n[b + 2] += z;
    n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i], y = n[i + 1], z = n[i + 2];
    const k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    n[i] = x * k; n[i + 1] = y * k; n[i + 2] = z * k;
  }
}

/** Fold each radial section about the ferrule. Keep the stretcher the
 * same length to recover the runner height. Nothing scales the handle.
 * One moving vertex stream. No solver or uploads when stowed. */
export class UmbrellaFrame {
  readonly layout = new Cut();
  readonly geometry: BufferGeometry;
  private readonly p: BufferAttribute;
  private readonly normal: BufferAttribute;
  private readonly rest: Float32Array;
  private readonly radial: Float32Array;
  private readonly air = new Canopy();
  private phase = 0;

  constructor(private readonly s: number, phone: boolean) {
    const geo = umbrellaGeo(s, phone, this.layout);
    const mesh = this.geometry = geo.toGeometry();
    this.p = mesh.getAttribute('position') as BufferAttribute;
    this.p.setUsage(DynamicDrawUsage);
    this.normal = (mesh.getAttribute('normal') as BufferAttribute).setUsage(DynamicDrawUsage);
    this.rest = new Float32Array(geo.pos);
    const b = this.radial = new Float32Array(this.layout.runner * 5);
    for (let i = 0; i < this.layout.runner; i++) {
      const x = geo.pos[i * 3]!, z = geo.pos[i * 3 + 2]!, r = Math.hypot(x, z);
      const a = Math.atan2(x, z), t = r / (s * SHADE.radius);
      b[i * 5] = r;
      b[i * 5 + 1] = x / r;
      b[i * 5 + 2] = z / r;
      b[i * 5 + 3] = t > .45 ? ((t - .45) / .55) ** 2 : 0;
      b[i * 5 + 4] = i < this.layout.cloth ? Math.abs(Math.sin(a * SHADE.ribs * .5)) : 0;
    }
  }
  stow(): void { this.air.fold(); this.phase = 0; }
  update(dt: number, open: number, v: Vec, facing: number): void {
    const { air, layout, s, rest, radial } = this;
    air.open(dt, v);
    this.phase += dt * (12.6 + 22 * air.flow);
    const u = 1 - open;
    const angle = u * RIB.fold;
    const c = Math.cos(angle), d = Math.sin(angle), top = TOP * s;
    const jr = JOINT.r * c - (TOP - JOINT.y) * d;
    const jy = TOP - JOINT.r * d - (TOP - JOINT.y) * c;
    const slide = s * (jy - Math.sqrt(STAY2 - (jr - .016) ** 2) - SHADE.runner);
    const wave = Math.sin(this.phase), cross = Math.cos(this.phase);
    const left = air.lagX * Math.cos(facing) - air.lagZ * Math.sin(facing);
    const fore = air.lagX * Math.sin(facing) + air.lagZ * Math.cos(facing);
    const billow = .016 * air.flow + air.snap * .028 * wave;
    const fringe = .009 * air.flow + .006 * air.load;
    const points = this.p.array;
    for (let i = 0, j = 0, k = 0; i < layout.runner; i++, j += 3, k += 5) {
      const x = radial[k + 1], z = radial[k + 2], r = radial[k], y = rest[j + 1] - top;
      const gust = billow + .016 * (left * x + fore * z) + fringe * (x * cross + z * wave) * radial[k + 4];
      const lift = open * s * radial[k + 3] * gust;
      const w = r * c + y * d + lift * .36;
      points[j] = x * w;
      points[j + 1] = top - r * d + y * c + lift;
      points[j + 2] = z * w;
    }
    for (const i of layout.stays) {
      const j = i * 3;
      points[j] = rest[j]; points[j + 1] = rest[j + 1] + slide; points[j + 2] = rest[j + 2];
    }
    for (let i = layout.runner; i < layout.fixed; i++) points[i * 3 + 1] = rest[i * 3 + 1] + slide;
    this.p.needsUpdate = true;
    canopyNormals(points, this.geometry.index!.array, this.normal.array);
    this.normal.needsUpdate = true;
  }
}
