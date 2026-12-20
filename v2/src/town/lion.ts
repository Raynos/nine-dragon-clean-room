// The lion: a big head of papier-mache and fur, a cloth back, and two dancers of whom you see the legs. One mesh on a small
// skeleton, so one draw. It prances round its ring, shakes its head, bows, rears up, and makes way for whoever comes in.
import * as THREE from 'three/webgpu';
import { givesWay } from './clearing';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec } from '../core/hook';
import { angDiff, clamp } from '../core/rng';
import { tint } from './props';

const RED = 0xd42a1e, GOLD = 0xf2b531, WHITE = 0xfbf4e4, GREEN = 0x2f9a5a, BLACK = 0x15130f;
/** bones: the parent of each, and where it is at rest */
const BONES = { root: [-1, 0, 0, 0], rear: [0, 0, 1.0, -0.75], mid: [1, 0, 1.06, -0.2], front: [2, 0, 1.05, 0.35], head: [3, 0, 1.28, 0.62], jaw: [4, 0, 1.16, 0.78], tail: [1, 0, 1.08, -1.12] } as const;
type Bone = keyof typeof BONES;
const NAMES = Object.keys(BONES) as Bone[], LEGS = ['FL', 'FR', 'BL', 'BR'] as const;

/** s of each part of the dance, one after the other */
const PRANCE = 7, SHAKE = 2.2, BOW = 2.6, REAR = 2.4, ALL = PRANCE + SHAKE + BOW + REAR;
/** m from the middle it keeps to, and from the hero it stays */
const ROUND = 1.7, ROOM = 2.1;

export class Lion {
  readonly mesh: THREE.SkinnedMesh;
  readonly triangles: number;
  private readonly b: Record<string, THREE.Bone> = {};
  private readonly pos = new THREE.Vector3();
  private face = 0;
  private t = 0;
  private walked = 0;
  private turn = 0;

  constructor(private readonly at: Vec, private readonly wide: number) {
    const bones: THREE.Bone[] = [], rest = new Map<string, THREE.Vector3>(), add = (name: string, parent: string | null, x: number, y: number, z: number): void => {
      const b = new THREE.Bone(), p = new THREE.Vector3(x, y, z);
      rest.set(name, p); b.position.copy(p); if (parent) { b.position.sub(rest.get(parent)!); this.b[parent].add(b); }
      this.b[name] = b; bones.push(b);
    };
    for (const n of NAMES) { const [p, x, y, z] = BONES[n]; add(n, p < 0 ? null : NAMES[p], x, y, z); }
    for (const l of LEGS) { const x = l[1] === 'L' ? 0.13 : -0.13, z = l[0] === 'F' ? 0.36 : -0.72; add(`${l}u`, 'root', x, 0.88, z); add(`${l}d`, `${l}u`, x, 0.47, z + 0.02); }
    const g = shape(bones.map((b) => Object.keys(this.b).find((k) => this.b[k] === b)!));
    this.triangles = g.attributes.position.count / 3;
    this.mesh = new THREE.SkinnedMesh(g, givesWay(new THREE.MeshStandardNodeMaterial({ roughness: 0.75, vertexColors: true, side: THREE.DoubleSide })));
    this.mesh.add(this.b.root); this.mesh.bind(new THREE.Skeleton(bones));
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.name = 'lion';
    this.pos.set(at.x, at.y, at.z + ROUND);
  }
  /** it stands and looks, and that is all */
  still = false;
  get where(): Vec { return this.pos; }

  draw(dt: number, hero: Vec, loud: number): void {
    const { b, at, pos } = this;
    this.t += dt;
    let t = this.t % ALL, pace = 0, shake = 0, bow = 0, rear = 0;
    const up = (x: number, over: number): number => Math.sin(Math.PI * clamp(x / over, 0, 1)) ** 0.7;
    if (this.still) t = 0; else if (t < PRANCE) pace = Math.min(1, t * 2, (PRANCE - t) * 2); else if ((t -= PRANCE) < SHAKE) shake = up(t, SHAKE); else if ((t -= SHAKE) < BOW) bow = up(t, BOW); else rear = up(t - BOW, REAR);
    // round its ring, and out of the hero's way
    this.turn += (pace * 1.15 * dt) / ROUND;
    const gx = at.x + Math.sin(this.turn) * ROUND, gz = at.z + Math.cos(this.turn) * ROUND, was = pos.clone();
    let wx = gx, wz = gz;
    const hx = gx - hero.x, hz = gz - hero.z, d = Math.hypot(hx, hz), near = Math.abs(hero.y - at.y) < 2.5 && d < 9;
    if (near && d < ROOM) { wx += (hx / (d || 1)) * (ROOM - d); wz += (hz / (d || 1)) * (ROOM - d); }
    const ox = wx - at.x, oz = wz - at.z, o = Math.hypot(ox, oz), most = this.wide - 1.5;
    if (o > most) { wx = at.x + (ox * most) / o; wz = at.z + (oz * most) / o; }
    const k = 1 - Math.exp(-5 * dt);
    pos.x += (wx - pos.x) * k; pos.z += (wz - pos.z) * k; pos.y = at.y;
    const moved = Math.hypot(pos.x - was.x, pos.z - was.z), want = near && pace < 0.3 ? Math.atan2(hero.x - pos.x, hero.z - pos.z) : this.turn + Math.PI / 2;
    this.face += angDiff(this.face, want) * (1 - Math.exp(-3.5 * dt));
    this.walked += moved;
    const step = this.walked * 5.2, beat = this.t * Math.PI * 2, bob = Math.abs(Math.sin(step)) * 0.07 * Math.min(1, moved / (dt || 1));
    this.mesh.position.copy(pos); this.mesh.rotation.y = this.face;

    // the back follows the head a moment later
    const sway = Math.sin(this.t * 2.6), lift = rear * 0.42, down = bow * 0.42;
    b.rear.position.y = 1.0 + bob * 0.8 - down * 0.2 - rear * 0.12; b.rear.rotation.set(-lift * 0.5 + down * 0.35, 0, 0.06 * sway);
    b.mid.rotation.set(-lift * 0.5 + down * 0.25, 0.1 * sway, 0); b.front.rotation.set(-lift * 0.35 + down * 0.25, 0.12 * sway, 0);
    const look = near ? clamp(angDiff(this.face, Math.atan2(hero.x - pos.x, hero.z - pos.z)), -0.7, 0.7) : 0.35 * Math.sin(this.t * 1.3);
    b.head.rotation.set(0.12 * Math.sin(beat) * (0.4 + pace) + down * 0.9 - rear * 0.25, look + shake * 0.55 * Math.sin(this.t * 15), shake * 0.3 * Math.sin(this.t * 15 + 1) + 0.14 * Math.sin(this.t * 2.6 + 0.6) * pace);
    b.jaw.rotation.x = 0.14 + 0.28 * Math.max(0, Math.sin(beat * 2)) * (0.3 + 0.7 * Math.max(loud, shake, rear)) + rear * 0.35;
    b.tail.rotation.set(-0.5 + 0.3 * Math.sin(this.t * 7), 0.5 * Math.sin(this.t * 9), 0);
    for (const l of LEGS) {
      const f = l[0] === 'F', s = Math.sin(step + (l[1] === 'L' ? 0 : Math.PI) + (f ? 0 : 0.8)), go = Math.min(1, (moved / (dt || 1)) * 1.4), r = f ? rear : 0, c = bow * (f ? 0.9 : 0.35);
      b[`${l}u`].position.y = 0.88 - 0.1 * c + r * 0.42 + bob * 0.5;
      b[`${l}u`].rotation.x = -0.42 * s * go - r * (l[1] === 'L' ? 1.1 : 0.8) - c * 0.75;
      b[`${l}d`].rotation.x = 0.55 * Math.max(0, Math.cos(step + (l[1] === 'L' ? 0 : Math.PI) + (f ? 0 : 0.8))) * go + r * 1.15 + c * 1.2;
    }
  }
}

function shape(names: string[]): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  /** hung on one bone, or on those its points are nearest to along the back */
  const on = (g: THREE.BufferGeometry, c: number, bone: string | 'back'): void => {
    const t = tint(g, c), p = t.attributes.position, si = new Uint16Array(p.count * 4), sw = new Float32Array(p.count * 4), back = ['rear', 'mid', 'front', 'head'], z = [-0.8, -0.2, 0.32, 0.72];
    for (let i = 0; i < p.count; i++) {
      if (bone !== 'back') { si[i * 4] = names.indexOf(bone); sw[i * 4] = 1; continue; }
      const at = p.getZ(i), k = at < z[1] ? 0 : at < z[2] ? 1 : 2, w = clamp((at - z[k]) / (z[k + 1] - z[k]), 0, 1);
      si[i * 4] = names.indexOf(back[k]); si[i * 4 + 1] = names.indexOf(back[k + 1]); sw[i * 4] = 1 - w; sw[i * 4 + 1] = w;
    }
    t.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); t.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    parts.push(t);
  };
  const ball = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, n = 10): THREE.BufferGeometry => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)).scale(sx, sy, sz).translate(x, y, z);
  // ---- the cloth: an arch over two backs, in bands of red and gold, a white fringe all along its edge
  const L = 10, hem = (z: number): number => 0.52 + 0.03 * Math.sin(z * 14), arch = (z: number, a: number, grow = 0): [number, number, number] => {
    const hump = 0.05 * Math.sin((z + 1.1) * 3.6), w = 0.37 + grow + 0.05 * Math.cos(z * 2), top = 1.26 + hump + grow, s = Math.sin(a), c = Math.cos(a);
    return Math.abs(a) < 1.2 ? [s * w, top - (1 - c) * 0.34, z] : [Math.sign(a) * w * (0.93 + (Math.abs(a) - 1.2) * 0.1), top - 0.22 - ((Math.abs(a) - 1.2) / 0.8) * (top - 0.22 - hem(z)), z];
  };
  const strip = (z0: number, z1: number, a0: number, a1: number, n: number, grow = 0): THREE.BufferGeometry => {
    const v: number[] = [];
    for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, p = [arch(z0, a, grow), arch(z0, b, grow), arch(z1, b, grow), arch(z1, a, grow)]; for (const k of [0, 1, 2, 0, 2, 3]) v.push(...p[k]); }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  };
  for (let i = 0; i < L; i++) {
    const z0 = -1.12 + (1.75 * i) / L, z1 = -1.12 + (1.75 * (i + 1)) / L;
    on(strip(z0, z1, -1.75, 1.75, 12), RED, 'back');
    on(strip(z0, z1, -0.16, 0.16, 2, 0.014), i % 2 ? GOLD : GREEN, 'back');
    for (const s of [-1, 1]) {
      on(strip(z0 + 0.02, z1 - 0.02, s * 0.62, s * 0.98, 2, 0.012), i % 2 ? WHITE : GOLD, 'back');
      on(strip(z0 + 0.03, z1 - 0.03, s * 1.25, s * 1.55, 1, 0.012), i % 2 ? GOLD : GREEN, 'back');
      on(strip(z0, z1, s * 1.72, s * 2.02, 1, 0.02 + 0.012 * (i % 2)), WHITE, 'back');
    }
  }
  // ---- the head
  const H = 'head';
  on(ball(0.4, 1.08, 0.86, 0.92, 0, 1.5, 0.82, 14), RED, H);
  on(ball(0.2, 1.5, 0.7, 1, 0, 1.36, 1.17), RED, H); // the upper jaw
  on(new THREE.TorusGeometry(0.3, 0.06, 6, 14, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI).scale(1.06, 1, 0.85).translate(0, 1.27, 1.06), WHITE, H);
  on(ball(0.085, 1.5, 0.95, 1, 0, 1.46, 1.36, 8), GOLD, H); // the nose
  on(new THREE.ConeGeometry(0.06, 0.2, 7).rotateX(0.35).translate(0, 1.93, 0.86), GOLD, H);
  on(ball(0.1, 1, 1, 0.35, 0, 1.72, 1.12, 9), 0xd8e6ee, H); // the mirror on its brow
  for (const s of [-1, 1]) {
    on(ball(0.135, 1, 1, 0.75, s * 0.2, 1.6, 1.09), WHITE, H);
    on(ball(0.07, 1, 1, 0.6, s * 0.2, 1.585, 1.175, 8), BLACK, H);
    on(ball(0.022, 1, 1, 1, s * 0.2 + 0.025, 1.615, 1.212, 5), WHITE, H);
    on(new THREE.SphereGeometry(0.155, 10, 4, 0, Math.PI * 2, 0, 1.15).scale(1, 1, 0.8).rotateX(0.35).translate(s * 0.2, 1.6, 1.08), GREEN, H);
    for (let k = 0; k < 5; k++) on(ball(0.05, 1, 0.9, 0.9, s * (0.08 + k * 0.062), 1.775 + 0.035 * Math.sin(k * 0.8), 1.075 - k * 0.025, 6), WHITE, H); // brows of fur
    on(new THREE.ConeGeometry(0.12, 0.26, 6).scale(1, 1, 0.45).rotateZ(s * -1.05).translate(s * 0.48, 1.68, 0.78), GOLD, H);
    on(ball(0.07, 1, 1, 1, s * 0.6, 1.72, 0.78, 7), WHITE, H);
    on(ball(0.1, 1, 1, 0.6, s * 0.33, 1.4, 1.1, 8), GOLD, H);
    on(ball(0.06, 1, 1, 1, s * 0.17, 1.95, 0.8, 6), s > 0 ? GREEN : GOLD, H);
  }
  for (let k = 0; k < 13; k++) { const a = (k / 12 - 0.5) * 4.2; on(ball(0.095, 1, 1, 0.8, Math.sin(a) * 0.43, 1.5 + Math.cos(a) * 0.36, 0.64, 6), k % 2 ? WHITE : GOLD, H); } // the mane
  for (let k = 0; k < 7; k++) on(new THREE.BoxGeometry(0.055, 0.06, 0.03).translate((k - 3) * 0.068, 1.255, 1.3 - Math.abs(k - 3) * 0.022), WHITE, H); // teeth
  on(ball(0.22, 1.2, 0.28, 1.25, 0, 1.13, 1.0), RED, 'jaw');
  on(ball(0.14, 1, 0.2, 1.5, 0, 1.19, 1.1, 8), 0xe8788a, 'jaw');
  for (let k = 0; k < 9; k++) { const a = (k / 8 - 0.5) * 2.6; on(new THREE.ConeGeometry(0.05, 0.22, 5).rotateX(Math.PI).translate(Math.sin(a) * 0.25, 1.0, 1.0 + Math.cos(a) * 0.23), WHITE, 'jaw'); }
  on(ball(0.1, 0.7, 0.7, 2.2, 0, 1.16, -1.28, 7), GOLD, 'tail'); on(ball(0.1, 1, 1, 1, 0, 1.2, -1.5, 7), WHITE, 'tail');
  // ---- four legs in gold, a ruff of fur at the knee and over the shoe
  for (const l of LEGS) {
    const x = l[1] === 'L' ? 0.13 : -0.13, z = l[0] === 'F' ? 0.36 : -0.72;
    on(new THREE.CylinderGeometry(0.11, 0.085, 0.46, 8).translate(x, 0.68, z + 0.01), GOLD, `${l}u`);
    on(new THREE.CylinderGeometry(0.085, 0.07, 0.4, 8).translate(x, 0.27, z + 0.02), GOLD, `${l}d`);
    for (const [y, r, c] of [[0.5, 0.115, WHITE], [0.44, 0.105, RED]] as const) on(new THREE.TorusGeometry(r - 0.03, 0.04, 5, 9).rotateX(Math.PI / 2).translate(x, y, z + 0.02), c, `${l}d`);
    on(new THREE.TorusGeometry(0.075, 0.04, 5, 9).rotateX(Math.PI / 2).translate(x, 0.13, z + 0.02), WHITE, `${l}d`);
    on(ball(0.09, 0.75, 0.6, 1.45, x, 0.055, z + 0.07, 8), RED, `${l}d`);
  }
  for (const g of parts) g.computeVertexNormals();
  return mergeGeometries(parts)!;
}
