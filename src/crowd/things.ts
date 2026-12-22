// What people hold: umbrellas, bowls, pans, bags. All of them in one draw, whatever they are and whoever has them: every
// copy carries every thing, and the shader folds away all but the one it is. A few hundred points each, so that is cheap.
import * as THREE from 'three/webgpu';
import { attribute, abs, float, mix, normalize, smoothstep, transformNormalToView, vec3 } from 'three/tsl';
import type { RGB } from '../town/clothes';
import type { Doll } from '../town/jobs';
import { steady } from '../look/before';

export const THINGS = ['umbrella', 'bowl', 'sticks', 'pan', 'ladle', 'bag', 'phone', 'sword', 'pack'] as const;
export type Thing = (typeof THINGS)[number];

const hex = (h: number): RGB => new THREE.Color(h).toArray() as RGB;
interface Bit { g: THREE.BufferGeometry; c: RGB; /** 1: it takes the colour of its owner's own thing */ own?: number; /** it shines so much */ glow?: number; rough?: number }
const rod = (r: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n = 5): THREE.BufferGeometry => {
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a), l = d.length();
  return new THREE.CylinderGeometry(r, r, l, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
};
/** eight ribs, the cloth hanging a little between them. The hand is at 0 */
function canopy(): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], R = 0.54, top = 0.88;
  pos.push(0, top, 0);
  for (const [k, drop] of [[0.55, 0.055], [1, 0.19]]) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, rib = i % 2 === 0, r = R * k * (rib ? 1 : 0.94); pos.push(Math.sin(a) * r, top - drop + (rib ? 0 : k * 0.018), Math.cos(a) * r); }
  for (let i = 0; i < 16; i++) { const j = (i + 1) % 16; idx.push(0, 1 + i, 1 + j, 1 + i, 17 + i, 17 + j, 1 + i, 17 + j, 1 + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** a full soft bag: a ball pressed towards a box */
function sack(x: number, y: number, z: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 12, 8), p = g.attributes.position, f = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.55;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * x, f(p.getY(i)) * y, f(p.getZ(i)) * z);
  g.computeVertexNormals(); return g;
}
const CHINA: RGB = hex(0xb9b4a6), WOOD: RGB = hex(0x6b4526), IRON: RGB = hex(0x26262a), STEEL: RGB = hex(0x8d9094), HIDE: RGB = hex(0x3a2a1f);
const BITS: Readonly<Record<Thing, () => Bit[]>> = {
  umbrella: () => [{ g: canopy(), c: [1, 1, 1], own: 1, rough: 0.42 }, { g: rod(0.008, 0, -0.1, 0, 0, 0.93, 0), c: IRON, rough: 0.4 }, { g: rod(0.015, 0, -0.13, 0, 0, -0.02, 0, 6), c: WOOD }],
  bowl: () => [{ g: new THREE.SphereGeometry(0.075, 14, 5, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.36).scale(1, 0.95, 1).translate(0, 0.035, 0), c: CHINA, rough: 0.3 }, { g: new THREE.CircleGeometry(0.068, 14).rotateX(-Math.PI / 2).translate(0, 0.022, 0), c: hex(0xc49a5c), rough: 0.35 }],
  sticks: () => [-0.006, 0.006].map((x) => ({ g: rod(0.0032, x, 0, -0.06, x * 0.4, -0.03, 0.17, 4), c: WOOD })),
  pan: () => [{ g: new THREE.SphereGeometry(0.2, 14, 4, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38).scale(1, 0.75, 1).translate(0, 0.07, 0.3), c: IRON, rough: 0.45 }, { g: new THREE.CircleGeometry(0.165, 12).rotateX(-Math.PI / 2).translate(0, -0.025, 0.3), c: hex(0xb0702a) }, { g: rod(0.012, 0, 0.0, -0.04, 0, 0, 0.13), c: WOOD }],
  ladle: () => [{ g: rod(0.008, 0, 0, -0.04, 0, 0, 0.28, 4), c: WOOD }, { g: new THREE.CylinderGeometry(0.05, 0.035, 0.03, 8).translate(0, 0, 0.3), c: STEEL, rough: 0.35 }],
  // a cloth bag with two handles, hanging from the hand
  bag: () => [{ g: new THREE.BoxGeometry(0.1, 0.27, 0.32, 1, 2, 1).translate(0, -0.33, 0), c: [1, 1, 1], own: 1 }, { g: rod(0.006, 0.02, -0.2, 0.09, 0.0, 0, 0.01, 4), c: HIDE }, { g: rod(0.006, 0.02, -0.2, -0.09, 0.0, 0, -0.01, 4), c: HIDE }],
  phone: () => [{ g: new THREE.BoxGeometry(0.066, 0.13, 0.009), c: IRON, rough: 0.3 }, { g: new THREE.PlaneGeometry(0.058, 0.118).rotateY(Math.PI).translate(0, 0, -0.0055), c: hex(0x9fc4e8), glow: 1.6 }],
  // in its sheath at the left hip, the hilt forward
  sword: () => [{ g: new THREE.BoxGeometry(0.03, 0.045, 0.78).translate(0, 0, -0.32), c: hex(0x17130f), rough: 0.4 }, { g: new THREE.CylinderGeometry(0.05, 0.05, 0.012, 10).rotateX(Math.PI / 2).translate(0, 0, 0.076), c: hex(0x6a5330), rough: 0.35 }, { g: rod(0.014, 0, 0, 0.08, 0, 0, 0.31, 7), c: hex(0x4a1d16) }],
  pack: () => [{ g: sack(0.145, 0.19, 0.085).translate(0, -0.05, -0.05), c: [1, 1, 1], own: 1 }, { g: sack(0.1, 0.075, 0.035).translate(0, -0.12, -0.13), c: HIDE }, { g: sack(0.13, 0.05, 0.07).translate(0, 0.11, -0.06), c: HIDE }],
};

/** all things at once: which one a point belongs to is in `aKind` */
function geometry(): THREE.InstancedBufferGeometry {
  const pos: number[] = [], nrm: number[] = [], col: number[] = [], how: number[] = [];
  THINGS.forEach((name, k) => { for (const { g: raw, c, own = 0, glow = 0, rough = 0.75 } of BITS[name]()) {
    const g = raw.index ? raw.toNonIndexed() : raw, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nrm.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(...c, own); how.push(k, rough, glow); }
  } });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('aHow', new THREE.Float32BufferAttribute(how, 3));
  return g;
}

const STRIDE = 16, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _a = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);

export class Things {
  readonly mesh: THREE.Mesh;
  private readonly data: Float32Array; private readonly buf: THREE.InstancedInterleavedBuffer; private readonly geo = geometry();
  n = 0;
  constructor(private readonly most = 160) {
    this.data = new Float32Array(most * STRIDE); this.buf = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
    ['iX', 'iY', 'iZ', 'iOwn'].forEach((name, i) => this.geo.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), a = (name: string, type: string): any => attribute(name, type as 'vec4');
    const x = a('iX', 'vec4'), y = a('iY', 'vec4'), z = a('iZ', 'vec4'), own = a('iOwn', 'vec4'), how = a('aHow', 'vec3'), col = a('aCol', 'vec4'), p = a('position', 'vec3'), n = a('normal', 'vec3');
    const mine = float(1).sub(smoothstep(0.4, 0.6, abs(how.x.sub(own.w)))), at = p.mul(mine);
    m.positionNode = (vec3 as any)(x.xyz.dot(at).add(x.w), y.xyz.dot(at).add(y.w), z.xyz.dot(at).add(z.w));
    m.normalNode = transformNormalToView(normalize((vec3 as any)(x.xyz.dot(n), y.xyz.dot(n), z.xyz.dot(n)))).toVarying();
    const colour = mix(col.xyz, own.xyz, col.w).toVarying();
    m.colorNode = colour; m.roughnessNode = how.y.toVarying(); m.emissiveNode = colour.mul(how.z.toVarying());
    /* eslint-enable @typescript-eslint/no-explicit-any */
    this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, steady(m)); this.mesh.name = 'things'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.receiveShadow = true;
  }
  begin(): void { this.n = 0; }
  /** at that place and turn of the world */
  add(t: Thing, p: THREE.Vector3, q: THREE.Quaternion, own: RGB, size = 1): void {
    if (this.n >= this.most) return;
    const e = _m.compose(p, q, _s.setScalar(size)).elements, o = this.n++ * STRIDE, d = this.data;
    for (let r = 0; r < 3; r++) { d[o + r * 4] = e[r]; d[o + r * 4 + 1] = e[4 + r]; d[o + r * 4 + 2] = e[8 + r]; d[o + r * 4 + 3] = e[12 + r]; }
    d[o + 12] = own[0]; d[o + 13] = own[1]; d[o + 14] = own[2]; d[o + 15] = THINGS.indexOf(t);
  }
  /** in the hands of somebody whose pose is known (their feet at x, y, z), or of somebody far off, where the hands are as good as guessed */
  held(t: Thing, doll: Doll | null, x: number, y: number, z: number, facing: number, tall: number, own: RGB): void {
    place(t, doll, tall, _p, _q);
    _p.applyAxisAngle(Y, facing); _p.x += x; _p.y += y; _p.z += z;
    this.add(t, _p, _q.premultiply(_turn.setFromAxisAngle(Y, facing)), own);
  }
  end(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * STRIDE); this.buf.needsUpdate = true; } }
}
const _turn = new THREE.Quaternion(), _e = new THREE.Euler();

/** where it is on them, in their own space: x is their left, y up, z ahead */
function place(t: Thing, d: Doll | null, tall: number, p: THREE.Vector3, q: THREE.Quaternion): void {
  const k = tall / 1.7, w = (bone: string, x: number, y: number, z: number): THREE.Vector3 => (d ? _a.copy(d.wp[d.rig.id[bone]]) : _a.set(x * k, y * k, z * k)), along = (side: 'L' | 'R'): THREE.Vector3 => { const id = d!.rig.id; return _a.copy(d!.wp[id['hand' + side]]).sub(d!.wp[id['fore' + side]]).normalize(); };
  q.identity();
  switch (t) {
    // (leaning back over the head)
    case 'umbrella': p.copy(w('handR', -0.13, 1.17, 0.27)); p.y += 0.05; q.setFromEuler(_e.set(-0.2, 0, -0.1)); return;
    case 'bowl': p.copy(w('handL', 0.09, 1.2, 0.3)); p.x -= 0.02; p.y += 0.03; p.z += 0.07; return;
    case 'sticks': {
      // from the fingers to the bowl, or to the mouth, whichever the hand is nearer to
      p.copy(w('handR', -0.05, 1.3, 0.3)); if (!d) return;
      const id = d.rig.id, bowl = d.wp[id.handL], head = d.wp[id.head], k = Math.min(1, Math.max(0, (p.y - bowl.y - 0.13) / Math.max(0.05, head.y - bowl.y - 0.18)));
      p.addScaledVector(along('R'), 0.075);
      _a.set(bowl.x - 0.02 + (head.x - bowl.x + 0.02) * k, bowl.y + 0.05 + (head.y + 0.02 - bowl.y - 0.05) * k, bowl.z + 0.07 + (head.z + 0.1 - bowl.z - 0.07) * k).sub(p).normalize();
      q.setFromUnitVectors(Z, _a); return;
    }
    case 'pan': case 'ladle': { const s = t === 'pan' ? 'L' : 'R'; p.copy(w('hand' + s, s === 'L' ? 0.15 : -0.12, 1.02, 0.42)); if (d) { const f = along(s); p.addScaledVector(f, 0.07); if (t === 'ladle') q.setFromUnitVectors(Z, f); } return; }
    case 'bag': p.copy(w('handL', 0.24, 0.76, 0.03)); p.y -= 0.06; return;
    case 'phone': p.copy(w('handR', -0.06, 1.16, 0.3)); p.y += 0.07; p.z += 0.03; q.setFromEuler(_e.set(0.45, 0, 0)); return;
    case 'sword': p.copy(w('hips', 0, 0.98, 0)); p.x += 0.19 * k; p.y += 0.03; p.z += 0.02; q.setFromEuler(_e.set(-0.98, 0.1, 0)); return;
    case 'pack': p.copy(w('chest', 0, 1.25, -0.02)); p.y += 0.03; p.z -= 0.12; if (d) { const id = d.rig.id.chest; q.copy(d.wq[id]).multiply(_turn.copy(d.rig.restQ[id]).invert()); } return;
  }
}
