// What Pui's fire watch has on the floor of the Night Market, drawn: the hose from its standpipe to the nozzle, which swells under his foot; the water that comes out of it; the canvas overhead that
// fills with it until it hangs like a stomach, and the rope that holds it; the stove that goes over. The rules are src/foes/bosses/pui.ts. In the city's metres.
//
// Cost: standpipe, ropes and stove are put together by what they are made of (4 draws and the stove's 2), hose, canvas, water and fire one each, the jet and its line only while they are there. No light of its own: what burns is bright by itself.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { positionGeometry, sin, smoothstep, uniform, vec3 } from '../look/tsl';
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import { Bits } from './bits';
import { PUI, type Ground, type Pui } from '../foes/bosses/pui';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** m over the floor: the canvas when it is empty, how far it hangs when it is full, and the net its ropes go up to; half its size */
const CANVAS = { high: 4, hangs: 1.35, net: 8.2, half: 2.3 } as const, CELLS = 14;
/** all that lies in `g` and never moves in it, as one mesh for each material; the pieces themselves are gone then */
function joined(g: THREE.Group, gone: { dispose(): void }[]): void {
  g.updateMatrixWorld(true); const back = g.matrixWorld.clone().invert(), all: THREE.Mesh[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) all.push(o as THREE.Mesh); }); g.clear();
  for (const mat of new Set(all.map((m) => m.material as THREE.Material))) {
    const those = all.filter((m) => m.material === mat), q = mergeGeometries(those.map((m) => m.geometry.applyMatrix4(back.clone().multiply(m.matrixWorld)))); gone.push(q); const m = new THREE.Mesh(q, mat); m.castShadow = those[0]!.castShadow; m.receiveShadow = true; g.add(m);
  }
}
export class PuiThings {
  readonly group = new THREE.Group(); readonly water = new Bits(260, 'water'); readonly fire = new Bits(200, 'fire');
  private readonly hose: THREE.Mesh; private readonly canvas: THREE.Mesh; private readonly stove = new THREE.Group(); private readonly sign: THREE.Mesh; private readonly rope: THREE.Mesh; private readonly clock: N = uniform(0); private readonly gone: { dispose(): void }[] = []; private full = 0; private cut = 0; private over = 0; private owes = 0; private burns = 0; private swell = -1; private laid = -1; /** pictures in which jet, line and water are drawn too small to be seen, so that their shaders are there when they come */ private warm = 6;
  constructor(readonly g: Ground) {
    const { group, gone } = this, floor = g.mid.y, mat = (o: ConstructorParameters<typeof THREE.MeshStandardNodeMaterial>[0]): THREE.MeshStandardNodeMaterial => { const m = new THREE.MeshStandardNodeMaterial(o); gone.push(m); return m; }, add = (q: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = group): THREE.Mesh => { gone.push(q); const o = new THREE.Mesh(q, m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    const iron = mat({ color: 0x3a3c3d, roughness: 0.55, metalness: 0.7 }), red = mat({ color: 0x8e2a1c, roughness: 0.5, metalness: 0.35 }), rubber = mat({ color: 0xb39a6a, roughness: 0.85 }), cloth = mat({ color: 0x8b8468, roughness: 0.92, side: THREE.DoubleSide }), hemp = mat({ color: 0xa28a5c, roughness: 0.95 });
    this.hose = add(new THREE.BufferGeometry(), rubber); this.lays(0); const stands = new THREE.Group(); group.add(stands);
    // the standpipe it comes from
    const tap = g.hose[0]!, pipe = new THREE.Group(); pipe.position.set(tap.x, floor, tap.z); stands.add(pipe); add(new THREE.CylinderGeometry(0.075, 0.09, 0.95, 14).translate(0, 0.475, 0), red, pipe); add(new THREE.SphereGeometry(0.095, 14, 8, 0, 7, 0, 1.6).translate(0, 0.94, 0), red, pipe); add(new THREE.TorusGeometry(0.1, 0.014, 6, 18).rotateX(Math.PI / 2).translate(0, 1.07, 0), iron, pipe);
    // the canvas, four ropes to the net, and the one that holds it
    this.canvas = add(new THREE.PlaneGeometry(CANVAS.half * 2, CANVAS.half * 2, CELLS, CELLS).rotateX(-Math.PI / 2), cloth); this.canvas.position.set(g.canvas.at.x, floor + CANVAS.high, g.canvas.at.z);
    const line = (a: THREE.Vector3, b: THREE.Vector3, r: number): void => { const l = a.distanceTo(b), q = new THREE.CylinderGeometry(r, r, l, 6); q.translate(0, l / 2, 0); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())); q.translate(a.x, a.y, a.z); add(q, hemp, stands); };
    const at = g.canvas.at, corner = (x: number, z: number): THREE.Vector3 => V(at.x + x * CANVAS.half, floor + CANVAS.high, at.z + z * CANVAS.half); for (const x of [-1, 1]) for (const z of [-1, 1]) line(corner(x, z), V(at.x + x * (CANVAS.half + 0.5), floor + CANVAS.net, at.z + z * (CANVAS.half + 0.5)), 0.014);
    const rope = g.canvas.rope, near = [corner(1, -1), corner(1, 1), corner(-1, 1), corner(-1, -1)].sort((a, b) => Math.hypot(a.x - rope.x, a.z - rope.z) - Math.hypot(b.x - rope.x, b.z - rope.z))[0]!; line(V(rope.x, floor + 0.1, rope.z), near, 0.02); add(new THREE.TorusGeometry(0.09, 0.02, 6, 16).translate(rope.x, floor + 0.1, rope.z), iron, stands); joined(stands, gone);
    // the stove: a drum with a door of holes, a pan on it, on three feet
    this.stove.position.set(g.stove.x, floor, g.stove.z); group.add(this.stove); add(new THREE.CylinderGeometry(0.3, 0.27, 0.62, 18).translate(0, 0.42, 0), iron, this.stove); add(new THREE.CylinderGeometry(0.34, 0.2, 0.1, 18).translate(0, 0.8, 0), iron, this.stove); for (const a of [0, 2.1, 4.2]) add(new THREE.BoxGeometry(0.05, 0.14, 0.05).translate(Math.sin(a) * 0.2, 0.07, Math.cos(a) * 0.2), iron, this.stove);
    const glows = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(2.4, 0.75, 0.16) }); gone.push(glows); for (const a of [-0.5, 0, 0.5]) add(new THREE.BoxGeometry(0.09, 0.05, 0.02).translate(0, 0.3, 0.29).rotateY(a + Math.PI), glows, this.stove).castShadow = false; joined(this.stove, gone);
    // where her water will come: a line on the floor, as everything that is on its way has one
    const s = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.35, 1.1, 1.7), transparent: true, opacity: 0.5, depthWrite: false }); gone.push(s); this.sign = add(new THREE.PlaneGeometry(PUI.jet.half * 2, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), s); this.sign.castShadow = false; this.sign.visible = false;
    // the water itself, as a rope of it that opens out and sinks on its way, with spray round it
    const w = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), rod = new THREE.CylinderGeometry(1, 1, 1, 10, 26, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), P = rod.attributes.position as THREE.BufferAttribute; gone.push(w); for (let i = 0; i < P.count; i++) { const k = P.getZ(i), r = 0.035 + 0.17 * k; P.setXYZ(i, P.getX(i) * r, P.getY(i) * r + 0.5 * k - 1.15 * k * k, k); }
    const far: N = positionGeometry.z, runs: N = sin(far.mul(46).sub(this.clock.mul(38)).add(positionGeometry.x.mul(30))).mul(0.5).add(0.5); w.colorNode = vec3(0.62, 0.78, 0.9).mul(runs.mul(0.5).add(0.75)); w.opacityNode = (smoothstep as N)(1, 0.55, far).mul(runs.mul(0.3).add(0.5)); this.rope = add(rod, w); this.rope.castShadow = this.rope.receiveShadow = false; this.rope.visible = false; this.rope.frustumCulled = false; this.rope.name = 'their jet';
    group.add(this.water.mesh, this.fire.mesh); this.hangs(0);
  }
  /** the hose, so thick: flat and empty, or tight with water that can't get out */
  private lays(swell: number): void {
    const k = Math.round(swell * 12) / 12; if (k === this.swell) return; this.swell = k; const { hose, mid } = this.g, r = 0.042 + 0.05 * k, was = this.hose.geometry;
    this.hose.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hose.map((p) => V(p.x, mid.y + r, p.z)), false, 'centripetal'), 90, r, 9); was.dispose();
  }
  private hangs(full: number): void {
    const k = Math.round(full * 60) / 60; if (k === this.laid) return; this.laid = k; const at = this.canvas.geometry.attributes.position as THREE.BufferAttribute, h = CANVAS.half;
    for (let i = 0; i < at.count; i++) { const x = at.getX(i) / h, z = at.getZ(i) / h, b = (1 - x * x) * (1 - z * z); at.setY(i, -(0.28 * b + (CANVAS.hangs - 0.28) * k * b ** 1.4) + 0.03 * Math.sin(x * 9 + z * 5) * (1 - k)); } at.needsUpdate = true; this.canvas.geometry.computeVertexNormals();
  }
  /** all that has been put into it comes down at once */ falls(): void { this.cut = 0.55; }
  /** the hose has blown Wai off her feet */ bursts(): void { const { nozzle } = this, w = this.water; for (let i = 0; i < 90; i++) { const a = w.dice(0, 6.283), s = w.dice(1, 5); w.add(nozzle.x, this.g.mid.y + 0.4, nozzle.z, Math.sin(a) * s, w.dice(2, 8), Math.cos(a) * s, w.dice(0.5, 1.1), w.dice(0.05, 0.2), 1.8); } }
  private get nozzle(): Vec { return this.g.hose.at(-1)!; }
  draw(dt: number, w: Pui | null, tip: Vec | null): void {
    const { g, water, fire, nozzle } = this, floor = g.mid.y; this.lays(w?.swell ?? 0); this.full += ((w?.water ?? 0) - this.full) * Math.min(1, dt * (this.cut > 0 ? 9 : 2.4)); this.hangs(clamp(this.full, 0, 1));
    const jet = w?.part === 2 ? w.jet : null, aims = jet?.does === 'aims'; this.sign.visible = !!aims; if (aims && jet) { this.sign.position.set(nozzle.x, floor + 0.025, nozzle.z); this.sign.rotation.y = jet.yaw; this.sign.scale.set(1, 1, PUI.jet.far); (this.sign.material as THREE.MeshBasicNodeMaterial).opacity = 0.25 + 0.4 * clamp(1 - jet.t / PUI.jet.aims, 0, 1); }
    const from = tip ?? { x: nozzle.x, y: floor + 1, z: nozzle.z };
    this.clock.value += dt; const comes = jet?.does === 'comes'; this.rope.visible = comes; if (this.warm > 0) { this.warm--; for (const m of [this.rope, this.sign]) { m.visible = true; m.position.set(g.mid.x, floor + 0.05, g.mid.z); m.scale.setScalar(0.001); } water.add(g.mid.x, floor, g.mid.z, 0, 0, 0, 0.1, 0.001); }
    if (comes && jet) { this.rope.position.set(from.x, from.y, from.z); this.rope.rotation.y = jet.yaw; this.rope.scale.set(1, 1, PUI.jet.far * clamp((PUI.jet.lasts - jet.t) * 5, 0.05, 1)); }
    if (jet?.does === 'comes') { const s = Math.sin(jet.yaw), c = Math.cos(jet.yaw); for (let i = 0; i < dt * 260; i++) { const v = water.dice(13, 17), o = water.dice(-0.7, 0.7); water.add(from.x, from.y, from.z, s * v + c * o, water.dice(-0.2, 1.1), c * v - s * o, water.dice(0.5, 0.85), water.dice(0.09, 0.22), 2.6); } }
    if (this.cut > 0) { this.cut -= dt; const { at } = g.canvas; for (let i = 0; i < dt * 420; i++) { const a = water.dice(0, 6.283), r = 2 * Math.sqrt(water.dice(0, 1)); water.add(at.x + Math.sin(a) * r, floor + CANVAS.high - 0.9, at.z + Math.cos(a) * r, Math.sin(a) * 0.6, water.dice(-3, 0), Math.cos(a) * 0.6, water.dice(0.7, 1.1), water.dice(0.12, 0.3), 1.6); } }
    // (it lies there and burns until somebody has put it out: the hose does that)
    const burns = w?.state === 'fire'; this.over += ((burns || this.over > 0.5 ? 1 : 0) - this.over) * Math.min(1, dt * 7); this.stove.rotation.z = 1.5 * this.over; this.stove.position.y = floor + 0.28 * this.over; this.burns += ((burns && w?.f.yielded !== true ? 1 : 0) - this.burns) * Math.min(1, dt * (burns ? 3 : 0.9));
    this.owes += dt * (14 + 120 * this.burns); const wide = 0.12 + 1.1 * this.burns; for (; this.owes >= 1; this.owes--) { const a = fire.dice(0, 6.283), r = wide * Math.sqrt(fire.dice(0, 1)), low = this.over > 0.5; fire.add(g.stove.x + Math.sin(a) * r, floor + (low ? 0.08 : 0.84), g.stove.z + Math.cos(a) * r, fire.dice(-0.15, 0.15), fire.dice(0.5, 1.6), fire.dice(-0.15, 0.15), fire.dice(0.25, 0.4 + 0.5 * this.burns), fire.dice(0.12, 0.2 + 0.35 * this.burns), 0.4); }
    water.draw(dt, floor); fire.draw(dt, floor);
  }
  end(): void { this.group.removeFromParent(); this.hose.geometry.dispose(); for (const q of this.gone) q.dispose(); this.water.end(); this.fire.end(); }
}
