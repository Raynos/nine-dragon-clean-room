// A plain body: hips, a trunk, a head, two arms and two legs with real knees and elbows, dressed from a list of pieces
// (dress.ts). It stands, walks, winds up, strikes and falls from a few numbers. It is there to be told apart and fought
// before the finished bodies exist, and to say what their outlines must be.
import * as THREE from 'three/webgpu';
import { clamp } from '../../core/rng';
import type { Pool, Shape } from './pool';

type V3 = readonly [number, number, number];
/** How it holds itself. Metres and degrees, for somebody 1.75 m tall; left, up, forward from the way it faces. */
export interface Pose {
  /** the hips from where they are when standing straight */
  hip: V3;
  /** the trunk: bent forward, turned to the left, leaning to the left */
  trunk: V3;
  /** the head on top of that: down, to the left */
  nod: readonly [number, number];
  /** the hands from the middle between the shoulders */
  R: V3; L: V3;
  /** which way the thing in the right hand points, and in the left: to the left, up (degrees) */
  tool: readonly [number, number]; off: readonly [number, number];
  /** the feet on the ground: left, forward */
  fR: readonly [number, number]; fL: readonly [number, number];
}
export const STAND: Pose = { hip: [0, -0.03, 0], trunk: [4, 0, 0], nod: [0, 0], R: [-0.26, -0.5, 0.1], L: [0.26, -0.5, 0.1], tool: [0, -40], off: [0, -40], fR: [-0.13, 0], fL: [0.13, 0.04] };

/** by the hands, the weight under them, one knee a little up; what he had in hand is at his belt */
const HANG: Partial<Pose> = { hip: [0, -0.02, 0], trunk: [-2, 0, 0], nod: [-16, 0], R: [-0.22, 0.55, 0.16], L: [0.22, 0.55, 0.16], fR: [-0.1, 0.14], fL: [0.11, -0.02] };

export interface Piece {
  on: 'head' | 'chest' | 'hips' | 'tool' | 'off' | 'thighR' | 'thighL';
  s: Shape; at: V3; size: V3; hue: number; turn?: V3;
  /** only shown while that is so */
  when?: 'spent' | 'whole';
}
/** what a blow looks like: drawn back, landing, and gone through */
export type Swing = readonly [back: Partial<Pose>, hit: Partial<Pose>, through: Partial<Pose>];
export interface Dress {
  tall: number;
  /** across the shoulders, and front to back (m) */
  wide: number; deep: number;
  /** how thick its arms and legs are, against ordinary */
  limb: number;
  skin: number; top: number; legs: number; boots: number;
  /** bare from the elbow down */
  bare?: boolean;
  gear: readonly Piece[];
  /** the left hand holds the right hand's thing this far along it (m) */
  grip?: number;
  stances: Readonly<Record<string, Partial<Pose>>>;
  swings: Readonly<Record<string, Swing>>;
}

const N = 25;
type Row = Float64Array;
function row(p: Pose, out: Row): Row {
  out.set([...p.hip, ...p.trunk, ...p.nod, ...p.R, ...p.L, ...p.tool, ...p.off, ...p.fR, ...p.fL]);
  return out;
}
const mix = (a: Row, b: Row, k: number, out: Row): void => { for (let i = 0; i < N; i++) out[i] = a[i] + (b[i] - a[i]) * k; };
const ease = (t: number): number => t * t * (3 - 2 * t);
const RAD = Math.PI / 180;

const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), ONE = new THREE.Vector3(1, 1, 1);
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), s1 = new THREE.Vector3();

export interface Doing {
  x: number; y: number; z: number; facing: number;
  /** m/s over the ground, along and to the left of the way it faces */
  ahead: number; aside: number;
  grounded: boolean;
  stance: string;
  /** a blow: which, and where in it: 0 to 1 the wind-up, 1 the hit, 1 to 2 the rest */
  blow: { id: string; u: number } | null;
  /** knocked back: 0 to 1, how much of it is left; and lying down, 0 to 1 how far */
  reel: number; lie: number;
  spent: boolean;
  /** by both hands from a line over his head (src/move/line.ts) */
  hang?: boolean;
}

export class Body {
  private readonly now = new Float64Array(N);
  private readonly to = new Float64Array(N);
  private readonly a = new Float64Array(N);
  private readonly b = new Float64Array(N);
  private readonly rows = new Map<Partial<Pose>, Row>();
  private step = 0;
  /** where he is in climbing hand over hand, and how high he was */
  private haul = 0; private high = 0;
  private lie = 0;
  private first = true;
  /** the tip of what is in its right hand, in the world, for trails and lights */
  readonly tip = new THREE.Vector3();
  readonly hand = new THREE.Vector3();
  readonly bones: Record<Piece['on'], THREE.Matrix4> = { head: new THREE.Matrix4(), chest: new THREE.Matrix4(), hips: new THREE.Matrix4(), tool: new THREE.Matrix4(), off: new THREE.Matrix4(), thighR: new THREE.Matrix4(), thighL: new THREE.Matrix4() };
  /** its feet, and the way it faces */
  private readonly root = new THREE.Matrix4();
  constructor(readonly dress: Dress) {}

  /** that pose laid over the stance it belongs to */
  private of(p: Partial<Pose>, base: Partial<Pose>): Row {
    let r = this.rows.get(p);
    if (!r) this.rows.set(p, r = row({ ...STAND, ...base, ...p }, new Float64Array(N)));
    return r;
  }

  draw(d: Doing, dt: number, pool: Pool): void {
    const { dress } = this, k = dress.tall / 1.75, st = dress.stances, base = st[d.stance] ?? st.ready ?? {}, still = d.hang ? this.of(HANG, {}) : this.of(base, {});
    const pace = d.hang ? 0 : Math.hypot(d.ahead, d.aside), run = clamp((pace - 2.6) / 2.5, 0, 1);
    this.to.set(still);
    const swing = d.blow && dress.swings[d.blow.id];
    if (swing && d.blow) {
      const [back, hit, through] = [this.of(swing[0], base), this.of(swing[1], base), this.of(swing[2], base)], u = d.blow.u;
      // slowly back, held, then all of it in the last fifth
      if (u < 0.55) mix(still, back, ease(u / 0.55), this.to);
      else if (u < 0.82) this.to.set(back);
      else if (u < 1) mix(back, hit, ((u - 0.82) / 0.18) ** 1.6, this.to);
      else if (u < 1.25) mix(hit, through, ease((u - 1) / 0.25), this.to);
      else if (u < 1.6) this.to.set(through);
      else mix(through, still, ease(Math.min(1, (u - 1.6) / 0.4)), this.to);
    }
    // straight to it in a blow, else in a moment
    const quick = this.first ? 1 : 1 - Math.exp(-dt * (swing ? 40 : 11));
    this.first = false;
    for (let i = 0; i < N; i++) this.now[i] += (this.to[i] - this.now[i]) * quick;
    const n = this.now;

    // ---- the walk
    this.step += (pace * dt) / (0.62 + run * 0.5) * Math.PI;
    const w = clamp(pace / 1.6, 0, 1) * (swing ? 0.35 : 1), sw = Math.sin(this.step) * w, cw = Math.cos(this.step) * w, dirX = pace > 0.05 ? d.aside / pace : 0, dirZ = pace > 0.05 ? d.ahead / pace : 1;
    const stride = (0.2 + run * 0.26) * w;
    this.lie += (d.lie - this.lie) * (1 - Math.exp(-dt * 9));
    const lie = this.lie;

    if (d.hang && dt > 0 && d.y > this.high) this.haul += (d.y - this.high) * 5;
    this.high = d.y;
    const root = this.root;
    e1.set(-lie * 84 * RAD - d.reel * 0.22, d.facing, 0, 'YXZ');
    root.compose(v1.set(d.x, d.y + lie * 0.16, d.z), q1.setFromEuler(e1), ONE);
    const place = (x: number, y: number, z: number, out: THREE.Vector3) => out.set(x, y, z).applyMatrix4(root);

    const leg = 0.86 * k, hipY = leg + n[1] * k - run * 0.05 * k - Math.abs(cw) * 0.025, air = d.grounded || d.hang || lie > 0.3 ? 0 : 1;
    const hx = n[0] * k, hz = n[2] * k, bend = (n[3] + run * 13 + d.reel * -16) * RAD, turn = (n[4] - sw * 7 * (swing ? 0 : 1)) * RAD, lean = (n[5] + d.reel * 5) * RAD;
    // ---- the trunk, from the hips up
    const trunk = 0.5 * k;
    const up = v1.set(Math.sin(lean), Math.cos(bend) * Math.cos(lean), Math.sin(bend)).normalize();
    const cx = hx + up.x * trunk, cy = hipY + up.y * trunk, cz = hz + up.z * trunk;
    const chest = m1.makeRotationFromEuler(e1.set(bend, turn, -lean, 'YXZ')).setPosition(cx, cy, cz);
    this.bones.chest.multiplyMatrices(root, chest);
    const hipsM = m2.makeRotationFromEuler(e1.set(bend * 0.3, turn * 0.45, 0, 'YXZ')).setPosition(hx, hipY, hz), hips = this.bones.hips.multiplyMatrices(root, hipsM);
    this.solid(pool, 'ball', hips, [0, 0.02, 0], [dress.wide * 0.9, 0.34 * k, dress.deep * 1.05], dress.legs);
    this.solid(pool, 'ball', this.bones.chest, [0, -0.12 * k, 0], [dress.wide * 1.0, 0.5 * k, dress.deep * 1.18], dress.top);
    this.solid(pool, 'rod', this.bones.chest, [0, -0.3 * k, -0.005], [dress.wide * 0.8, dress.deep * 0.98, 0.42 * k], dress.top, [Math.PI / 2, 0, 0]);
    this.solid(pool, 'ball', this.bones.chest, [0, 0.03 * k, 0], [dress.wide * 1.06, 0.2 * k, dress.deep * 0.86], dress.top);
    // ---- the head
    const head = this.bones.head;
    head.copy(this.bones.chest).multiply(m2.makeRotationFromEuler(e1.set(n[6] * RAD - bend * 0.75, n[7] * RAD - turn * 0.8, lean, 'YXZ')).setPosition(0, 0.1 * k, 0.02 * k));
    this.solid(pool, 'rod', head, [0, 0.02 * k, 0], [0.11 * k, 0.11 * k, 0.14 * k], dress.skin, [-Math.PI / 2, 0, 0]);
    this.solid(pool, 'ball', head, [0, 0.17 * k, 0.02 * k], [0.165 * k, 0.225 * k, 0.2 * k], dress.skin);

    // ---- the arms: the hands go where the pose says, swinging a little in a walk when they are free
    const free = swing ? 0 : 1, half = dress.wide * 0.5;
    const R = _R.set(cx + (n[8]) * k, cy + n[9] * k, cz + n[10] * k + (dress.grip ? 0 : sw * 0.16 * free)), aim = _aim.set(Math.sin(n[14] * RAD) * Math.cos(n[15] * RAD), Math.sin(n[15] * RAD), Math.cos(n[14] * RAD) * Math.cos(n[15] * RAD));
    const L = _L.set(cx + n[11] * k, cy + n[12] * k, cz + n[13] * k - sw * 0.16 * free);
    if (d.hang) { R.y -= Math.max(0, Math.sin(this.haul)) * 0.22 * k; L.y -= Math.max(0, -Math.sin(this.haul)) * 0.22 * k; }
    else if (dress.grip) L.copy(R).addScaledVector(aim, dress.grip);
    if (d.reel > 0.05) { R.y += d.reel * 0.22; R.x -= d.reel * 0.16; if (!dress.grip) { L.y += d.reel * 0.3; L.x += d.reel * 0.2; } }
    const shoulderR = v2.set(-half * 1.02, 0.03 * k, 0).applyMatrix4(chest), shoulderL = v3.set(half * 1.02, 0.03 * k, 0).applyMatrix4(chest);
    this.limb(pool, root, shoulderR, R, 0.29 * k, 0.27 * k, v4.set(-0.8, -0.7, -0.5), [0.115, 0.095, 0.08], dress, true);
    this.limb(pool, root, shoulderL, L, 0.29 * k, 0.27 * k, v4.set(0.8, -0.7, -0.5), [0.115, 0.095, 0.08], dress, true);
    this.held(root, R, aim, this.bones.tool);
    this.held(root, L, v4.set(Math.sin(n[16] * RAD) * Math.cos(n[17] * RAD), Math.sin(n[17] * RAD), Math.cos(n[16] * RAD) * Math.cos(n[17] * RAD)), this.bones.off);
    if (d.hang) {
      this.held(root, v1.set(-half * 0.95, hipY + 0.04 * k, hz - 0.03), v4.set(-0.06, -1, -0.16), this.bones.tool);
      this.held(root, v1.set(half * 0.95, hipY + 0.04 * k, hz - 0.03), v4.set(0.06, -1, -0.16), this.bones.off);
    }
    this.hand.copy(place(R.x, R.y, R.z, v1));

    // ---- the legs
    for (const side of [-1, 1]) {
      const o = side < 0 ? 18 : 20, g = side * sw, lift = Math.max(0, side * cw) * (0.1 + run * 0.16);
      const tx = d.hang ? clamp(d.aside * -0.07, -0.22, 0.22) : 0, tz = d.hang ? clamp(d.ahead * -0.07, -0.22, 0.22) : 0;
      const fx = n[o] * k + dirX * g * stride + tx, fz = n[o + 1] * k + dirZ * g * stride + tz, fy = (0.07 + lift) * k + air * 0.16 * k;
      const top = v2.set(hx + side * dress.wide * 0.24, hipY - 0.02 * k, hz), foot = v3.set(fx, fy, fz - air * 0.1);
      const knee = this.limb(pool, root, top, foot, 0.43 * k, 0.42 * k, v4.set(side * 0.05, 0.1, 1), [0.16, 0.12, 0.095], dress, false);
      const bone = side < 0 ? this.bones.thighR : this.bones.thighL;
      bone.lookAt(knee, top, Y).setPosition(top.x, top.y, top.z).premultiply(root);
      this.solid(pool, 'box', root, [foot.x, foot.y - 0.02 * k, foot.z + 0.05 * k], [0.1 * k * dress.limb, 0.095 * k, 0.27 * k], dress.boots);
    }

    for (const p of dress.gear) {
      if (p.when && (p.when === 'spent') !== d.spent) continue;
      this.solid(pool, p.s, this.bones[p.on], p.at, p.size, p.hue, p.turn);
    }
    this.tip.set(0, 0, 1).applyMatrix4(this.bones.tool);
  }

  private solid(pool: Pool, s: Shape, bone: THREE.Matrix4, at: V3, size: V3, hue: number, turn?: V3): void {
    _m.compose(_p.set(at[0], at[1], at[2]), turn ? _q.setFromEuler(_e.set(turn[0], turn[1], turn[2])) : _q.identity(), s1.set(size[0], size[1], size[2])).premultiply(bone);
    pool.add(s, _m, hue);
  }
  private held(root: THREE.Matrix4, at: THREE.Vector3, dir: THREE.Vector3, out: THREE.Matrix4): void {
    out.makeRotationFromQuaternion(_q.setFromUnitVectors(Z, _p.copy(dir).normalize())).setPosition(at.x, at.y, at.z).premultiply(root);
  }
  /** two bones and a joint between two points, bent towards `pole`; says where the joint is */
  private limb(pool: Pool, root: THREE.Matrix4, from: THREE.Vector3, to: THREE.Vector3, a: number, b: number, pole: THREE.Vector3, thick: V3, dress: Dress, arm: boolean): THREE.Vector3 {
    const dir = _d.subVectors(to, from), l = clamp(dir.length(), 0.05, (a + b) * 0.995);
    dir.normalize();
    to.copy(from).addScaledVector(dir, l);
    const x = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - x * x));
    const out = _o.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize(), joint = _j.copy(from).addScaledVector(dir, x).addScaledVector(out, h);
    const t = dress.limb * (dress.tall / 1.75), cloth = arm ? dress.top : dress.legs, low = arm && dress.bare ? dress.skin : cloth;
    this.rod(pool, root, from, joint, thick[0] * t, cloth);
    this.rod(pool, root, joint, to, thick[1] * t, low);
    this.solid(pool, 'ball', root, [from.x, from.y, from.z], [thick[0] * 1.15 * t, thick[0] * 1.15 * t, thick[0] * 1.15 * t], cloth);
    this.solid(pool, 'ball', root, [joint.x, joint.y, joint.z], [thick[1] * 1.04 * t, thick[1] * 1.04 * t, thick[1] * 1.04 * t], low);
    if (arm) this.solid(pool, 'ball', root, [to.x, to.y, to.z], [thick[2] * 1.15 * t, thick[2] * 1.3 * t, thick[2] * 1.3 * t], dress.skin);
    return joint;
  }
  private rod(pool: Pool, root: THREE.Matrix4, a: THREE.Vector3, b: THREE.Vector3, thick: number, hue: number): void {
    const d = _p.subVectors(b, a), l = d.length();
    _q.setFromUnitVectors(Z, d.normalize());
    _m.compose(_e2.addVectors(a, b).multiplyScalar(0.5), _q, s1.set(thick, thick, l)).premultiply(root);
    pool.add('rod', _m, hue);
  }
}
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _e2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _d = new THREE.Vector3(), _o = new THREE.Vector3(), _j = new THREE.Vector3(), _R = new THREE.Vector3(), _L = new THREE.Vector3(), _aim = new THREE.Vector3();
