// The drones of a place (drones.ts), all in one draw: a lacquer body with a gold band, four arms with a ringed rotor each,
// and a steamer, a parcel or a lantern on cords. The graphics card spins the rotors and hides the two loads it has not got.
import * as THREE from 'three/webgpu';
import { attribute, cos, float, mix, normalize, select, sin, transformNormalToView, uniform, vec3 } from 'three/tsl';
import type { Drones } from './drones';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** drawn a little larger than it is, so that it is read from the paving */
const LARGE = 1.7, ROTOR = 0.24, OUT = 0.4;
const COATS = [0xe0301e, 0x1f9d8a, 0xf2a51d, 0xe8558a].map((c) => new THREE.Color(c));
const GOLD = 0xe9b23a, DARK = 0x23232a, BAMBOO = 0xd9a860, PAPER = 0xb98a56, CORD = 0x8a2a1c, LIT = 0xff7a3a, PALE = 0xf4ead2;

/** one drone with all three loads, made once for every place */
let model: Record<string, THREE.BufferAttribute> | null = null;
function drone(): Record<string, THREE.BufferAttribute> {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], part: number[] = [], hub: number[] = [], c = new THREE.Color(), m = new THREE.Matrix4();
  // `load`: -1 always there, else only under who carries that; `coat`: in the drone's own colour; `lit`: it shines
  const put = (g: THREE.BufferGeometry, hex: number, o: { at?: readonly number[]; turn?: number; load?: number; coat?: number; lit?: number; hub?: readonly [number, number] } = {}): void => {
    const n = g.index ? g.toNonIndexed() : g;
    n.applyMatrix4(m.makeRotationY(o.turn ?? 0).setPosition(...((o.at ?? [0, 0, 0]) as [number, number, number])));
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); c.set(hex);
    for (let i = 0; i < n.attributes.position.count; i++) { col.push(c.r, c.g, c.b); part.push(o.load ?? -1, o.coat ?? 0, o.lit ?? 0, o.hub ? 1 : 0); hub.push(o.hub?.[0] ?? 0, o.hub?.[1] ?? 0); }
  };
  const drum = (r0: number, r1: number, h: number, n = 8): THREE.BufferGeometry => new THREE.CylinderGeometry(r0, r1, h, n), box = (x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(x, y, z);
  // ---- the body, its band, its nose lamp and its tail lamp
  put(drum(0.11, 0.2, 0.08), 0xffffff, { at: [0, 0.07, 0], coat: 1 }); put(drum(0.215, 0.215, 0.04), GOLD, { at: [0, 0.01, 0] }); put(drum(0.2, 0.12, 0.07), 0xffffff, { at: [0, -0.045, 0], coat: 1 });
  put(box(0.1, 0.05, 0.04), PALE, { at: [0, 0.02, 0.215], lit: 1 }); put(box(0.06, 0.04, 0.03), LIT, { at: [0, 0.02, -0.215], lit: 1 });
  for (const a of [0.785, 2.356, 3.927, 5.498]) {
    const x = Math.sin(a) * OUT, z = Math.cos(a) * OUT;
    put(box(0.035, 0.03, OUT), DARK, { at: [x / 2, 0.03, z / 2], turn: a }); put(drum(0.03, 0.03, 0.09, 6), DARK, { at: [x, 0.06, z] });
    // (a ring round each rotor, in the drone's colour: what makes it round from below)
    for (let i = 0; i < 9; i++) { const b = ((i + 0.5) / 9) * 6.2832; put(box(0.2, 0.045, 0.016), 0xffffff, { at: [x + Math.sin(b) * (ROTOR + 0.03), 0.075, z + Math.cos(b) * (ROTOR + 0.03)], turn: b, coat: 1 }); }
    put(box(ROTOR * 2, 0.008, 0.045), PALE, { at: [0, 0.11, 0], hub: [x, z] }); put(box(0.045, 0.008, ROTOR * 2), PALE, { at: [0, 0.11, 0], hub: [x, z] });
  }
  // ---- what hangs under it
  for (const [load, x] of [[0, 0.17], [1, 0.12], [2, 0.02]] as const) for (const s of [-1, 1]) put(box(0.012, 0.24, 0.012), CORD, { at: [s * x, -0.19, 0], load });
  for (let i = 0; i < 2; i++) { put(drum(0.21, 0.21, 0.1), BAMBOO, { at: [0, -0.46 + i * 0.115, 0], load: 0 }); put(drum(0.22, 0.22, 0.02), PAPER, { at: [0, -0.405 + i * 0.115, 0], load: 0 }); }
  put(drum(0.05, 0.2, 0.05), BAMBOO, { at: [0, -0.255, 0], load: 0 });
  put(box(0.36, 0.24, 0.28), PAPER, { at: [0, -0.43, 0], load: 1 }); put(box(0.37, 0.245, 0.045), 0xd0392b, { at: [0, -0.43, 0], load: 1 }); put(box(0.045, 0.245, 0.29), 0xd0392b, { at: [0, -0.43, 0], load: 1 });
  put(drum(0.1, 0.19, 0.09), LIT, { at: [0, -0.35, 0], load: 2, lit: 0.8 }); put(drum(0.19, 0.19, 0.11), LIT, { at: [0, -0.45, 0], load: 2, lit: 0.8 }); put(drum(0.19, 0.1, 0.09), LIT, { at: [0, -0.55, 0], load: 2, lit: 0.8 });
  put(drum(0.1, 0.1, 0.03), GOLD, { at: [0, -0.3, 0], load: 2 }); put(drum(0.1, 0.1, 0.03), GOLD, { at: [0, -0.605, 0], load: 2 }); put(box(0.03, 0.16, 0.03), GOLD, { at: [0, -0.69, 0], load: 2 });
  return Object.fromEntries(([['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aPart', part, 4], ['aHub', hub, 2]] as const).map(([k, a, n]) => [k, new THREE.Float32BufferAttribute(a, n)]));
}

export class Freight {
  readonly mesh: THREE.Mesh;
  private readonly data: Float32Array;
  private readonly buf: THREE.InstancedInterleavedBuffer;
  private readonly time: any = uniform(0);

  constructor(readonly drones: Drones) {
    const geo = new THREE.InstancedBufferGeometry(), many = drones.all.length;
    for (const [k, a] of Object.entries((model ??= drone()))) geo.setAttribute(k, a);
    this.data = new Float32Array(many * 12); this.buf = new THREE.InstancedInterleavedBuffer(this.data, 12, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iAt', new THREE.InterleavedBufferAttribute(this.buf, 4, 0)); geo.setAttribute('iHow', new THREE.InterleavedBufferAttribute(this.buf, 4, 4)); geo.setAttribute('iCoat', new THREE.InterleavedBufferAttribute(this.buf, 4, 8));
    geo.instanceCount = many;

    const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.45 }), where: any = attribute('iAt', 'vec4'), how: any = attribute('iHow', 'vec4'), coat: any = attribute('iCoat', 'vec4'), p: any = attribute('position', 'vec3'), on: any = attribute('aPart', 'vec4'), h: any = attribute('aHub', 'vec2');
    const spin = this.time.mul(31).add(h.x.mul(9)).add(how.w), ss: any = sin(spin), cs: any = cos(spin), turned: any = vec3(p.x.mul(cs).add(p.z.mul(ss)).add(h.x), p.y, p.z.mul(cs).sub(p.x.mul(ss)).add(h.y));
    // (the load hangs and swings late; what is not carried is nowhere)
    const has: any = (select as any)(on.x.lessThan(-0.5).or(on.x.sub(how.z).abs().lessThan(0.5)), float(1), float(0)), hang: any = (select as any)(on.x.greaterThan(-0.5), p.y.add(0.07), float(0)), sway: any = sin(this.time.mul(2.1).add(how.w)).mul(0.06);
    const q: any = p.add(turned.sub(p).mul(on.w)).add(vec3(hang.mul(sway.sub(how.y.mul(0.7))), 0, hang.mul(how.x.mul(-0.8)))).mul(has).mul(LARGE);
    const cp = cos(how.x), sp = sin(how.x), cr = cos(how.y), sr = sin(how.y), cy = cos(where.w), sy = sin(where.w);
    const tip = (v: any): any => { const r = vec3(v.x.mul(cr).sub(v.y.mul(sr)), v.y.mul(cr).add(v.x.mul(sr)), v.z) as any, t = vec3(r.x, r.y.mul(cp).sub(r.z.mul(sp)), r.z.mul(cp).add(r.y.mul(sp))) as any; return vec3(t.x.mul(cy).add(t.z.mul(sy)), t.y, t.z.mul(cy).sub(t.x.mul(sy))); };
    mat.positionNode = tip(q).add(where.xyz);
    mat.normalNode = transformNormalToView(normalize(tip(attribute('normal', 'vec3') as any))).toVarying();
    const tone: any = (mix(attribute('color', 'vec3') as any, coat.xyz, on.y) as any).toVarying();
    mat.colorNode = tone; mat.emissiveNode = tone.mul((on.z as any).toVarying()).mul(1.6);
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.name = 'drones'; this.mesh.frustumCulled = false; this.mesh.castShadow = false;
  }
  draw(dt: number): void {
    const d = this.data;
    this.time.value = (this.time.value + dt) % 1000;
    this.drones.all.forEach((b, i) => {
      const o = i * 12, c = COATS[b.coat];
      d[o] = b.pos.x; d[o + 1] = b.pos.y; d[o + 2] = b.pos.z; d[o + 3] = b.facing; d[o + 4] = b.pitch; d[o + 5] = b.roll; d[o + 6] = b.load; d[o + 7] = b.seed; d[o + 8] = c.r; d[o + 9] = c.g; d[o + 10] = c.b;
    });
    this.buf.needsUpdate = true;
  }
}
