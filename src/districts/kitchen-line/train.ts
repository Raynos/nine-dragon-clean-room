// The train that goes over the street: nine olive cars on the railway that crosses the whole city from cliff to cliff. It is seen from 28 m below, so
// it is light: two draws for all nine, plus one set of sliding panes only at a meal stop.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TRACK } from '../../rides/city-train';
import { CARS } from '../../rides/train';
import { KitchenRail, reserved } from './empty-stop-rail';

const RAIL = TRACK.y + .03;
type Box = readonly [x: number, y: number, z: number, l: number, h: number, w: number, colour: number];
const OLIVE = 0x4c5a3a, DARK = 0x1c1c1e, CREAM = 0xa39468, IRON = 0x3a2a22;
const made = (boxes: readonly Box[]): THREE.BufferGeometry => mergeGeometries(boxes.map(([x, y, z, l, h, w, colour]) => { const g = new THREE.BoxGeometry(l, h, w).translate(x, y, z), c = new THREE.Color(colour), n = g.attributes.position!.count; g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => c.toArray()[i % 3]!), 3)); return g; }))!;
function body(): Box[] {
  const all: Box[] = [[0, 1.25, 0, 18.3, 0.16, 3.4, DARK], [0, 4.1, 0, 18.4, 0.22, 3.1, IRON], [0, 4.22, 0, 18, 0.1, 2.3, IRON], [0, 0.85, 0, 7, 0.6, 2.1, DARK]];
  for (const s of [-1, 1]) {
    all.push([0, 1.85, s * 1.7, 18.4, 1.1, 0.1, OLIVE], [0, 3.75, s * 1.7, 18.4, 0.6, 0.1, OLIVE], [0, 2.44, s * 1.74, 18.4, 0.09, 0.08, CREAM], [s * 9.15, 2.7, 0, 0.1, 2.7, 3.4, OLIVE]);
    for (let k = 0; k <= 12; k++) all.push([-9.2 + k * (18.4 / 12), 2.95, s * 1.7, k % 6 ? 0.3 : 0.8, 1.1, 0.1, OLIVE]);
    for (const x of [-6.2, 6.2]) { all.push([x, 0.72, s * 0.95, 3.1, 0.5, 0.16, DARK]); for (const w of [-1, 1]) all.push([x + w * 0.95, 0.46, s * 0.75, 0.88, 0.88, 0.12, DARK]); }
  }
  return all;
}
export class Passing {
  readonly group = new THREE.Group();
  readonly rail = new KitchenRail();
  private readonly hull: THREE.InstancedMesh;
  private readonly glass: THREE.InstancedMesh;
  private readonly window: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4();
  private yielded = false;
  private readonly panes: Box[] = [-1, 1].flatMap(s => Array.from({ length: 12 }, (_, k): Box =>
    [-9.2 + (k + .5) * (18.4 / 12), 2.95, s * 1.64, 1.25, 1, .03, k % 5 === 3 ? 0x5a3c1c : 0xffc684]));
  constructor() {
    const light = new THREE.MeshBasicNodeMaterial({ vertexColors: true });
    this.hull = new THREE.InstancedMesh(made(body()), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .6, metalness: .1 }), CARS);
    this.glass = new THREE.InstancedMesh(made(this.panes), light, CARS);
    this.window = new THREE.InstancedMesh(made([[0, 0, 0, 1.25, 1, .03, 0xffffff]]), light, this.panes.length);
    this.panes.forEach((p, i) => this.window.setColorAt(i, new THREE.Color(p[6])));
    for (const p of [this.hull, this.glass, this.window]) {
      p.frustumCulled = false;
      p.name = 'Passing train';
      this.group.add(p);
    }
    this.step(0);
  }
  /** A through window. Roll the panes on both sides up to their top runners. */
  private serve(x: number): void {
    const { window, rail, panes, m } = this;
    for (let i = 0; i < panes.length; i++) {
      const [dx, y, z] = panes[i]!, h = i % 12 === rail.window ? rail.open : 0;
      m.makeScale(1, Math.max(.001, 1 - h), 1).setPosition(x + dx, RAIL + y + h * .5, TRACK.z + z);
      window.setMatrixAt(i, m);
    }
    window.visible = true;
    window.instanceMatrix.needsUpdate = true;
  }
  /** The first car goes ahead; a car still in the rock, or in it again, is not drawn */
  step(dt: number): void {
    const { group, hull, glass, rail, m } = this;
    if (reserved()) {
      if (!this.yielded) rail.put(-6);
      this.yielded = true;
      group.visible = this.window.visible = false;
      return;
    }
    this.yielded = false;
    rail.step(dt);
    const serving = rail.pane;
    this.window.visible = false;
    let cars = 0, lit = 0;
    for (let i = 0; i < CARS; i++) {
      const x = rail.x(i);
      if (x < TRACK.from || x > TRACK.to) continue;
      m.makeTranslation(x, RAIL, TRACK.z);
      hull.setMatrixAt(cars++, m);
      if (i === serving) this.serve(x);
      else glass.setMatrixAt(lit++, m);
    }
    group.visible = cars > 0;
    hull.count = cars;
    glass.count = lit;
    hull.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true;
  }
  /** It is wanted now: out of the rock at once, unless one is on its way already */
  comes(): void { if (!this.group.visible && !reserved()) { this.rail.comes(); this.step(0); } }
  /** for a picture: so many seconds after it came out */ put(seconds: number): void { this.rail.put(seconds); this.step(0); }
  end(): void {
    this.rail.release();
    for (const p of [this.hull, this.glass, this.window]) { p.geometry.dispose(); p.dispose(); }
    for (const p of [this.hull, this.glass]) (p.material as THREE.Material).dispose();
  }
}
