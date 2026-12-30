// The little yellow bird that rides in the car beside the old woman.
// Its toes close around the perch at (0, 0, 0). It faces along +z.
import * as THREE from 'three/webgpu';
import { smooth } from '../core/rng';
import { Shape, type V3 } from '../look/parts/shape';
import { SCANS } from '../look/scans/scans';
import { ball, BLACK, plain, soft } from '../look/things/make';

/** Small enough for the mean colour of the scanned paints. Both meshes share one ordinary material. */
export function colour(s: Shape): THREE.BufferGeometry {
  const g = s.build(), tint = g.getAttribute('aTint'), surface = g.getAttribute('aSurf');
  const rgb = new Float32Array(tint.count * 3);
  for (let i = 0; i < tint.count; ++i) {
    const mean = SCANS[Math.round(surface.getX(i) * 255)]?.mean;
    rgb[3 * i] = 2 * tint.getX(i) * (mean?.[0] ?? 1);
    rgb[3 * i + 1] = 2 * tint.getY(i) * (mean?.[1] ?? 1);
    rgb[3 * i + 2] = 2 * tint.getZ(i) * (mean?.[2] ?? 1);
  }
  g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
  for (const a of ['uv', 'aTint', 'aSurf', 'aRun']) g.deleteAttribute(a);
  return g;
}

const butter = plain([.99, .64, .04]), cheek = plain([1, .42, .02]), pale = plain([.97, .85, .5]);
const claws = plain([.46, .18, .07]), bill = plain([.96, .59, .26]);
const neck: V3 = [0, .078, .022], jaw: V3 = [0, .093, .052];

/** One draw. Turn just the vertex runs of the neck, bill and two wings. */
export class Plumage {
  readonly mesh: THREE.Mesh;
  private readonly wings: number[] = [];
  private readonly head: number;
  private readonly beak: number;
  private readonly place: THREE.BufferAttribute;
  private readonly normal: THREE.BufferAttribute;
  constructor(material: THREE.Material) {
    const s = new Shape();
    for (const e of [-1, 1]) {
      const x = e * .011;
      s.tube([[x, .038, -.001], [x, .021, -.005], [x, .006, .003], [x, .002, .007], [x, -.004, .005]], .0017, claws, 4);
      s.tube([[x, .006, .002], [x, .004, -.006], [x, -.003, -.006]], .0014, claws, 3);
      // Tapered tail feathers, cream on the outside.
      for (let i = 0; i < 3; ++i) {
        const a = e * i * .004, b = a * 1.6, tip = -.105 + i * .006;
        s.quad([a - .004, .059, -.026], [a + .004, .059, -.026], [b + .003, .027, tip], [b - .003, .027, tip], i ? pale : butter);
      }
    }
    const belly = s.points;
    s.at([0, .06, 0], 0, () => {
      soft(s, [0, -.032, 0], [.055, .064, .095], butter, 2, 11, 2);
    }, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.42));
    s.repaint(belly, (_scan, _tint, [, y, z]) => {
      const cream = smooth(.096, .039, y - z * .48);
      return { tint: [.91 + .08 * cream, .57 + .29 * cream, .057 + .5 * cream] };
    });
    for (const e of [-1, 1]) {
      this.wings.push(s.points);
      soft(s, [e * .022, .049, -.008], [.019, .034, .072], butter, 6, 7, 2);
      // Overlapping, bowed primaries pale toward the tips. The short
      // row of coverts conceals the roots when the wing is folded.
      for (let i = 0; i < 9; ++i) {
        const r = i / 8, x = e * (.028 + .004 * Math.sin(r * Math.PI)), y = .081 - r * .028;
        const z = -.098 + r * r * .053, end = .034 - .014 * Math.sin(r * 2.2);
        const paint = plain([.99, .72 + .13 * Math.sin(i * 2.4), .32 + .2 * Math.sin(i * 2.4)]);
        const a: V3 = [x, y - .003, -.026], b: V3 = [x * .94, y - .012, -.03];
        s.quad([x * .89, y, .01], [x * .9, y - .008, .012], b, a, i % 3 ? butter : cheek);
        s.quad(a, b, [x * .51, end - .004, z], [x * .52, end, z - .001], paint);
        s.quad([x, y - .003, .008], [x, y - .009, .008], [x * 1.02, y - .008, -.022], [x * 1.01, y - .006, -.025], i % 3 ? paint : pale);
      }
    }
    this.head = s.points;
    soft(s, [0, .071, .03], [.048, .046, .053], butter, 17, 10, 1.95);
    s.repaint(this.head, (_scan, _tint, [x, y, z]) => {
      const crown = smooth(.082, .118, y + z * .15);
      const mask = smooth(.022, .004, Math.hypot(Math.abs(x) - .021, y - .096, z - .039));
      return { tint: [1, .84 - .36 * crown + .17 * mask, .47 - .43 * crown + .31 * mask] };
    });
    for (const e of [-1, 1]) {
      ball(s, [e * .021, .096, .039], .0043, BLACK, 5);
      ball(s, [e * .024, .098, .041], .0011, pale, 3);
    }
    for (const e of [-1, 1]) s.quad([e * .005, .093, .05], [0, .10, .051], [0, .094, .069], [e * .001, .093, .068], bill);
    this.beak = s.points;
    for (const e of [-1, 1]) s.quad([e * .005, .092, .05], [0, .086, .051], [0, .091, .066], [e * .001, .092, .067], claws);
    const g = colour(s);
    // Light transmitted through fine yellow barbs. Weight the upper
    // feathers nearest the strip on the ceiling. Keep the eyes black.
    const c = g.getAttribute('color'), p = g.getAttribute('position');
    for (let i = 0; i < c.count; ++i) {
      if (c.getX(i) < .8) continue;
      const scatter = .44 + .67 * smooth(.028, .103, p.getY(i));
      c.setXYZ(i, c.getX(i) * (1 + scatter), c.getY(i) * (1 + scatter * 1.08), c.getZ(i) * (1 + scatter * .68));
    }
    this.place = (g.getAttribute('position') as THREE.BufferAttribute).clone();
    this.normal = (g.getAttribute('normal') as THREE.BufferAttribute).clone();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .05, 0), .14);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.name = 'the old woman’s canary';
  }

  private readonly q = new THREE.Quaternion();
  private readonly point = new THREE.Vector3();
  private readonly pivot = new THREE.Vector3();
  private readonly angle = new THREE.Euler();
  pose(yaw: number, pitch: number, sing: number, flap: number): void {
    const { geometry } = this.mesh, p = geometry.getAttribute('position'), n = geometry.getAttribute('normal');
    const { q, point, pivot, angle } = this;
    const turn = (i: number, end: number, x: number, y: number, z: number, rest = true) => {
      pivot.set(x, y, z);
      for (; i < end; ++i) {
        point.fromBufferAttribute(rest ? this.place : p, i).sub(pivot).applyQuaternion(q).add(pivot);
        p.setXYZ(i, point.x, point.y, point.z);
        point.fromBufferAttribute(rest ? this.normal : n, i).applyQuaternion(q);
        n.setXYZ(i, point.x, point.y, point.z);
      }
    };
    q.setFromEuler(angle.set(sing * .54, 0, 0));
    turn(this.beak, p.count, ...jaw);
    q.setFromEuler(angle.set(pitch - .17 * sing, yaw, 0, 'YXZ'));
    turn(this.head, this.beak, ...neck);
    turn(this.beak, p.count, ...neck, false);
    for (let i = 0; i < 2; ++i) {
      const e = 2 * i - 1;
      q.setFromEuler(angle.set(.84 * flap, -e * .96 * flap, e * .65 * flap));
      turn(this.wings[i]!, this.wings[i + 1] ?? this.head, .021 * e, .071, .012);
    }
    p.needsUpdate = n.needsUpdate = true;
  }
}
