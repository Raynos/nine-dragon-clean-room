// What is in the air over a place, in two draws: kites, which the graphics card moves by itself, and the pigeons (birds.ts).
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, cos, cross, faceDirection, float, length, max, mix, normalize, select, sin, transformNormalToView, uniform, vec3 } from 'three/tsl';
import type { Birds } from './birds';
import type { Kite } from './spots';

/* eslint-disable @typescript-eslint/no-explicit-any */
type P = readonly [x: number, y: number];
const RED = 0xe0301e, BLUE = 0x1f6fd0, GOLD = 0xffbf24, WHITE = 0xfff6e2, GREEN = 0x1f9d5a, BLACK = 0x16161c, PINK = 0xff6f91, ORANGE = 0xff7a1a;

/** Triangles of a kite as it hangs: x to its left, y up, z out of its painted side. `flow`: how far down a tail (0 to 1), how far it swings (m); `cord`: how far up the cord, and its side */
class Silk {
  readonly pos: number[] = []; readonly col: number[] = []; readonly flow: number[] = []; readonly cord: number[] = [];
  private readonly c = new THREE.Color();
  tri(p: readonly (readonly number[])[], c: number, flow: readonly number[] = [0, 0, 0], amp = 0): void {
    this.c.set(c);
    // (always the same way round, seen from the painted side: the light on it goes by that)
    const [a, b, d] = p, round = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of round) { const v = p[i]; this.pos.push(v[0], v[1], v[2] ?? 0); this.col.push(this.c.r, this.c.g, this.c.b); this.flow.push(flow[i], amp); this.cord.push(-1, 0); }
  }
  /** a flat shape round its first point, both halves of it */
  fan(p: readonly P[], z: number, c: number, both = true): void { for (const s of both ? [1, -1] : [1]) for (let i = 1; i + 1 < p.length; i++) this.tri([p[0], p[i], p[i + 1]].map(([x, y]) => [x * s, y, z]), c); }
  disc(x: number, y: number, z: number, r: number, c: number, flow = 0, amp = 0, n = 10): void { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; this.tri([[x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(b) * r, y + Math.sin(b) * r, z]], c, [flow, flow, flow], amp); } }
  ribbon(x: number, y: number, long: number, wide: number, lean: number, c: number, amp: number, n = 8): void {
    const at = (t: number, s: number): number[] => [x + lean * t * long + s * wide * (1 - t * 0.5), y - t * long, -t * long * 0.45];
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; this.tri([at(a, -1), at(a, 1), at(b, 1)], c, [a, a, b], amp); this.tri([at(a, -1), at(b, 1), at(b, -1)], c, [a, b, b], amp); }
  }
  line(n = 12): void {
    for (let i = 0; i < n; i++) for (const [k, s] of [[i, -1], [i, 1], [i + 1, 1], [i, -1], [i + 1, 1], [i + 1, -1]]) { this.pos.push(0, 0, 0); this.col.push(0.85, 0.82, 0.74); this.flow.push(0, 0); this.cord.push(k / n, s); }
  }
}
const MAKE: Record<Kite['kind'], (s: Silk) => void> = {
  // the swallow of the north: round brows, wide wings, a forked tail
  swallow: (s) => { swallow(s, RED, GOLD); }, 'blue swallow': (s) => { swallow(s, BLUE, ORANGE); },
  // a head and a long train of discs, each with its two feathered sticks
  dragon: (s) => {
    const n = 20;
    for (let i = 1; i <= n; i++) {
      const t = i / n, r = 0.62 - t * 0.28, y = -i * 0.34, z = -i * 0.66, c = [RED, GOLD, GREEN][i % 3];
      s.disc(0, y, z, r, c, t, 1.5); s.disc(0, y, z + 0.03, r * 0.55, i % 3 === 1 ? RED : WHITE, t, 1.5, 8);
      for (const k of [-1, 1]) s.tri([[k * r, y + 0.05, z], [k * r, y - 0.05, z], [k * (r + 0.75), y + 0.16, z]], i % 2 ? WHITE : ORANGE, [t, t, t], 1.5);
    }
    s.disc(0, 0.25, 0.05, 0.95, RED); s.disc(0, 0.02, 0.1, 0.5, GOLD);
    for (const k of [-1, 1]) { s.disc(k * 0.42, 0.55, 0.12, 0.25, WHITE); s.disc(k * 0.42, 0.55, 0.15, 0.12, BLACK); s.tri([[k * 0.3, 1.1, 0], [k * 0.62, 0.95, 0], [k * 0.95, 1.95, -0.1]], GOLD); s.ribbon(k * 0.5, -0.4, 2.2, 0.05, k * 0.25, GOLD, 0.5); }
  },
  goldfish: (s) => {
    s.fan([[0, 0.95], [0.5, 0.75], [0.72, 0.2], [0.5, -0.5], [0, -0.85]], 0, ORANGE); s.fan([[0, 0.3], [0.4, 0.1], [0.32, -0.45], [0, -0.7]], 0.03, GOLD);
    s.fan([[0.66, 0.3], [1.5, 0.75], [1.35, 0], [0.62, -0.15]], -0.01, RED); s.fan([[0, -0.8], [0.35, -0.75], [1.05, -1.75], [0.35, -1.5], [0, -1.15]], -0.01, RED);
    for (const k of [-1, 1]) { s.disc(k * 0.33, 0.55, 0.05, 0.2, WHITE); s.disc(k * 0.33, 0.55, 0.08, 0.1, BLACK); s.ribbon(k * 0.8, -1.6, 3.2, 0.12, k * 0.12, PINK, 0.7); s.ribbon(k * 0.3, -1.4, 2.6, 0.1, 0, GOLD, 0.7); }
  },
  diamond: (s) => { s.fan([[0, 0.8], [0.6, 0], [0, 0]], 0, GOLD); s.fan([[0, 0], [0.6, 0], [0, -1]], 0, RED); s.disc(0, 0.02, 0.03, 0.2, WHITE); s.ribbon(0, -1, 4, 0.07, 0, BLUE, 0.9, 12); },
};
function swallow(s: Silk, c: number, d: number): void {
  s.fan([[0, 0.5], [0.35, 0.75], [1.1, 0.95], [1.95, 0.55], [1.2, 0.25], [0.3, 0]], 0, c); s.fan([[0.5, 0.5], [1.05, 0.75], [1.5, 0.58], [1.05, 0.42]], 0.03, WHITE);
  s.fan([[0, 0.85], [0.36, 0.6], [0.4, -0.2], [0.2, -0.75], [0, -0.75]], 0.01, BLACK); s.fan([[0, 0.35], [0.22, 0.15], [0.2, -0.45], [0, -0.6]], 0.04, WHITE); s.fan([[0.05, -0.6], [0.3, -0.6], [1.15, -1.9], [0.7, -1.95]], 0, c);
  s.disc(0, 1.02, 0.02, 0.36, c); for (const k of [-1, 1]) { s.disc(k * 0.15, 1.08, 0.05, 0.1, WHITE); s.disc(k * 1.05, 0.58, 0.06, 0.1, d); s.ribbon(k * 0.9, -1.8, 1.6, 0.05, k * 0.2, d, 0.4, 5); }
}

/** kites, each drawn a little larger than it is, so that it is read from the paving */
const LARGE = 1.45;
export function kites(list: readonly Kite[]): THREE.Mesh & { material: THREE.Material; userData: { time: { value: number } } } {
  const parts: Record<'position' | 'normal' | 'color' | 'aFlow' | 'aCord' | 'aUp' | 'aHand', number[]> = { position: [], normal: [], color: [], aFlow: [], aCord: [], aUp: [], aHand: [] };
  const box = new THREE.Box3(), m = new THREE.Matrix4(), v = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  list.forEach((k, n) => {
    const s = new Silk(), up = new THREE.Vector3(...k.up), hand = new THREE.Vector3(...k.hand);
    MAKE[k.kind](s); s.line();
    // it leans back on the wind: its painted side looks down its cord, and a good deal out at the place
    Z.copy(hand).sub(up).normalize(); Z.y *= 0.55; Z.normalize(); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X);
    m.makeBasis(X, Y, Z);
    for (let i = 0; i < s.pos.length / 3; i++) {
      v.fromArray(s.pos, i * 3).multiplyScalar(LARGE).applyMatrix4(m); parts.position.push(v.x, v.y, v.z); parts.normal.push(Z.x, Z.y, Z.z);
      parts.color.push(...s.col.slice(i * 3, i * 3 + 3)); parts.aFlow.push(s.flow[i * 2], s.flow[i * 2 + 1] * LARGE); parts.aCord.push(s.cord[i * 2], s.cord[i * 2 + 1]);
      parts.aUp.push(up.x, up.y, up.z, n * 2.1); parts.aHand.push(hand.x, hand.y, hand.z);
    }
    box.expandByPoint(up).expandByPoint(hand);
  });
  const g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(parts)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, k === 'aUp' ? 4 : k === 'aFlow' || k === 'aCord' ? 2 : 3));
  g.boundingBox = box.expandByScalar(16); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());

  const time: any = uniform(0), mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.85, side: THREE.DoubleSide });
  const up: any = attribute('aUp', 'vec4'), hand: any = attribute('aHand', 'vec3'), flow: any = attribute('aFlow', 'vec2'), cord: any = attribute('aCord', 'vec2'), p: any = attribute('position', 'vec3'), w = up.w;
  // it wanders, pulls up and slides back, and swings on its cord; what hangs from it follows late
  const at: any = up.xyz.add(vec3(sin(time.mul(0.31).add(w)).mul(2.6), sin(time.mul(0.62).add(w.mul(1.7))).mul(1.1).add(sin(time.mul(1.9).add(w)).mul(0.18)), sin(time.mul(0.23).add(w.mul(2.3))).mul(1.8)));
  const turn: any = sin(time.mul(0.9).add(w)).mul(0.22), s: any = sin(turn), c: any = cos(turn), swing: any = sin(time.mul(2.6).sub(flow.x.mul(8)).add(w)).mul(flow.x).mul(flow.y), lift: any = cos(time.mul(1.9).sub(flow.x.mul(6.5)).add(w)).mul(flow.x).mul(flow.y).mul(0.6);
  const silk: any = vec3(p.x.mul(c).add(p.z.mul(s)), p.y, p.z.mul(c).sub(p.x.mul(s))).add(vec3(swing.mul(0.75), lift, swing.mul(0.65))).add(at);
  // the cord sags, and is never thinner than a hair on the screen
  const t = cord.x.max(0), on: any = mix(hand, at, t).sub(vec3(0, (sin(t.mul(Math.PI)) as any).mul(length(at.sub(hand))).mul(0.05), 0)), eye: any = (cameraPosition as any).sub(on), off = ((normalize as any)((cross as any)(at.sub(hand), eye)) as any).mul(cord.y).mul(max(float(0.006), length(eye).mul(0.0007)));
  mat.positionNode = select(cord.x.lessThan(-0.5), silk, on.add(off));
  const col: any = attribute('color', 'vec3');
  mat.colorNode = col;
  // (silk with the sky behind it: the light comes through)
  mat.emissiveNode = col.mul(0.3);
  const mesh = new THREE.Mesh(g, mat) as unknown as ReturnType<typeof kites>;
  mesh.name = 'kites'; mesh.userData.time = time; mesh.castShadow = false;
  return mesh;
}

/** m from beak to tail, and from one wing's tip to the other's */
const LONG = 0.36, SPAN = 0.72;
/** the pigeons, all in one draw */
export class Wings {
  readonly mesh: THREE.Mesh;
  private readonly data: Float32Array;
  private readonly buf: THREE.InstancedInterleavedBuffer;
  private readonly geo = new THREE.InstancedBufferGeometry();
  constructor(readonly birds: Birds) {
    const pos: number[] = [], wing: number[] = [], tone: number[] = [], { geo } = this, L = LONG;
    // (a wing's upper side is up, and the body's outside is out)
    const tri = (p: number[][], w: number[], c: number): void => {
      const [a, b, d] = p.map((v) => new THREE.Vector3(...v)), n = b.clone().sub(a).cross(d.clone().sub(a)), mid = a.clone().add(b).add(d).divideScalar(3), out = w.some((x) => x) || mid.z < -L * 0.3 ? n.y : n.x * mid.x + n.y * (mid.y - 0.15);
      for (const i of out < 0 ? [0, 2, 1] : [0, 1, 2]) { pos.push(...p[i]); wing.push(w[i]); tone.push(c); }
    };
    const ring = (z: number, r: number, y: number): number[][] => [0, 1, 2, 3, 4].map((i) => [Math.cos((i / 5) * 6.283) * r, y + Math.sin((i / 5) * 6.283) * r, z]), tube = (a: number[][], b: number[][], c: number): void => a.forEach((p, i) => { const j = (i + 1) % 5; tri([p, a[j], b[j]], [0, 0, 0], c); tri([p, b[j], b[i]], [0, 0, 0], c); });
    // beak, head, neck, breast, rump, tail
    const R = [ring(L * 0.5, 0.005, 0.2), ring(L * 0.42, 0.03, 0.205), ring(L * 0.33, 0.036, 0.2), ring(L * 0.2, 0.05, 0.145), ring(-L * 0.02, 0.066, 0.125), ring(-L * 0.28, 0.03, 0.12)];
    for (let i = 0; i + 1 < R.length; i++) tube(R[i], R[i + 1], [1.6, 0.6, 0.45, 0.9, 1][i]);
    tri([[-0.03, 0.12, -L * 0.26], [0.03, 0.12, -L * 0.26], [0.06, 0.115, -L * 0.6]], [0, 0, 0], 0.5); tri([[-0.03, 0.12, -L * 0.26], [0.06, 0.115, -L * 0.6], [-0.06, 0.115, -L * 0.6]], [0, 0, 0], 0.5);
    for (const k of [-1, 1]) {
      const a = [0.03 * k, 0.16, L * 0.18], b = [0.03 * k, 0.16, -L * 0.24], c = [SPAN * 0.27 * k, 0.16, L * 0.24], d = [SPAN * 0.27 * k, 0.16, -L * 0.24], e = [(SPAN / 2) * k, 0.16, -L * 0.14];
      tri([a, c, d], [0, 0.5 * k, 0.5 * k], 1.15); tri([a, d, b], [0, 0.5 * k, 0], 1.15); tri([c, e, d], [0.5 * k, k, 0.5 * k], 0.55);
    }
    const at = new THREE.Float32BufferAttribute(pos, 3); geo.setAttribute('position', at); geo.computeVertexNormals();
    geo.setAttribute('aWing', new THREE.Float32BufferAttribute(wing, 1)); geo.setAttribute('aTone', new THREE.Float32BufferAttribute(tone, 1));
    this.data = new Float32Array(birds.all.length * 8); this.buf = new THREE.InstancedInterleavedBuffer(this.data, 8, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iAt', new THREE.InterleavedBufferAttribute(this.buf, 4, 0)); geo.setAttribute('iHow', new THREE.InterleavedBufferAttribute(this.buf, 4, 4));
    geo.instanceCount = birds.all.length;

    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.8, side: THREE.DoubleSide }), where: any = attribute('iAt', 'vec4'), how: any = attribute('iHow', 'vec4'), w: any = attribute('aWing', 'float'), p: any = attribute('position', 'vec3'), open = how.y;
    // a wing turns at the shoulder and bends at the wrist; folded, it lies along the back
    const lift = how.z.mul(w.abs()).mul(SPAN / 2).mul(open), out = p.x.mul(select(w.abs().greaterThan(0.01), mix(float(0.2), float(1), open), float(1)));
    const q: any = vec3(out, p.y.add(lift).add(w.abs().mul(float(1).sub(open)).mul(0.02)), p.z.sub(w.abs().mul(float(1).sub(open)).mul(LONG * 0.5))), cp = cos(how.x), sp = sin(how.x), cy = cos(where.w), sy = sin(where.w), H = 0.12;
    const tip = (v: any): any => vec3(v.x, v.y.mul(cp).sub(v.z.mul(sp)), v.z.mul(cp).add(v.y.mul(sp))), yaw = (v: any): any => vec3(v.x.mul(cy).add(v.z.mul(sy)), v.y, v.z.mul(cy).sub(v.x.mul(sy)));
    m.positionNode = yaw(tip(q.sub(vec3(0, H, 0))).add(vec3(0, H, 0))).add(where.xyz);
    // (a wing is seen from both sides)
    m.normalNode = (transformNormalToView(normalize(yaw(tip(attribute('normal', 'vec3') as any)))).toVarying() as any).mul(faceDirection);
    m.colorNode = mix(vec3(0.25, 0.29, 0.36), vec3(0.86, 0.83, 0.78), how.w).mul(attribute('aTone', 'float')).min(1).toVarying();
    this.mesh = new THREE.Mesh(geo, m); this.mesh.name = 'birds'; this.mesh.frustumCulled = false; this.mesh.castShadow = false;
  }
  draw(): void {
    const d = this.data;
    this.birds.all.forEach((b, i) => { const o = i * 8; d[o] = b.pos.x; d[o + 1] = b.pos.y; d[o + 2] = b.pos.z; d[o + 3] = b.facing; d[o + 4] = b.pitch; d[o + 5] = b.open; d[o + 6] = Math.sin(b.beat) * 0.95 + 0.15; d[o + 7] = b.shade > 0.75 ? 0.95 : b.shade * 0.35; });
    this.buf.needsUpdate = true;
  }
}
