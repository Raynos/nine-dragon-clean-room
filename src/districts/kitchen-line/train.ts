// The train that goes over the street: nine olive cars on the railway that crosses the whole city from cliff to cliff. It is seen from 28 m below, so
// it is light: two draws for all nine, the bodies and the lit windows.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { line } from '../../rides/city-train';

/** the track in the city's metres: its middle, the top of its rails, and the two cliffs it comes out of */
const TRACK = { z: -0.7, y: 278.05, from: -205, to: 204 } as const, CARS = 9, PITCH = 18.9, SPEED = 17, /** seconds between the last car of one and the first of the next */ PAUSE = 26;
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
  readonly group = new THREE.Group(); private readonly parts: THREE.InstancedMesh[]; private readonly m = new THREE.Matrix4(); private t = PAUSE - 6;
  constructor() {
    const panes: Box[] = [-1, 1].flatMap((s) => Array.from({ length: 12 }, (_, k): Box => [-9.2 + (k + 0.5) * (18.4 / 12), 2.95, s * 1.64, 1.25, 1, 0.03, k % 5 === 3 ? 0x5a3c1c : 0xffc684]));
    this.parts = [new THREE.InstancedMesh(made(body()), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 }), CARS), new THREE.InstancedMesh(made(panes), new THREE.MeshBasicNodeMaterial({ vertexColors: true }), CARS)];
    for (const p of this.parts) { p.frustumCulled = false; p.name = 'Passing train'; this.group.add(p); } this.step(0);
  }
  /** The first car goes ahead; a car still in the rock, or in it again, is not drawn */
  step(dt: number): void {
    this.t += dt; const long = TRACK.to - TRACK.from, whole = long + CARS * PITCH, turn = PAUSE + whole / SPEED, n = Math.floor(this.t / turn), back = n % 2 === 1, gone = (this.t - n * turn - PAUSE) * SPEED; let on = 0;
    for (let i = 0; i < CARS; i++) { const s = gone - i * PITCH - PITCH / 2; if (s < 0 || s > long) continue; this.m.makeTranslation(back ? TRACK.to - s : TRACK.from + s, TRACK.y, TRACK.z); for (const p of this.parts) p.setMatrixAt(on, this.m); on++; }
    /* (there is one train on the line) */ this.group.visible = on > 0 && !line.taken; for (const p of this.parts) { p.count = on; p.instanceMatrix.needsUpdate = true; }
  }
  /** It is wanted now: out of the rock at once, unless one is on its way already */
  comes(): void { if (this.group.visible) return; const turn = PAUSE + (TRACK.to - TRACK.from + CARS * PITCH) / SPEED; this.t = Math.floor(this.t / turn) * turn + PAUSE; this.step(0); }
  /** for a picture: so many seconds after it came out */ put(seconds: number): void { this.t = PAUSE + seconds; this.step(0); }
  end(): void { for (const p of this.parts) { p.geometry.dispose(); (p.material as THREE.Material).dispose(); } }
}
