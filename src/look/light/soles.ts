// Where somebody stands, the floor is dark under his soles, and softly so round his feet (FloorShade of the crowds, src/crowd). The
// lamps' own shade knows houses only, so without this the hero and whoever he fights seem to float. It takes the feet from the
// bones and the floor from the place's boxes: no height has to be told to it, and in the air there is none.
//
// One draw for everybody. Short probes beneath the feet and along each projected shadow,
// every picture up to CLOSE from the lens, every second one beyond.
import * as THREE from 'three/webgpu';
import { cameraPosition, normalize } from '../tsl';
import { FLOOR_GAP, FloorShade } from '../../crowd/floor-shade';
import type { Boxes } from './boxes';

/** m from the lens, if the place names none; from where on they are looked at only in every second picture; and how far under a foot the floor is looked for */
const FAR = 30, CLOSE = 6, DEEP = 0.7, NEARER = 0.05;
/** an ankle's and a toe joint's height over the floor when the sole is flat on it (m) */
const ANKLE = 0.1, TOE = 0.035;
/** where floors are: how far a ray gets, at most `far`; and whether a place lies inside something. The light's own boxes, or (the city) what one walks on */
export interface Floors { camera?: THREE.Camera; /** m from the lens: nobody has it farther off */ far?: number; ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number): number; inside(x: number, y: number, z: number): boolean }
/** the light's boxes as floors */
export const floorsOf = (boxes: Boxes): Floors => ({ ray: (x, y, z, dx, dy, dz, far) => boxes.ray(x, y, z, dx, dy, dz, far), inside: (x, y, z) => { const { at } = boxes; return boxes.near(x, y, z, x, y, z).some((n) => { const o = n * 6; return x > at[o]! && y > at[o + 1]! && z > at[o + 2]! && x < at[o + 3]! && y < at[o + 4]! && z < at[o + 5]!; }); } });
type Put8 = Parameters<FloorShade['put']>;
// The painted treads in Four Towers and the planks in Hanging Village stand
// 4–8 cm proud of their colliders. Keep a faint second contact in the same
// draw, pulled along the eye ray. A single strong bias bleeds over the shoe.
function contact(put: (...p: Put8) => void, eye: THREE.Vector3 | null, x: number, y: number, z: number, dx: number, dz: number, length: number, dark: number, width: number): void {
  if (eye && dark > 0 && eye.y > y + FLOOR_GAP) {
    const u = eye.x - x, v = eye.y - y - FLOOR_GAP, w = eye.z - z, distance = Math.sqrt(u * u + v * v + w * w);
    if (distance < CLOSE + 1) {
      const fade = Math.min(1, CLOSE + 1 - distance), shift = Math.min(.1, .16 / distance, .058 / v);
      put(x, y, z, dx, dz, length, dark * (1 - .2 * fade), width);
      put(x + u * shift, y + v * shift, z + w * shift, dx, dz, length, dark * .52 * fade, width);
      return;
    }
  }
  put(x, y, z, dx, dz, length, dark, width);
}
type Limb = { a: THREE.Object3D; b: THREE.Object3D; wide: number; weight: number };
type Feet = { all: { ankle: THREE.Bone; toe: THREE.Object3D | null }[]; limbs: Limb[]; /** what was laid down for them last */ puts: Put8[]; far: number; turn: number };

/** The nearby cast uses the actual bones, in the same draw as the shoes.
 * Allow for other rigs. Their own contacts and single soft cast still work. */
function limbs(body: THREE.Object3D): Limb[] {
  const links: Limb[] = [];
  const add = (from: string, to: string, wide: number, weight: number) => {
    const a = body.getObjectByName(from), b = body.getObjectByName(to);
    if (a && b) links.push({ a, b, wide, weight });
  };
  add('hips', 'head', 1.18, .83);
  if (!links.length) return links;
  for (const side of ['L', 'R']) {
    add('foot' + side, 'shin' + side, .46, .72);
    add('shin' + side, 'hips', .72, .63);
    add('chest', 'hand' + side, .48, .42);
  }
  return links.length >= 5 ? links : [];
}

export class Soles {
  readonly shade = new FloorShade(256);
  /** (held weakly: who has left for good must be free to go, and nobody has to say so; who comes back still has his feet) */
  private readonly all = new Set<WeakRef<THREE.Object3D>>(); private readonly feet = new WeakMap<THREE.Object3D, Feet>(); private readonly a = new THREE.Vector3(); private readonly t = new THREE.Vector3();
  private readonly forward = new THREE.Vector3();
  private pictures = 0; private readonly far: number;
  constructor(private readonly boxes: Floors) {
    this.far = boxes.far ?? FAR;
    // (stones are drawn uneven, a little over the box he stands on, and would bury it: drawn so much nearer along the same look, it stays where it is in the picture)
    const m = this.shade.material as { positionNode: unknown }, p = m.positionNode as any; m.positionNode = p.add(normalize(cameraPosition.sub(p)).mul(NEARER)); // eslint-disable-line @typescript-eslint/no-explicit-any
  }
  get mesh(): THREE.Mesh { return this.shade.mesh; }
  dispose(): void { this.shade.mesh.geometry.dispose(); this.shade.material.dispose(); }
  /** everybody with feet in here casts it from now on; asked twice, nothing changes */
  on(body: THREE.Object3D): void {
    if (this.feet.has(body)) return; const feet: Feet['all'] = [], had = new Set<THREE.Object3D>();
    body.traverse((o) => { if (!(o as THREE.SkinnedMesh).isSkinnedMesh) return; for (const b of (o as THREE.SkinnedMesh).skeleton.bones) if (/foot/i.test(b.name) && !/ik|twist|end/i.test(b.name) && !had.has(b)) { had.add(b); feet.push({ ankle: b, toe: b.children.find((c) => (c as THREE.Bone).isBone) ?? null }); } });
    if (feet.length) { this.feet.set(body, { all: feet, limbs: limbs(body), puts: [], far: 0, turn: this.all.size % 2 }); this.all.add(new WeakRef(body)); }
  }
  /** once a picture */
  frame(scene: THREE.Object3D, eye: THREE.Vector3): void {
    const { shade, a, t, far: FAR } = this; shade.begin(scene, true); this.pictures++;
    const forward = this.boxes.camera?.getWorldDirection(this.forward);
    for (const ref of this.all) {
      const body = ref.deref(), feet = body && this.feet.get(body); if (!body || !feet) { this.all.delete(ref); continue; }
      let top: THREE.Object3D | null = body, seen = true; while (top) { if (!top.visible) seen = false; if (top === scene) break; top = top.parent; } if (!seen || !top) { feet.puts.length = 0; continue; }
      // Allow 2.6 m of cast shadow, a full stride and a soft edge. Twelve
      // actors stood at the rail behind the opening camera, costing dozens of rays.
      if (forward && a.setFromMatrixPosition(feet.all[0].ankle.matrixWorld).sub(eye).dot(forward) < -3.8) {
        feet.puts.length = 0; continue;
      }
      if (feet.puts.length && feet.far > CLOSE && this.pictures % 2 !== feet.turn) { for (const p of feet.puts) shade.put(...p); continue; }
      feet.puts.length = 0; const put = (...p: Put8): void => { feet.puts.push(p); shade.put(...p); };
      const stood: [number, number, number, number, number, number][] = []; let x = 0, z = 0, n = 0, floor = -Infinity, deepest = Infinity, lift = Infinity, far = 0;
      for (const { ankle, toe } of feet.all) {
        a.setFromMatrixPosition(ankle.matrixWorld); feet.far = far = a.distanceTo(eye); if (far > FAR) break;
        if (toe) t.setFromMatrixPosition(toe.matrixWorld); else t.set(0, 0.15, 0).applyMatrix4(ankle.matrixWorld);
        const X = (a.x + t.x) / 2, Z = (a.z + t.z) / 2, from = Math.max(a.y, t.y) + 0.2, deep = this.boxes.ray(X, from, Z, 0, -1, 0, DEEP);
        // (the light's boxes are coarse: before a door he may stand inside one, and then his own height has to do)
        let y = from - deep; if (deep >= DEEP) { if (!this.boxes.inside(X, from, Z)) continue; y = body.matrixWorld.elements[13]!; }
        const up = Math.max(0, Math.min(a.y - ANKLE, t.y - TOE) - y);
        lift = Math.min(lift, up);
        stood.push([X, y, Z, up, t.x - a.x, t.z - a.z]); x += a.x; z += a.z; n++; floor = Math.max(floor, y); deepest = Math.min(deepest, y);
      }
      // (seen from the side, as on a stair, the shoe hides less of its own dark: a little less of it there, and wider)
      const level = floor - deepest < .06, fades = Math.max(0, Math.min(1, (FAR - far) / 6));
      const lens = shade.inCity && level ? eye : null;
      for (const [fx, fy, fz, up, dx, dz] of stood) contact(put, lens, fx, fy, fz, dx, dz, -0.3, (level ? 1 : 0.85) * Math.max(0, 1 - up / 0.12) * fades, level ? 0.38 : 0.44);
      // (on a stair one foot stands higher, and a disc round both would hang in the air over the lower step: each foot has one of its own there, wider than the shoe that hides the other)
      if (n && level) {
        x /= n; z /= n;
        // Only the individual shoes go really dark. During the suspended
        // part of a stride the broad contact opens up under both of them.
        const broad = (shade.inCity ? .31 : .72) * Math.max(0, 1 - lift / .31);
        contact(put, lens, x, floor, z, 0, 1, -.8, broad * fades, 1.1);
        const detail = feet.limbs.length ? Math.min(1, Math.max(0, (CLOSE + .75 - far) / 1.25)) : 0;
        shade.cast(body.id, x, floor, z, 1.72, far, (dx, dz, long, dark, flat, height) => {
          // A lamp can throw his shadow clear over a landing. Stop at its edge.
          const steps = Math.ceil(long / .75), stride = long / steps;
          for (let j = 1; j <= steps; j++) {
            const d = j * stride, down = this.boxes.ray(x + d * dx, floor + .18, z + d * dz, 0, -1, 0, .36);
            if (Math.abs(down - .18) > .065) { long = d - stride; break; }
          }
          if (long <= .25) return;
          if (detail < 1) put(x, floor, z, dx, dz, long, dark * fades * (1 - detail), .95);
          if (!detail) return;
          // Intersect lamp-to-joint rays with this tread. At a low lamp the
          // upper body may project beyond the edge. Fade what reaches it.
          const project = (bone: THREE.Object3D, p: THREE.Vector3) => {
            p.setFromMatrixPosition(bone.matrixWorld);
            const up = Math.max(0, p.y - floor), ratio = up / Math.max(.01, height - up);
            const u = dx * flat + p.x - x, v = dz * flat + p.z - z, d = Math.sqrt(u * u + v * v);
            const scale = Math.min(ratio, long / Math.max(.01, d));
            p.x += u * scale; p.z += v * scale;
            return Math.max(0, Math.min(1, (long + .45 - ratio * d) / .45));
          };
          for (const limb of feet.limbs) {
            const start = project(limb.a, a), end = project(limb.b, t), amount = Math.max(start, end);
            if (!amount) continue;
            const u = t.x - a.x, v = t.z - a.z, span = Math.sqrt(u * u + v * v);
            if (span > .015) put(a.x, floor, a.z, u, v, span, dark * fades * detail * amount * limb.weight, limb.wide);
          }
        });
      }
      else for (const [fx, fy, fz, up] of stood) put(fx, fy, fz, 0, 1, -0.4, (shade.inCity ? .42 : .75) * Math.max(0, 1 - up / 0.9) * fades, 0.8);
    }
    shade.end();
  }
}
