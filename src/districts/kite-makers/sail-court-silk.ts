import * as THREE from 'three/webgpu';
import { hourAt, toSun } from '../../look/light/hours';
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import { Y } from './plan';
import { cane, ink, red, silk, STONE, tea } from './sail-court';

// A local paper swallow, entirely separate from the great kites over
// the updrafts. Its broken right tip is the same cut as the paper below.
const heart: V3 = [0, 0, -.072];
const wing: V3[] = [
  [0, .626, 0], [.185, .28, 0], [.507, .364, 0], [.679, -.039, 0], [.209, -.154, 0],
  [.381, -.627, 0], [0, -.307, 0], [-.381, -.627, 0], [-.209, -.154, 0],
  [-.679, -.039, 0], [-1.195, .532, 0], [-.507, .364, 0], [-.185, .28, 0],
];
const tip: V3 = [1.195, .532, 0];
function paper(s: Shape, a: V3, b: V3, c: V3, tint: Paint): void {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), u = new THREE.Vector3(...c);
  const n = new THREE.Vector3().crossVectors(q.sub(p), u.sub(p)).normalize();
  for (const face of [1, -1]) {
    const normal: V3 = [n.x * face, n.y * face, n.z * face];
    const point = (at: V3) => s.point(at, normal, at[0], at[1], tint, 0, 0);
    s.tri(point(a), point(face > 0 ? b : c), point(face > 0 ? c : b));
  }
}

export function swallow(): Shape {
  const s = new Shape();
  const colour = [red, silk, ink, tea, ink, red, red, ink, tea, ink, ink, silk, red];
  for (const [i, p] of wing.entries()) {
    const q = wing[(i + 1) % wing.length];
    paper(s, heart, p, q, colour[i]);
    s.tube([p, q], .009, ink, 4);
  }
  s.tube([wing[0], heart, wing[6]], .017, cane, 6);
  s.tube([wing[10], heart, [.55, .192, -.018]], .015, cane, 6);
  // Ink feather bars, and eyes on both sides of the ridge.
  for (const side of [-1, 1]) {
    const quill = (a: number, b: number): V3 => [
      a * wing[10][0] + b * wing[9][0], a * wing[10][1] + b * wing[9][1], (1 - a - b) * heart[2] + side * .004,
    ];
    paper(s, quill(.82, .072), quill(.36, .18), quill(.27, .38), silk);
    paper(s, quill(.57, .36), quill(.15, .74), quill(.22, .62), tea);
    const x = side * .074;
    s.tube([[x, .339, -.048], [x, .339, .014]], .042, ink, 8, true);
    s.tube([[x, .344, -.051], [x, .344, .018]], .019, silk, 6, true);
  }
  return s;
}

export function patch(): Shape {
  const s = new Shape();
  paper(s, wing[2], tip, wing[3], red);
  s.tube([wing[2], tip, wing[3]], .013, cane, 5);
  for (const z of [-.006, .006]) {
    paper(s, [1.03, .425, z], [.626, .244, z], [.65, .171, z], silk);
    paper(s, [.91, .281, z], [.704, .088, z], [.651, .141, z], ink);
  }
  for (let i = 0; i < 5; i++) {
    const x = .54 + .028 * i, y = .316 - .072 * i;
    for (const z of [-.015, .015]) s.tube([[x - .04, y - .017, z], [x + .04, y + .017, z]], .009, silk, 4);
  }
  return s;
}

// The last triangle is sewn on. Share these corners with the caster.
const outline = [heart, ...wing, tip];
const triangles = wing.flatMap((_, i) => [0, i + 1, (i + 1) % wing.length + 1]);
const lamp = { x: 190, y: Y + 4.05, z: -240.8 + 1.5 }; // yardLamp beside the maker
const floor = STONE + .022;

// On phones the city has no solar shadow map. In the evening this
// particular lamp, below the long shadows, is what lights the paper.
// Project only over the flat stone. Fade before crossing the real edge.
export class PassingShade {
  private readonly at = new THREE.Vector3();
  private readonly position = new THREE.BufferAttribute(new Float32Array(outline.length * 3), 3);
  private readonly geometry = new THREE.BufferGeometry();
  private readonly material = new THREE.MeshBasicNodeMaterial({
    color: 0x110c13, opacity: .29, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  readonly mesh = new THREE.Mesh(this.geometry, this.material);
  private bearing = NaN;
  private sun = [0, 1, 0];
  constructor(private readonly phone: boolean) {
    this.geometry.userData.writes = ['position'];
    this.position.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', this.position);
    this.geometry.setIndex([...triangles, 3, outline.length - 1, 4]);
    this.mesh.name = 'Swallow over the chalk';
    this.mesh.visible = false;
    // Keep a constant bound over all possible projections. A bound
    // computed at the first frame would cut out the moving tip.
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(196.25, floor, -246), 9.7);
  }
  project(m: THREE.Matrix4, hour: number, repaired: boolean, wet: number): void {
    const lit = hour >= 18 || hour < 7;
    this.mesh.visible = false;
    if (!lit && !this.phone) return;
    if (!lit && (!Number.isFinite(this.bearing) || Math.abs(this.bearing - hour) > .004)) {
      this.bearing = hour;
      this.sun = toSun(hourAt(hour));
    }
    const [dx, dy, dz] = this.sun;
    let room = .55;
    for (let i = 0; i < outline.length; i++) {
      const p = this.at.set(...outline[i]).applyMatrix4(m);
      const down = p.y - floor;
      const k = down / (lit ? lamp.y - p.y : dy);
      const x = p.x + k * (lit ? p.x - lamp.x : -dx);
      const z = p.z + k * (lit ? p.z - lamp.z : -dz);
      if (k <= 0 || !Number.isFinite(k)) return;
      room = Math.min(room, x - 187.5, 205 - x, z + 249.83, -242.18 - z);
      if (room <= 0) return;
      this.position.setXYZ(i, x, floor, z);
    }
    this.position.needsUpdate = true;
    this.geometry.setDrawRange(0, triangles.length + (repaired ? 3 : 0));
    this.material.opacity = room * .61 * (1 - .69 * Math.min(1, wet));
    this.mesh.visible = true;
  }
}
