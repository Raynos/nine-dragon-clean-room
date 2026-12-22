// Stand-in bodies for scenes in grey: jointed figures of plain clay that do just what the scene's numbers say. A hand that is
// put on a collar is on it, whoever leans. What tells them apart is what will tell the real ones apart: a hat, a red scarf, a
// plum robe with one arm tied behind it, a helmet that does not fit.
//
// One draw each: every part is one bone of one skinned mesh. Measured: see the page's own line (pages/film).
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { P3 } from '../scene/data';
import type { ActorPose } from '../scene/score';
import { bodyPoint, type Held, SHOULDER, stands } from '../scene/stance';
import { strikeAt } from './strikes';

export type Kind = 'tao' | 'zhen' | 'ho' | 'guard';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), DOWN = V(0, -1, 0);
const LOOK: Record<Kind, { cloth: number; legs: number; tall: number }> = {
  tao: { cloth: 0x6f6b64, legs: 0x4a4844, tall: 1.75 }, zhen: { cloth: 0x7a3f63, legs: 0x3f3a44, tall: 1.72 }, ho: { cloth: 0x8b9096, legs: 0x5c6066, tall: 1.68 }, guard: { cloth: 0x59616b, legs: 0x3d434b, tall: 1.8 },
};
const SKIN = 0xb9a08a, STEEL = 0xc9ced4, STRAW = 0xb89a62, RED = 0xb3202a, GOLD = 0xc89a4a, YELLOW = 0xc7a13c;
const ARM = [0.3, 0.27] as const, LEG = [0.45, 0.43] as const, ANKLE = 0.08;

/** a strip that hangs and blows: a scarf, a sash, a tassel */
class Strip {
  readonly at: THREE.Vector3[]; private readonly was: THREE.Vector3[];
  constructor(n: number, readonly step: number, private readonly air: number, private readonly weight: number) { this.at = Array.from({ length: n + 1 }, () => V()); this.was = this.at.map((p) => p.clone()); }
  reset(root: THREE.Vector3): void { this.at.forEach((p, i) => { p.copy(root).addScaledVector(UP, -i * this.step); this.was[i].copy(p); }); }
  update(root: THREE.Vector3, wind: THREE.Vector3, dt: number): void {
    if (this.at[0].distanceToSquared(root) > 4) this.reset(root);
    this.at[0].copy(root);
    if (dt <= 0) return;
    const n = Math.max(1, Math.round(dt / (1 / 120))), h = dt / n, v = V();
    for (let s = 0; s < n; s++) {
      for (let i = 1; i < this.at.length; i++) {
        const p = this.at[i], w = this.was[i];
        v.copy(p).sub(w).divideScalar(h).lerp(wind, 1 - Math.exp(-this.air * h));
        w.copy(p);
        p.addScaledVector(v, h); p.y -= this.weight * h * h;
      }
      for (let k = 0; k < 4; k++) for (let i = 1; i < this.at.length; i++) {
        const a = this.at[i - 1], b = this.at[i], d = v.copy(b).sub(a), l = d.length() || 1e-6, off = (l - this.step) / l;
        if (i === 1) b.addScaledVector(d, -off); else { a.addScaledVector(d, off / 2); b.addScaledVector(d, -off / 2); }
      }
    }
  }
}

interface Part { geo: THREE.BufferGeometry; bone: number; hue: number; /** a second bone, and how much of it each vertex has */ other?: number; share?: (v: THREE.Vector3) => number }
const at = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))); return g; };
/** a limb from its joint down */
const limb = (len: number, top: number, end: number) => { const g = new THREE.CapsuleGeometry(1, 1, 5, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), cap = Math.abs(y) - 0.5, down = y > 0 ? 0 : 1, r = down ? end : top; p.setXYZ(i, p.getX(i) * r, cap > 0 ? (y > 0 ? cap * r : -len - cap * r) : y > 0 ? 0 : -len, p.getZ(i) * r); } g.computeVertexNormals(); return g; };
const slab = (w: number, h: number, d: number, r: number) => { const g = new THREE.BoxGeometry(w, h, d, 4, 5, 4), p = g.attributes.position, v = V(), c = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z))); v.sub(c); if (v.lengthSq() > 0) v.setLength(r).add(c); else v.copy(c); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };

const NAMES = ['pelvis', 'chest', 'head', 'cap', 'armR', 'foreR', 'handR', 'armL', 'foreL', 'handL', 'thighR', 'shinR', 'footR', 'thighL', 'shinL', 'footL', 'waist', 'hem', 'sword'] as const;
type Bone = (typeof NAMES)[number];
const B = Object.fromEntries(NAMES.map((n, i) => [n, i])) as Record<Bone, number>;

export class Person {
  readonly mesh: THREE.SkinnedMesh;
  readonly tall: number;
  private readonly bones: THREE.Bone[];
  private readonly strips: { strip: Strip; first: number; n: number; root: () => THREE.Vector3 }[] = [];
  private gait = 0;
  private speed = 0;
  private readonly head = { yaw: 0, pitch: 0 };
  private held: Held = stands();
  private readonly hem = V(); private flare = 0; private fresh = true;
  private readonly feet = V();
  /** his helmet, 0 straight to 1 over one ear */
  askew = 0;
  /** the tassel's own root, for whoever wants to know if it hangs still */
  readonly tassel: Strip | null = null;
  /** the point and the grip of the sword, in the world */
  readonly blade = { grip: V(), tip: V() };

  constructor(readonly kind: Kind) {
    const c = LOOK[kind], parts: Part[] = [], add = (bone: Bone | number, hue: number, geo: THREE.BufferGeometry, more: Partial<Part> = {}) => parts.push({ geo, bone: typeof bone === 'number' ? bone : B[bone], hue, ...more });
    this.tall = c.tall;
    add('pelvis', c.cloth, at(slab(0.31, 0.24, 0.21, 0.085), 0, 0.01, 0));
    add('chest', c.cloth, at(slab(0.37, 0.44, 0.23, 0.1), 0, 0.27, 0));
    add('chest', SKIN, at(new THREE.CylinderGeometry(0.052, 0.06, 0.14, 12), 0, 0.53, 0));
    add('head', SKIN, at(new THREE.SphereGeometry(0.105, 20, 16).scale(0.86, 1.12, 1), 0, 0.09, 0.012));
    add('head', SKIN, at(new THREE.ConeGeometry(0.02, 0.05, 8), 0, 0.08, 0.125, Math.PI / 2));
    const wide = kind === 'zhen';
    for (const [s, x] of [['R', -1], ['L', 1]] as const) {
      add(`arm${s}`, c.cloth, limb(ARM[0], 0.06, 0.047));
      add(`fore${s}`, c.cloth, wide ? at(new THREE.CylinderGeometry(0.05, 0.085, ARM[1] * 0.96, 14, 1, false), 0, -ARM[1] * 0.48, 0) : limb(ARM[1], 0.045, 0.035));
      add(`hand${s}`, SKIN, at(slab(0.05, 0.13, 0.075, 0.024), 0, -0.065, 0));
      add(`hand${s}`, SKIN, at(slab(0.022, 0.065, 0.026, 0.01), 0, -0.05, 0.05 * 1, 0.5));
      add(`thigh${s}`, c.legs, limb(LEG[0], 0.082, 0.06)); add(`shin${s}`, c.legs, limb(LEG[1], 0.056, 0.042));
      add(`foot${s}`, 0x2b2927, at(slab(0.095, 0.085, 0.26, 0.036), 0, -0.035, 0.06));
      void x;
    }
    let next: number = NAMES.length;
    const chain = (n: number, step: number, wideAt: (i: number) => number, thick: number, hue: number, air: number, weight: number, root: () => THREE.Vector3) => {
      const strip = new Strip(n, step, air, weight), first = next;
      for (let i = 0; i < n; i++) add(first + i, hue, at(new THREE.BoxGeometry(wideAt(i), step * 1.12, thick), 0, -step / 2, 0));
      next += n;
      this.strips.push({ strip, first, n, root });
      return strip;
    };
    const jian = (tail: boolean) => { add('sword', STEEL, at(new THREE.BoxGeometry(0.034, 0.74, 0.007), 0, 0.46, 0)); add('sword', GOLD, at(new THREE.BoxGeometry(0.11, 0.03, 0.034), 0, 0.085, 0)); add('sword', 0x2b2320, at(new THREE.CylinderGeometry(0.015, 0.015, 0.17, 8), 0, -0.01, 0)); if (tail) add('sword', GOLD, at(new THREE.SphereGeometry(0.02, 8, 6), 0, -0.1, 0)); };
    if (kind === 'tao') {
      add('cap', STRAW, at(new THREE.ConeGeometry(0.31, 0.15, 28, 1, true), 0, 0.075, 0)); add('cap', STRAW, at(new THREE.ConeGeometry(0.309, 0.148, 28, 1, true).scale(1, 1, 1), 0, 0.071, 0));
      add('chest', RED, at(new THREE.TorusGeometry(0.075, 0.036, 8, 18), 0, 0.5, 0, Math.PI / 2 - 0.15));
      chain(8, 0.13, (i) => 0.13 - i * 0.005, 0.014, RED, 2.6, 7, () => this.place({ up: 1.5, fwd: -0.09, left: 0.05 }));
      jian(false);
    }
    if (kind === 'zhen') {
      add('head', 0x1c191d, at(new THREE.SphereGeometry(0.112, 18, 12, 0, Math.PI * 2, 0, 1.75).scale(0.9, 1.1, 1.04), 0, 0.105, -0.012)); add('head', 0x1c191d, at(new THREE.SphereGeometry(0.052, 12, 10), 0, 0.2, -0.06));
      // the robe: from the waist to the ankle, and it follows late
      const skirt = new THREE.CylinderGeometry(0.17, 0.31, 1, 36, 8, true), p = skirt.attributes.position;
      for (let i = 0; i < p.count; i++) { const down = 0.5 - p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), fold = 1 + down * 0.09 * Math.cos(a * 9); p.setXYZ(i, p.getX(i) * fold, -down, p.getZ(i) * fold * 0.86); }
      skirt.computeVertexNormals();
      add('waist', c.cloth, skirt, { other: B.hem, share: (v) => -v.y });
      add('pelvis', 0x3a2233, at(new THREE.CylinderGeometry(0.168, 0.172, 0.11, 20), 0, 0.09, 0));
      this.tassel = chain(5, 0.1, (i) => 0.022 + i * 0.006, 0.022, RED, 1.3, 9.8, () => this.place({ up: 1.05, fwd: 0.14, left: 0.24 }));
      jian(true);
    }
    if (kind === 'ho' || kind === 'guard') {
      const shell = kind === 'ho' ? YELLOW : 0x2e343b;
      add('cap', shell, at(new THREE.SphereGeometry(0.142, 22, 12, 0, Math.PI * 2, 0, 1.6).scale(0.94, 1, 1.1), 0, -0.01, 0)); add('cap', shell, at(new THREE.CylinderGeometry(0.15, 0.172, 0.02, 24).scale(0.95, 1, 1.12), 0, -0.012, 0));
      add('pelvis', 0x2a2622, at(new THREE.CylinderGeometry(0.168, 0.168, 0.06, 20).scale(1, 1, 0.76), 0, 0.09, 0));
      // the ring his line should hang on
      add('pelvis', STEEL, at(new THREE.TorusGeometry(0.045, 0.009, 8, 20), -0.165, 0.045, -0.02, 0, Math.PI / 2 - 0.3));
      if (kind === 'guard') add('sword', 0x20242a, at(new THREE.CylinderGeometry(0.026, 0.03, 1.15, 10), 0, 0.42, 0));
    }
    const geos = parts.map(({ geo, bone, hue, other, share }) => {
      const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, col = new THREE.Color(hue), cols = new Float32Array(n * 3), idx = new Uint16Array(n * 4), w = new Float32Array(n * 4), v = V();
      for (let i = 0; i < n; i++) { cols.set([col.r, col.g, col.b], i * 3); const k = share ? share(v.fromBufferAttribute(g.attributes.position, i)) : 0; idx.set([bone, other ?? 0, 0, 0], i * 4); w.set([1 - k, k, 0, 0], i * 4); }
      g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
      return g;
    });
    this.bones = Array.from({ length: next }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
    this.mesh = new THREE.SkinnedMesh(mergeGeometries(geos), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }));
    this.mesh.bindMode = THREE.DetachedBindMode;
    this.mesh.bind(new THREE.Skeleton(this.bones, this.bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
  }

  private yaw = 0;
  private place(p: { up: number; fwd?: number; left?: number }): THREE.Vector3 { const q = bodyPoint(this.feet, this.yaw, this.tall, this.held, p); return V(q.x, q.y, q.z); }
  private readonly basis = new THREE.Matrix4();
  /** a bone at `o`, its -y along `down`, its +z as near `fwd` as that allows */
  private set(bone: number, o: THREE.Vector3, down: THREE.Vector3, fwd: THREE.Vector3, size = this.tall / 1.75): void {
    const y = down.clone().negate().normalize(), x = V().crossVectors(y, fwd);
    if (x.lengthSq() < 1e-8) x.set(1, 0, 0); x.normalize();
    const z = V().crossVectors(x, y);
    this.bones[bone].matrixWorld.copy(this.basis.makeBasis(x.multiplyScalar(size), y.multiplyScalar(size), z.multiplyScalar(size)).setPosition(o));
  }
  /** two bones from `a` towards `b`, bent the way of `pole`; where the far end gets to */
  private bend(first: number, second: number, a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, fwd: THREE.Vector3): { end: THREE.Vector3; way: THREE.Vector3 } {
    const k = this.tall / 1.75, p = l1 * k, q = l2 * k, d = b.clone().sub(a), l = Math.min(d.length(), (p + q) * 0.999), way = d.lengthSq() > 1e-9 ? d.normalize() : DOWN.clone();
    const x = (p * p - q * q + l * l) / (2 * Math.max(l, 1e-4)), h = Math.sqrt(Math.max(0, p * p - x * x));
    const side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize(), mid = a.clone().addScaledVector(way, x).addScaledVector(side, h), end = a.clone().addScaledVector(way, l);
    const low = end.clone().sub(mid);
    this.set(first, a, mid.clone().sub(a), fwd); this.set(second, mid, low, fwd);
    return { end, way: low.normalize() };
  }

  /** `air`: how the wind blows here (m/s). `dt` 0 draws the same moment again */
  show(a: ActorPose, dt: number, air: P3, shot = false): void {
    const k = this.tall / 1.75, damp = (r: number) => (this.fresh ? 1 : 1 - Math.exp(-r * dt));
    const jumped = this.fresh || shot || this.feet.distanceToSquared(V(a.pos.x, a.pos.y, a.pos.z)) > 1.5;
    this.feet.set(a.pos.x, a.pos.y, a.pos.z);
    // what the scene no longer says is let go of, not dropped
    this.held = a.held ?? ((h: Held, r: number): Held => ({ ...h, lean: { x: h.lean.x * r, z: h.lean.z * r }, crouch: h.crouch * r, bend: h.bend * r, twist: h.twist * r, right: h.right && { ...h.right, k: h.right.k * r }, left: h.left && { ...h.left, k: h.left.k * r }, footR: null, footL: null, fistR: h.fistR * r, fistL: h.fistL * r }))(this.held, 1 - damp(7));
    this.yaw = a.facing;
    const cut = a.strike ? strikeAt(a.strike.clip, a.strike.u) : null;
    if (cut) this.held = { ...this.held, bend: this.held.bend + cut.bend, twist: this.held.twist + cut.twist, crouch: this.held.crouch + cut.crouch };
    const h = this.held, fwd = V(Math.sin(a.facing), 0, Math.cos(a.facing)), left = V(Math.cos(a.facing), 0, -Math.sin(a.facing));
    const level = Math.hypot(a.vel.x, a.vel.z), flying = !!a.air;
    this.speed += ((flying ? 0 : level) - this.speed) * damp(14);
    const stride = 0.75 + this.speed * 0.22;
    this.gait += (this.speed * dt) / (stride * 2) * Math.PI * 2;
    const go = level > 0.05 ? V(a.vel.x / level, 0, a.vel.z / level) : fwd, swing = Math.min(1, this.speed / 0.8);

    // the trunk
    const hips = this.place({ up: 0.98 }), chestTop = this.place({ up: 1.42 }), low = this.place({ up: 0.5 });
    const spine = hips.clone().sub(chestTop), t = (h.twist * Math.PI) / 180, chestFwd = fwd.clone().applyAxisAngle(UP, t * 0.9);
    const legsWay = V(0, -1, 0); { const p = this.place({ up: 0.98 }), q = this.place({ up: 0.6 }); legsWay.copy(q).sub(p).normalize(); }
    this.set(B.pelvis, hips, spine.clone().lerp(legsWay.clone().multiplyScalar(spine.length()), 0.4), fwd);
    this.set(B.chest, hips.clone().addScaledVector(UP, 0), spine, chestFwd);
    void low;
    // the head: where it looks, as far as a neck goes
    const neck = this.place({ up: 1.545 }), eyes = this.place({ up: 1.65 });
    let wantYaw = 0, wantPitch = 0;
    const to = a.gaze ?? a.lookAt;
    if (to) { const d = V(to.x, to.y, to.z).sub(eyes); wantYaw = Math.max(-1.25, Math.min(1.25, Math.atan2(d.dot(left), d.dot(fwd)) - t)); wantPitch = Math.max(-0.62, Math.min(0.75, Math.atan2(d.y, Math.hypot(d.x, d.z)))); }
    const turn = jumped ? 1 : damp(9);
    this.head.yaw += (wantYaw - this.head.yaw) * turn; this.head.pitch += (wantPitch - this.head.pitch) * turn;
    const face = chestFwd.clone().applyAxisAngle(UP, this.head.yaw), nod = V(face.x * Math.cos(this.head.pitch), Math.sin(this.head.pitch), face.z * Math.cos(this.head.pitch));
    // (it goes half the way with a body that tips)
    const tip = spine.clone().normalize().lerp(DOWN, 0.55).normalize(), across = V().crossVectors(UP, face).normalize(), headDown = tip.clone().applyAxisAngle(across, -this.head.pitch);
    this.set(B.head, neck, headDown, nod);
    const crown = neck.clone().addScaledVector(headDown, -(this.kind === 'tao' ? 0.2 : 0.135) * k), off = this.askew * 0.42;
    this.set(B.cap, crown.addScaledVector(across, off * 0.05), headDown.clone().applyAxisAngle(face, off).applyAxisAngle(across, off * -0.35), nod);

    // the arms
    for (const s of ['R', 'L'] as const) {
      const x = s === 'R' ? -1 : 1, hand = s === 'R' ? h.right : h.left, from = this.place({ up: SHOULDER.up, left: SHOULDER.left * x });
      const beat = Math.sin(this.gait + (s === 'R' ? Math.PI : 0)) * swing * Math.min(0.32, 0.1 + this.speed * 0.045);
      let goal = this.place({ up: 0.86 + Math.abs(beat) * 0.3 + Math.min(0.2, this.speed * 0.03), left: x * 0.25, fwd: 0.06 + beat + Math.min(0.12, this.speed * 0.02) });
      if (flying && !hand) goal = this.place({ up: 1.35, left: x * 0.6, fwd: 0.05 });
      if (hand) goal.lerp(V(hand.at.x, hand.at.y, hand.at.z), hand.k);
      if (cut && s === 'R') goal = this.place({ left: cut.hand[0], up: cut.hand[1], fwd: cut.hand[2] });
      const pole = left.clone().multiplyScalar(x * 0.55).addScaledVector(UP, -0.8).addScaledVector(fwd, -0.55);
      // the palm is what is put there, so the wrist stops a hand short of it
      const reach = goal.clone().sub(from), palm = 0.075 * k;
      const wrist = goal.clone().addScaledVector(reach.normalize(), -palm);
      const { end, way } = this.bend(B[`arm${s}`], B[`fore${s}`], from, wrist, ARM[0], ARM[1], pole, fwd);
      const fist = s === 'R' ? h.fistR : h.fistL, along = goal.clone().sub(end);
      if (along.lengthSq() < 1e-6) along.copy(way);
      this.set(B[`hand${s}`], end, along.normalize().lerp(way, 0.4), UP.clone().addScaledVector(fwd, 0.4), k * (1 - 0.22 * fist));
    }

    // the legs
    const rise = flying ? 0 : 1;
    for (const s of ['R', 'L'] as const) {
      const x = s === 'R' ? -1 : 1, put = s === 'R' ? h.footR : h.footL, ph = this.gait + (s === 'R' ? 0 : Math.PI), wideBy = 0.1 + Math.min(0.16, h.crouch * 0.4);
      const hip = this.place({ up: 0.93, left: x * 0.09 }), foot = this.feet.clone().addScaledVector(left, x * wideBy * (1 - swing * 0.5)).addScaledVector(fwd, (s === 'L' ? 0.08 : -0.08) * (1 - swing) * (1 + h.crouch * 2));
      foot.addScaledVector(go, Math.cos(ph) * swing * stride * 0.5 * rise); foot.y += Math.max(0, -Math.sin(ph)) * swing * (0.06 + this.speed * 0.028) * rise;
      if (flying) foot.copy(this.place({ up: s === 'L' ? 0.34 : 0.12, left: x * 0.11, fwd: s === 'L' ? 0.2 : -0.16 }));
      if (put) foot.lerp(V(put.at.x, put.at.y, put.at.z), put.k);
      const ankle = foot.clone().addScaledVector(UP, ANKLE * k), { end } = this.bend(B[`thigh${s}`], B[`shin${s}`], hip, ankle, LEG[0], LEG[1], fwd.clone().addScaledVector(left, x * 0.25), fwd);
      const lift = flying ? 0.5 : Math.max(0, -Math.sin(ph)) * swing * 0.5 + Math.hypot(h.lean.x, h.lean.z) * 0.007, toe = fwd.clone().addScaledVector(left, x * 0.18).normalize();
      this.set(B[`foot${s}`], end, DOWN.clone().applyAxisAngle(V().crossVectors(UP, toe).normalize(), lift), toe);
    }

    // the robe: its hem follows late, and stands out as she falls
    const under = this.feet.clone().addScaledVector(UP, 0.13 * k), fall = Math.max(0, -a.vel.y);
    const hemGoal = under.clone().lerp(hips, Math.min(0.5, fall * 0.05)).addScaledVector(V(air.x, 0, air.z), 0.012);
    if (jumped) { this.hem.copy(hemGoal); this.flare = 0; for (const s of this.strips) s.strip.reset(s.root()); }
    this.hem.lerp(hemGoal, damp(flying ? 40 : 11)); this.flare += (Math.min(0.9, fall * 0.1) + h.crouch * 0.5 + Math.abs(cut?.twist ?? 0) * 0.004 - this.flare) * damp(8);
    const waist = hips.clone().addScaledVector(spine.clone().normalize(), -0.06 * k), hang = waist.distanceTo(this.hem);
    // (its cloth is one metre long in its own space; each end stretches it to where it is)
    this.set(B.waist, waist, spine, fwd);
    { const y = waist.clone().sub(this.hem).normalize(), r = k * (1 + this.flare), side = V().crossVectors(y, fwd).normalize(), z = V().crossVectors(side, y); this.bones[B.hem].matrixWorld.copy(this.basis.makeBasis(side.multiplyScalar(r), y, z.multiplyScalar(r)).setPosition(this.hem.clone().add(y))); void hang; }

    // the sword: in his hand, or on her hip
    const grip = V().setFromMatrixPosition(this.bones[B.handR].matrixWorld).add(V(0, -0.075 * k, 0).applyMatrix4(new THREE.Matrix4().extractRotation(this.bones[B.handR].matrixWorld)));
    if (this.kind === 'zhen' && !cut && !this.drawn) this.set(B.sword, this.place({ up: 1.04, fwd: 0.06, left: 0.235 }), fwd.clone().multiplyScalar(0.5).addScaledVector(UP, 0.86), left);
    else {
      const p = cut ? cut.blade : this.point ? null : [-0.12, -0.55, 0.8] as const, way = p ? left.clone().multiplyScalar(p[0]).addScaledVector(UP, p[1]).addScaledVector(fwd, p[2]).normalize() : V(this.point!.x, this.point!.y, this.point!.z).sub(grip).normalize();
      this.set(B.sword, grip, way.clone().negate(), left);
      this.blade.grip.copy(grip); this.blade.tip.copy(grip).addScaledVector(way, 0.83 * k);
    }
    const wind = V(air.x, air.y, air.z);
    for (const { strip, first, n, root } of this.strips) {
      // (what hangs on them has hung there a while when a shot begins)
      if (jumped) for (let i = 0; i < 90; i++) strip.update(root(), wind, 1 / 60);
      strip.update(root(), wind, dt);
      for (let i = 0; i < n; i++) this.set(first + i, strip.at[i], strip.at[i + 1].clone().sub(strip.at[i]), chestFwd);
    }
    this.fresh = false;
    // (the renderer would do this itself, and hand the last frame's to the card: at a cut nobody is there yet)
    this.mesh.skeleton.update();
  }
  /** her sword is in her hand; and what a blade points at when no clip has it */
  drawn = false;
  point: P3 | null = null;
}
