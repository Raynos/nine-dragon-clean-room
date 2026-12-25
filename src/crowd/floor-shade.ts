// The shadows people throw on the floor of a street with many lamps: soft, one away from each of the two lamps that light them
// most, as dark as that lamp's share of the light, and a dark place under the feet. One draw for everybody, drawn once and
// not once a lamp. The lamps are whatever point and spot lights the scene has, so it does not matter who made the light.
import * as THREE from 'three/webgpu';
import { attribute, exp, float, max, mix, smoothstep, uv, vec3, vec4 } from 'three/tsl';

/** how much light comes from everywhere, beside the lamps' (the same unit as theirs, at the floor) */
const ROUND = 0.35;
/** the longest shadow (m); and lamps lower than this light faces, not floors */
const LONG = 2.6, LOW = 2;
const STRIDE = 8;
interface Lamp { x: number; y: number; z: number; power: number; reach: number }
interface Cast { dx: number; dz: number; long: number; dark: number }

export class FloorShade {
  readonly mesh: THREE.Mesh; readonly material: THREE.MeshBasicNodeMaterial;
  private readonly data: Float32Array; private readonly buf: THREE.InstancedInterleavedBuffer; private readonly geo = new THREE.InstancedBufferGeometry();
  private readonly kept = new Map<string, { at: number; now: Cast[]; to: Cast[] }>();
  private lamps: Lamp[] = []; private n = 0; private frame = 0;
  constructor(private readonly most = 220) {
    this.data = new Float32Array(most * STRIDE); this.buf = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
    // (x across, z along, from the feet on)
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 0, 1, -0.5, 0, 1], 3)); this.geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); this.geo.setIndex([0, 2, 1, 0, 3, 2]);
    this.geo.setAttribute('iAt', new THREE.InterleavedBufferAttribute(this.buf, 4, 0)); this.geo.setAttribute('iHow', new THREE.InterleavedBufferAttribute(this.buf, 4, 4)); this.geo.instanceCount = 0;
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const m = (this.material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false })), at: any = attribute('iAt', 'vec4'), how: any = attribute('iHow', 'vec4'), p: any = attribute('position', 'vec3'), long: any = how.z.abs(), blob: any = float(1).sub(smoothstep(-0.01, 0.01, how.z)), wide: any = mix(float(0.95), how.w, blob);
    m.name = 'crowd, floor shade';
    // iAt: x, y, z, how dark. iHow: which way (x, z), how long, or less than 0 for the dark place under them
    const a: any = p.x.mul(wide), b: any = p.z.mul(long.add(0.3)).sub(mix(float(0.15), long.mul(0.5).add(0.15), blob));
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
  /** `scene`: whoever only lays down places of their own (light/soles.ts) needs no lamps looked for */ begin(scene?: THREE.Object3D): void { this.n = 0; if (this.frame++ % 90 === 0 && scene) this.look(scene); }
  /** somebody `tall`, standing there, `far` from the lens */
  add(key: string, x: number, y: number, z: number, tall: number, far: number): void {
    this.put(x, y, z, 0, 1, -0.5, 0.62 * Math.min(1, Math.max(0, (60 - far) / 30)));
    if (far > 34) return;
    let k = this.kept.get(key);
    if (!k) this.kept.set(key, (k = { at: this.frame - 100, now: [{ dx: 0, dz: 1, long: 0.5, dark: 0 }, { dx: 0, dz: 1, long: 0.5, dark: 0 }], to: [] }));
    if (this.frame - k.at > 12) { const first = k.at < 0 || !k.to.length; k.to = this.two(x, y, z, tall); k.at = this.frame; if (first) k.now = k.to.map((c) => ({ ...c })); }
    // (from lamp to lamp it fades: it does not jump round them)
    k.to.forEach((t, i) => { const c = k!.now[i], same = c.dx * t.dx + c.dz * t.dz > 0.6; if (same) { c.dx += (t.dx - c.dx) * 0.12; c.dz += (t.dz - c.dz) * 0.12; c.long += (t.long - c.long) * 0.12; c.dark += (t.dark - c.dark) * 0.1; } else if ((c.dark *= 0.85) < 0.02) Object.assign(c, t, { dark: 0.02 }); if (c.dark > 0.03) this.put(x, y, z, c.dx, c.dz, c.long, c.dark * Math.min(1, (34 - far) / 10)); });
  }
  /** one sole, so high over the floor (m): the dark line that says it stands there, gone as it lifts */
  sole(x: number, y: number, z: number, facing: number, up: number): void { this.put(x, y, z, Math.sin(facing), Math.cos(facing), -0.06, 0.95 * Math.max(0, 1 - up / 0.09), 0.2); }
  private two(x: number, y: number, z: number, tall: number): Cast[] {
    let sum = ROUND; const all: (Cast & { e: number })[] = [];
    for (const l of this.lamps) {
      const dx = x - l.x, dz = z - l.z, h = l.y - y, flat = Math.hypot(dx, dz), d2 = flat * flat + h * h, d = Math.sqrt(d2);
      if (d > l.reach) continue;
      const e = (l.power / Math.max(1, d2)) * (h / d) * (1 - (d / l.reach) ** 4) ** 2; sum += e;
      all.push({ e, dx: dx / Math.max(flat, 0.01), dz: dz / Math.max(flat, 0.01), long: Math.min(LONG, h > tall + 0.2 ? (flat * tall) / (h - tall) : LONG), dark: 0 });
    }
    all.sort((a, b) => b.e - a.e);
    const out: Cast[] = all.slice(0, 2).map(({ e, ...c }) => ({ ...c, dark: Math.min(0.75, (e / sum) * 1.15) * Math.min(1, c.long / 0.5) }));
    while (out.length < 2) out.push({ dx: 0, dz: 1, long: 0.5, dark: 0 });
    return out;
  }
  private put(x: number, y: number, z: number, dx: number, dz: number, long: number, dark: number, wide = 1): void {
    if (this.n >= this.most || dark <= 0) return;
    const l = Math.hypot(dx, dz) || 1;
    this.data.set([x, y + 0.012, z, dark, dx / l, dz / l, long, wide], this.n++ * STRIDE);
  }
  end(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * STRIDE); this.buf.needsUpdate = true; } }
}
const _v = new THREE.Vector3();
