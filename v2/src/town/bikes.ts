// The bicycles of the street, all in one draw: the wheels and the pedals turn on the graphics card, as far as each has gone.
// Who rides sits over it with the feet on the pedals (jobs.ts, ride), near by and far off, so the measures are shared.
import * as THREE from 'three/webgpu';
import { givesWay } from './clearing';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attribute, cos, float, mix, normalize, select, sin, transformNormalToView, vec3 } from 'three/tsl';
import type { RGB } from './clothes';
import { BIKE } from './jobs';
import { tint } from './props';

/* eslint-disable @typescript-eslint/no-explicit-any */
const MOST = 16, STRIDE = 12, TUBE = 0.016, STEEL = 0xb9bec4, RUBBER = 0x1d1d20, SEAT = 0x4a2c1c;
/** what turns: nothing, the wheels, the pedals; and what is only there on some: the load behind */
const FIXED = 0, WHEEL = 1, CRANK = 2, LOAD = 3;

type P = readonly [x: number, y: number, z: number];
function tube(a: P, b: P, c: number, r = TUBE): THREE.BufferGeometry {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), 5, 1, true);
  return tint(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...p.add(q).multiplyScalar(0.5).toArray()), c);
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: number): THREE.BufferGeometry => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);

/** white is the frame's colour, each has its own */
const FRAME = 0xffffff;
function make(): THREE.BufferGeometry {
  const { wheel: r, back, front, crank, saddle, bar, pedal } = BIKE, parts: THREE.BufferGeometry[] = [];
  const add = (kind: number, hub: P, ...g: THREE.BufferGeometry[]): void => { for (const x of g) { const n = x.attributes.position.count, k = new Float32Array(n), h = new Float32Array(n * 3); for (let i = 0; i < n; i++) { k[i] = kind; h.set(hub, i * 3); } x.setAttribute('aKind', new THREE.BufferAttribute(k, 1)); x.setAttribute('aHub', new THREE.BufferAttribute(h, 3)); parts.push(x); } };
  for (const z of [back, front]) {
    const hub: P = [0, r, z];
    add(WHEEL, hub, tint(new THREE.TorusGeometry(r - 0.02, 0.02, 4, 18).rotateY(Math.PI / 2), RUBBER), ...[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI, y = Math.cos(a) * (r - 0.03), w = Math.sin(a) * (r - 0.03); return tube([0, -y, -w], [0, y, w], STEEL, 0.005); }));
  }
  const seat: P = [0, saddle[1] - 0.06, saddle[2]], foot: P = [0, crank[1], crank[2]], head: P = [0, 0.82, front - 0.2], low: P = [0, 0.66, front - 0.16], hubB: P = [0, r, back], hubF: P = [0, r, front];
  add(FIXED, foot, tube(foot, seat, FRAME, 0.018), tube(foot, low, FRAME, 0.018), tube([0, seat[1] - 0.12, seat[2] + 0.03], head, FRAME, 0.018), tube([0, bar[1] - 0.02, front - 0.24], low, FRAME, 0.018));
  for (const s of [-0.05, 0.05]) add(FIXED, foot, tube([s, r, back], [s * 0.4, crank[1], crank[2]], FRAME, 0.011), tube([s, r, back], [s * 0.4, seat[1] - 0.12, seat[2]], FRAME, 0.011), tube([s * 0.5, low[1], low[2]], [s, r, front], FRAME, 0.012), tube([s * 1.6, 0.74, back + 0.05], [s, r, back], STEEL, 0.007));
  // the bar, its grips and the bell; the saddle; mudguards; a rack
  add(FIXED, foot, tube([-bar[0], bar[1], bar[2]], [-0.1, bar[1], front - 0.24], STEEL, 0.011), tube([-0.1, bar[1], front - 0.24], [0.1, bar[1], front - 0.24], STEEL, 0.011), tube([0.1, bar[1], front - 0.24], [bar[0], bar[1], bar[2]], STEEL, 0.011),
    ...[-1, 1].map((s) => tube([s * bar[0], bar[1], bar[2] - 0.05], [s * (bar[0] - 0.03), bar[1], bar[2] + 0.06], RUBBER, 0.017)), box(0.04, 0.03, 0.04, 0.12, bar[1] + 0.02, front - 0.24, 0xe8b13a),
    box(0.15, 0.05, 0.13, 0, saddle[1], saddle[2] - 0.06, SEAT), box(0.07, 0.045, 0.16, 0, saddle[1], saddle[2] + 0.07, SEAT), box(0.16, 0.018, 0.36, 0, 0.75, back - 0.02, STEEL),
    ...[hubB, hubF].flatMap((h) => [-0.5, 0.1, 0.7].map((a) => { const g = new THREE.BoxGeometry(0.055, 0.008, 0.24).translate(0, r + 0.025, 0).rotateX(a * (h === hubB ? -1 : 0.8)).translate(0, r, h[2]); return tint(g, FRAME); })));
  // a wheel with teeth in the middle, two arms, two pedals
  add(CRANK, foot, tint(new THREE.CylinderGeometry(0.085, 0.085, 0.01, 10).rotateZ(Math.PI / 2).translate(-0.045, 0, 0), STEEL),
    ...[1, -1].flatMap((s) => [tube([s * 0.06, 0, 0], [s * 0.075, s * pedal, 0], STEEL, 0.011), box(0.1, 0.022, 0.08, s * BIKE.apart, s * pedal, 0, RUBBER)]));
  // three steamers of buns, tied on
  add(LOAD, foot, ...[0, 1, 2].map((i) => tint(new THREE.CylinderGeometry(0.2, 0.2, 0.125, 12).translate(0, 0.83 + i * 0.135, back - 0.02), i % 2 ? 0xc08a4e : 0xd2a463)), tint(new THREE.CylinderGeometry(0.05, 0.205, 0.07, 12).translate(0, 1.2, back - 0.02), 0xb98a4a), box(0.03, 0.46, 0.42, 0, 0.98, back - 0.02, 0xd9483b));
  return mergeGeometries(parts)!;
}

export class Bikes {
  readonly mesh: THREE.Mesh;
  private readonly data = new Float32Array(MOST * STRIDE);
  private readonly buf = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1);
  private readonly geo = new THREE.InstancedBufferGeometry();
  private n = 0;
  constructor() {
    const { geo, buf } = this, g = make();
    for (const [k, a] of Object.entries(g.attributes)) geo.setAttribute(k, a);
    buf.setUsage(THREE.DynamicDrawUsage);
    for (const [k, size, at] of [['iAt', 4, 0], ['iHow', 4, 4], ['iDye', 3, 8]] as const) geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, size, at));
    geo.instanceCount = 0;
    const m = givesWay(new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0.1 })), at: any = attribute('iAt', 'vec4'), how: any = attribute('iHow', 'vec4'), kind: any = attribute('aKind', 'float'), hub: any = attribute('aHub', 'vec3'), p: any = attribute('position', 'vec3'), nrm: any = attribute('normal', 'vec3');
    const is = (k: number): any => kind.sub(k).abs().lessThan(0.5), a: any = select(is(WHEEL), how.x, how.y), c: any = cos(a), s: any = sin(a), turns: any = is(WHEEL).or(is(CRANK)), cy: any = cos(at.w), sy: any = sin(at.w);
    const spin = (v: any): any => vec3(v.x, v.y.mul(c).sub(v.z.mul(s)), v.y.mul(s).add(v.z.mul(c))), yaw = (v: any): any => vec3(v.x.mul(cy).add(v.z.mul(sy)), v.y, v.z.mul(cy).sub(v.x.mul(sy)));
    // (a load that is not there is folded into a point)
    const there: any = select(is(LOAD), how.z, float(1)), q: any = select(turns, spin(p).add(hub), p.mul(there));
    m.positionNode = yaw(q).add(at.xyz);
    m.normalNode = transformNormalToView(normalize(yaw(select(turns, spin(nrm), nrm)))).toVarying();
    const col: any = attribute('color', 'vec3');
    m.colorNode = (mix as any)(col, attribute('iDye', 'vec3'), col.x.min(col.z).greaterThan(0.98).select(float(1), float(0))).toVarying();
    this.mesh = new THREE.Mesh(geo, m); this.mesh.name = 'bikes'; this.mesh.frustumCulled = false; this.mesh.castShadow = false;
  }
  begin(): void { this.n = 0; }
  /** `gone`: m it has rolled; `pedals`: where the pedals are, in turns */
  add(x: number, y: number, z: number, facing: number, gone: number, pedals: number, load: boolean, dye: RGB): void {
    if (this.n >= MOST) return;
    this.data.set([x, y, z, facing, (gone / BIKE.wheel) % (Math.PI * 2), (pedals % 1) * Math.PI * 2, load ? 1 : 0, 0, ...dye, 0], this.n++ * STRIDE);
  }
  end(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * STRIDE); this.buf.needsUpdate = true; } }
}
