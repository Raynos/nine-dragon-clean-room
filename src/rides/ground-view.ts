// What a station (station.ts) looks like: baked solids, what carries him, and where its light comes from. A greybox with its own light.
import * as THREE from 'three/webgpu';
import { drawn, type Ride, type Rides } from '../core/rides';
import { clamp, Rng } from '../core/rng';
import type { Solid } from '../core/place';
import { airUniforms, Bake, rgb, type Air, type Rgb } from './scenery';
import { poseMatrix } from './train-view';

export const I = new THREE.Matrix4(), v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
export const ball = new THREE.SphereGeometry(1, 10, 8), rod = new THREE.CapsuleGeometry(1, 1, 3, 8), pipe = new THREE.CylinderGeometry(1, 1, 1, 12), disc = new THREE.CylinderGeometry(1, 1, 1, 24);
export const about = (x: number, y: number, z: number, a: number): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(v(x, y, z), a);
export const put = (b: Bake, g: THREE.BufferGeometry, at: THREE.Vector3, size: THREE.Vector3, c: Rgb, q = new THREE.Quaternion(), frame = I): void => b.add(g, new THREE.Matrix4().compose(at, q, size).premultiply(frame), c);
/** a round bar from one place to another */
export const bar = (b: Bake, a: THREE.Vector3, z: THREE.Vector3, r: number, c: Rgb, frame = I): void => { const d = z.clone().sub(a), l = d.length(); put(b, pipe, a.clone().addScaledVector(d, 0.5), v(r, l, r), c, new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), d.normalize()), frame); };
/** somebody, far off: legs, a coat, a head. `waves`: an arm in the air */
export const person = (b: Bake, x: number, y: number, z: number, rng: Rng, waves = false, coat?: number, frame = I): void => {
  const k = (1.5 + rng.next() * 0.25) / 1.7, cloth = rgb(coat ?? [0x8a3a30, 0x3e5a78, 0xa98a4a, 0x4d6a52, 0x6a5470, 0xb0a48e][Math.floor(rng.next() * 6)]);
  for (const q of [-0.085, 0.085]) put(b, pipe, v(x + q * k, y + 0.4 * k, z), v(0.07 * k, 0.8 * k, 0.08 * k), rgb(0x2c2a2e, 0.8 + rng.next() * 0.6), undefined, frame);
  put(b, rod, v(x, y + 1.1 * k, z), v(0.2 * k, 0.22 * k, 0.13 * k), cloth, undefined, frame); put(b, ball, v(x, y + 1.57 * k, z), v(0.1 * k, 0.13 * k, 0.11 * k), rgb(0xc58f6a), undefined, frame); put(b, ball, v(x, y + 1.62 * k, z), v(0.11 * k, 0.11 * k, 0.12 * k), rgb(0x17141a), undefined, frame);
  if (waves) bar(b, v(x + 0.18, y + 1.25 * k, z), v(x + 0.34, y + 1.85 * k, z), 0.045, cloth, frame);
};

export interface Lamp { at: THREE.Vector3; c: number; k: number }
export class GroundView {
  readonly group = new THREE.Group(); readonly u = airUniforms();
  /** where the light comes from: the nearest three to him are lit */
  readonly lamps: Lamp[] = [];
  protected readonly solid = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 }); protected readonly metal = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.55 });
  protected readonly glow = new THREE.MeshBasicNodeMaterial({ vertexColors: true });
  protected readonly cars: { ride: Ride; group: THREE.Group; rise?: () => number }[] = []; protected readonly rng: Rng;
  constructor(readonly at: { rides: Rides; station: { solids: Solid[] }; id: string }, readonly air: Air) {
    const { u } = this; this.rng = new Rng(at.id);
    u.high.value.setHex(air.high); u.low.value.setHex(air.low); u.sky.value.setHex(air.sky); u.ground.value.setHex(air.ground); u.sun.value.setHex(air.sun).multiplyScalar(air.bright); u.line.value = air.line; u.lit.value = air.lit; u.hemi.value = air.hemi;
  }
  protected bake(into: THREE.Object3D, b: Bake, m: THREE.Material, shadows = true): THREE.Mesh | null { if (b.empty) return null; const mesh = new THREE.Mesh(b.geometry(), m); mesh.castShadow = mesh.receiveShadow = shadows; into.add(mesh); return mesh; }
  /** what carries him, or comes at him: made about the middle of its floor */
  protected car(ride: Ride, make: (b: Bake, metal: Bake, glow: Bake, g: THREE.Group) => void, rise?: () => number): THREE.Group {
    const group = new THREE.Group(), b = new Bake(), metal = new Bake(), glow = new Bake(); group.matrixAutoUpdate = false; make(b, metal, glow, group);
    this.bake(group, b, this.solid); this.bake(group, metal, this.metal); this.bake(group, glow, this.glow, false); this.group.add(group); this.cars.push({ ride, group, rise }); return group;
  }
  protected lamp(at: THREE.Vector3, c = 0xffb062, k = 1): void { this.lamps.push({ at, c, k }); }
  protected ground(b: Bake, hue: (s: Solid) => Rgb | null): void { for (const s of this.at.station.solids) { const c = hue(s); if (!c) continue; const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(s.rot?.x ?? 0, s.rot?.y ?? 0, s.rot?.z ?? 0, s.rot?.w ?? 1)).setPosition(s.x, s.y, s.z); b.box(m, 0, 0, 0, s.hx, s.hy, s.hz, c); } }
  /** every ride where it is, `k` of the way from its last tick to this one */
  update(dt: number, k: number): void {
    this.u.t.value += dt;
    for (const { ride, group, rise } of this.cars) { const c = ride.cars[0], p = drawn(c, k); group.matrix.copy(poseMatrix({ ...p, y: p.y + (rise?.() ?? 0), rot: c.pose.rot })); group.matrixWorldNeedsUpdate = true; }
  }
  near(p: { x: number; y: number; z: number }, n: number): Lamp[] { return this.lamps.map((l) => ({ l, d: Math.hypot(l.at.x - p.x, l.at.y - p.y, l.at.z - p.z) })).sort((a, b) => a.d - b.d).slice(0, n).map(({ l, d }) => ({ ...l, k: l.k * clamp(1.6 - d / 14, 0, 1) })); }
}
