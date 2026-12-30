// The shadows people throw on the floor of a street with many lamps: soft, one away from each of the two lamps that light them
// most, as dark as that lamp's share of the light, and a dark place under the feet. One draw for everybody, drawn once and
// not once a lamp. The city has its own grid. Elsewhere, look for point and spot lights in this scene.
import * as THREE from 'three/webgpu';
import type { Near } from '../look/light/near';
import { attribute, exp, float, max, mix, smoothstep, uv, vec3, vec4 } from 'three/tsl';

/** how much light comes from everywhere, beside the lamps' (the same unit as theirs, at the floor) */
const ROUND = 0.35;
/** the longest shadow (m); and lamps lower than this light faces, not floors */
const LONG = 2.6, LOW = 2;
const STRIDE = 8;
/** Ground clearance before any view-dependent offset, in metres. */
export const FLOOR_GAP = .012;
interface Lamp { x: number; y: number; z: number; power: number; reach: number }
interface Cast { dx: number; dz: number; long: number; dark: number; flat: number; h: number }
const pair = (): Cast[] => Array.from({ length: 2 }, () => ({ dx: 0, dz: 1, long: .5, dark: 0, flat: 1, h: 3 }));
type Grid = Pick<Near, 'onFloor'>;
const lamps = new WeakMap<THREE.Object3D, Grid>();
/** Bound to this space only. The riders of a car, in their own coordinates, see their own lights. */
export function underLamps(scene: THREE.Object3D, near: Grid): void { lamps.set(scene, near); }

export class FloorShade {
  readonly mesh: THREE.Mesh; readonly material: THREE.MeshBasicNodeMaterial;
  private readonly data: Float32Array; private readonly buf: THREE.InstancedInterleavedBuffer; private readonly geo = new THREE.InstancedBufferGeometry();
  private readonly kept = new Map<string | number, { at: number; now: Cast[]; to: Cast[] }>();
  private grid?: Grid; private lamps: Lamp[] = []; private n = 0; private frame = 0;
  constructor(private readonly most = 220) {
    this.data = new Float32Array(most * STRIDE); this.buf = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
    // (x across, z along, from the feet on)
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 0, 1, -0.5, 0, 1], 3)); this.geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); this.geo.setIndex([0, 2, 1, 0, 3, 2]);
    this.geo.setAttribute('iAt', new THREE.InterleavedBufferAttribute(this.buf, 4, 0)); this.geo.setAttribute('iHow', new THREE.InterleavedBufferAttribute(this.buf, 4, 4)); this.geo.instanceCount = 0;
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const m = (this.material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false })), at: any = attribute('iAt', 'vec4'), how: any = attribute('iHow', 'vec4'), p: any = attribute('position', 'vec3'), long: any = how.z.abs(), blob: any = float(1).sub(smoothstep(-0.01, 0.01, how.z));
    m.name = 'crowd, floor shade';
    // iAt: x, y, z, how dark. iHow: which way (x, z), how long, or less than 0 for the dark place under them
    const a: any = p.x.mul(how.w), b: any = p.z.mul(long.add(0.3)).sub(mix(float(0.15), long.mul(0.5).add(0.15), blob));
    m.positionNode = (vec3 as any)(at.x.add(how.y.mul(a)).add(how.x.mul(b)), at.y, at.z.sub(how.x.mul(a)).add(how.y.mul(b)));
    const u: any = uv().x.sub(0.5).abs().mul(2), v: any = uv().y, far: any = v.mul(long.toVarying());
    // two legs at first, then a body, softer and fainter the farther it falls
    const soft: any = mix(float(0.16), float(0.5), v), half: any = mix(float(0.26), float(0.46), smoothstep(0.25, 0.6, v)), body: any = float(1).sub(smoothstep(half.sub(soft.mul(0.5)), half.add(soft), u)).mul(smoothstep(0, 0.1, v)).mul(float(1).sub(smoothstep(0.55, 1, v))).mul(exp(far.mul(-0.28)));
    const r: any = max(uv().sub(0.5).length().mul(2), 0), spot: any = float(1).sub(smoothstep(0.1, 1, r)).pow(1.6);
    m.colorNode = vec4(0, 0, 0, 1); m.opacityNode = mix(body, spot, blob.toVarying()).mul(at.w.toVarying());
    /* eslint-enable @typescript-eslint/no-explicit-any */
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.name = 'floor shade'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.visible = false;
  }
  /** looks round for the lamps: once in a while is enough */
  private look(scene: THREE.Object3D): void {
    this.lamps = [];
    scene.traverse((o) => {
      const l = o as THREE.PointLight;
      if (!l.visible || !(l.isPointLight || (o as THREE.SpotLight).isSpotLight) || l.intensity < 0.5) return;
      l.getWorldPosition(_v); const { r, g, b } = l.color;
      if (_v.y > LOW) this.lamps.push({ x: _v.x, y: _v.y, z: _v.z, power: l.intensity * (r * 0.21 + g * 0.72 + b * 0.07), reach: l.distance || 30 });
    });
  }
  begin(scene?: THREE.Object3D, gridOnly = false): void {
    this.n = 0; this.grid = scene && lamps.get(scene);
    if (this.frame++ % 90 === 0) {
      if (scene && !this.grid && !gridOnly) this.look(scene);
      for (const [key, k] of this.kept) if (this.frame - k.at > 90) this.kept.delete(key);
    }
  }
  get inCity(): boolean { return !!this.grid; }
  /** somebody `tall`, standing there, `far` from the lens */
  add(key: string, x: number, y: number, z: number, tall: number, far: number): void {
    this.put(x, y, z, 0, 1, -0.5, (this.grid ? .36 : .62) * Math.min(1, Math.max(0, (60 - far) / 30)));
    this.cast(key, x, y, z, tall, far, (dx, dz, long, dark) => this.put(x, y, z, dx, dz, long, dark, .95));
  }
  /** Near the lens, sample every picture. Fade between lamps instead of sweeping a
   * shadow round the body when the nearest two exchange places. */
  cast(key: string | number, x: number, y: number, z: number, tall: number, far: number,
    lay: (dx: number, dz: number, long: number, dark: number, flat: number, height: number) => void): void {
    if (far >= 34 || (!this.grid && !this.lamps.length)) return;
    let k = this.kept.get(key);
    if (!k) this.kept.set(key, (k = { at: 0, now: pair(), to: pair() }));
    if (!k.at || this.frame - k.at >= (far < 8 ? 1 : far < 18 ? 4 : 12)) {
      this.two(x, y, z, tall, k.to);
      if (!k.at) { Object.assign(k.now[0], k.to[0]); Object.assign(k.now[1], k.to[1]); }
      else {
        // Pair each with the direction it had, even if the other is now stronger.
        const [a, b] = k.now, [u, v] = k.to;
        if ((a.dx - b.dx) * (u.dx - v.dx) + (a.dz - b.dz) * (u.dz - v.dz) < 0) k.to.reverse();
      }
      k.at = this.frame;
    }
    const turn = far < 8 ? .55 : .2;
    for (let i = 0; i < 2; i++) {
      const c = k.now[i], t = k.to[i];
      if (!t.dark) c.dark *= .75;
      else if (c.dx * t.dx + c.dz * t.dz > .6) {
        c.dx += (t.dx - c.dx) * turn; c.dz += (t.dz - c.dz) * turn;
        c.flat += (t.flat - c.flat) * turn; c.h += (t.h - c.h) * turn;
        c.long += (t.long - c.long) * turn; c.dark += (t.dark - c.dark) * .25;
      } else if ((c.dark *= .65) < .02) Object.assign(c, t, { dark: .02 });
      if (c.dark > .03) lay(c.dx, c.dz, c.long, c.dark * Math.min(1, (34 - far) / 10), c.flat, c.h);
    }
  }
  /** one sole, so high over the floor (m): the dark line that says it stands there, gone as it lifts */
  sole(x: number, y: number, z: number, facing: number, up: number): void { this.put(x, y, z, Math.sin(facing), Math.cos(facing), -0.06, 0.95 * Math.max(0, 1 - up / 0.09), 0.2); }
  // Keep the two largest contributions with no per-lamp objects or sorting.
  private sum = 0; private tall = 0; private picks = pair();
  private readonly weigh = (dx: number, h: number, dz: number, e: number): void => {
    this.sum += e;
    const [a, b] = this.picks;
    if (e <= b.dark || h < .7) return;
    const flat = Math.sqrt(dx * dx + dz * dz);
    if (flat < .04) return;
    b.dx = dx / flat; b.dz = dz / flat; b.dark = e; b.flat = flat; b.h = h;
    b.long = h > this.tall ? Math.min(LONG, flat * this.tall / (h - this.tall)) : LONG;
    if (e > a.dark) { this.picks[0] = b; this.picks[1] = a; }
  };
  private two(x: number, y: number, z: number, tall: number, out: Cast[]): void {
    this.sum = ROUND; this.picks = out; this.tall = tall;
    out[0].dark = out[1].dark = 0;
    if (this.grid) this.grid.onFloor(x, y, z, this.weigh);
    else for (const l of this.lamps) {
      const dx = x - l.x, dz = z - l.z, h = l.y - y, d2 = dx * dx + dz * dz + h * h, d = Math.sqrt(d2);
      if (h > 0 && d < l.reach) this.weigh(dx, h, dz, l.power / Math.max(1, d2) * (h / d) * (1 - (d / l.reach) ** 4) ** 2);
    }
    for (const c of out) c.dark = Math.min(.62, c.dark / this.sum * .9) * Math.min(1, c.long / .5);
  }
  /** A negative length marks the diffuse contact at the foot itself. */
  put(x: number, y: number, z: number, dx: number, dz: number, long: number, dark: number, wide = 1): void {
    if (this.n >= this.most || dark <= 0) return;
    const l = Math.hypot(dx, dz) || 1, i = this.n++ * STRIDE, data = this.data;
    data[i] = x; data[i + 1] = y + FLOOR_GAP; data[i + 2] = z; data[i + 3] = dark;
    data[i + 4] = dx / l; data[i + 5] = dz / l; data[i + 6] = long; data[i + 7] = wide;
  }
  end(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * STRIDE); this.buf.needsUpdate = true; } }
}
const _v = new THREE.Vector3();
