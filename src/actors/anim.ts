// Procedural animation for the humanoid rig: layered FK poses, keyframed action clips with hand IK
// (attacks are authored as hand paths + blade directions), and spring-driven cloth (robe flaps, scarf).
import * as THREE from 'three';
import { B, type Rig } from './rig';
import { clamp, damp, lerp } from '../core/rng';

const N = B.COUNT;

/** FK pose: euler xyz per bone + hip offset + optional IK goals (root-local space, model units) */
export class Pose {
  r = new Float32Array(N * 3);
  hip = new Float32Array(3);
  /** right hand target, blade direction, weight */
  hR = new Float32Array(3);
  blade = new Float32Array([0, 0, 1]);
  wR = 0;
  hL = new Float32Array(3);
  wL = 0;
  /** direction the left palm / off-hand item points */
  aimL = new Float32Array([0, 0, 1]);
  set(b: number, x: number, y = 0, z = 0): this {
    this.r[b * 3] = x; this.r[b * 3 + 1] = y; this.r[b * 3 + 2] = z;
    return this;
  }
  add(b: number, x: number, y = 0, z = 0): this {
    this.r[b * 3] += x; this.r[b * 3 + 1] += y; this.r[b * 3 + 2] += z;
    return this;
  }
  clear(): this {
    this.r.fill(0); this.hip.fill(0); this.wR = 0; this.wL = 0;
    return this;
  }
  copy(o: Pose): this {
    this.r.set(o.r); this.hip.set(o.hip); this.hR.set(o.hR); this.blade.set(o.blade); this.hL.set(o.hL); this.aimL.set(o.aimL);
    this.wR = o.wR; this.wL = o.wL;
    return this;
  }
  /** blend toward o by t; `mask` (per-bone weights) limits which bones take the blend */
  mix(o: Pose, t: number, mask?: Float32Array): this {
    for (let i = 0; i < N; i++) {
      const k = mask ? t * mask[i] : t;
      if (k <= 0) continue;
      const j = i * 3;
      this.r[j] += (o.r[j] - this.r[j]) * k;
      this.r[j + 1] += (o.r[j + 1] - this.r[j + 1]) * k;
      this.r[j + 2] += (o.r[j + 2] - this.r[j + 2]) * k;
    }
    const kh = mask ? t * mask[B.hips] : t;
    for (let i = 0; i < 3; i++) this.hip[i] += (o.hip[i] - this.hip[i]) * kh;
    // IK goals: blend positions when both are active, otherwise fade weight
    const blendGoal = (pa: Float32Array, wa: number, pb: Float32Array, wb: number, k: number): number => {
      if (wb > 0.001 && wa > 0.001) for (let i = 0; i < 3; i++) pa[i] += (pb[i] - pa[i]) * k;
      else if (wb > 0.001) pa.set(pb);
      return wa + (wb - wa) * k;
    };
    const ka = mask ? t * mask[B.armR] : t;
    if (o.wR > 0.001 && this.wR > 0.001) for (let i = 0; i < 3; i++) this.blade[i] += (o.blade[i] - this.blade[i]) * ka;
    else if (o.wR > 0.001) this.blade.set(o.blade);
    this.wR = blendGoal(this.hR, this.wR, o.hR, o.wR, ka);
    const kl = mask ? t * mask[B.armL] : t;
    if (o.wL > 0.001 && this.wL > 0.001) for (let i = 0; i < 3; i++) this.aimL[i] += (o.aimL[i] - this.aimL[i]) * kl;
    else if (o.wL > 0.001) this.aimL.set(o.aimL);
    this.wL = blendGoal(this.hL, this.wL, o.hL, o.wL, kl);
    return this;
  }
}

// ---------------------------------------------------------------- clips

export interface Key {
  t: number;
  /** bone eulers: [boneId, x, y, z] */
  b?: [number, number, number, number][];
  hip?: [number, number, number];
  hR?: [number, number, number];
  blade?: [number, number, number];
  hL?: [number, number, number];
  aimL?: [number, number, number];
  /** easing into this key */
  e?: 'lin' | 'in' | 'out' | 'io' | 'snap';
}
export interface Clip {
  name: string;
  dur: number;
  keys: Key[];
  loop?: boolean;
  /** events: [time, name] */
  ev?: [number, string][];
  /** only drive the upper body (legs keep locomotion) */
  upper?: boolean;
  /** lock out other actions until this time */
  commit?: number;
  /** compiled */
  _p?: Pose[];
}

function compile(c: Clip) {
  const out: Pose[] = [];
  let prev = new Pose();
  for (const k of c.keys) {
    const p = new Pose().copy(prev);
    if (k.b) for (const [b, x, y, z] of k.b) p.set(b, x, y, z);
    if (k.hip) p.hip.set(k.hip);
    if (k.hR) { p.hR.set(k.hR); p.wR = 1; }
    if (k.blade) { const l = Math.hypot(k.blade[0], k.blade[1], k.blade[2]) || 1; p.blade.set([k.blade[0] / l, k.blade[1] / l, k.blade[2] / l]); }
    if (k.hL) { p.hL.set(k.hL); p.wL = 1; }
    if (k.aimL) p.aimL.set(k.aimL);
    out.push(p);
    prev = p;
  }
  c._p = out;
}

const EASE = {
  lin: (t: number) => t,
  in: (t: number) => t * t,
  out: (t: number) => 1 - (1 - t) * (1 - t),
  io: (t: number) => t * t * (3 - 2 * t),
  snap: (t: number) => 1 - Math.pow(1 - t, 4),
};

export function sampleClip(c: Clip, time: number, out: Pose) {
  if (!c._p) compile(c);
  const ps = c._p!;
  const t = c.loop ? ((time % c.dur) + c.dur) % c.dur : clamp(time, 0, c.dur);
  let i = 0;
  while (i < c.keys.length - 1 && c.keys[i + 1].t <= t) i++;
  if (i >= c.keys.length - 1) {
    out.copy(ps[ps.length - 1]);
    return;
  }
  const k0 = c.keys[i], k1 = c.keys[i + 1];
  const u = EASE[k1.e ?? 'io'](clamp((t - k0.t) / Math.max(1e-5, k1.t - k0.t), 0, 1));
  out.copy(ps[i]).mix(ps[i + 1], u);
  // blade direction needs renormalising after lerp
  const bl = Math.hypot(out.blade[0], out.blade[1], out.blade[2]) || 1;
  out.blade[0] /= bl; out.blade[1] /= bl; out.blade[2] /= bl;
}

// ---------------------------------------------------------------- masks

export const MASK_UPPER = new Float32Array(N);
for (const b of [B.spine, B.chest, B.neck, B.head, B.armL, B.foreL, B.handL, B.armR, B.foreR, B.handR]) MASK_UPPER[b] = 1;
MASK_UPPER[B.spine] = 0.6;
export const MASK_ALL = new Float32Array(N).fill(1);

// ---------------------------------------------------------------- animator

export type BaseMode = 'ground' | 'air' | 'glide' | 'dive' | 'zip' | 'hang' | 'hop' | 'sit' | 'dead' | 'swim';
export type Stance = 'unarmed' | 'jian' | 'guandao' | 'ropedart' | 'ranged' | 'jiangshi' | 'brute' | 'spear' | 'caster';

export interface AnimParams {
  speed: number; // horizontal m/s
  /** signed: local velocity forward / sideways (for strafing in combat) */
  fwd: number;
  side: number;
  vy: number;
  mode: BaseMode;
  stance: Stance;
  /** radians per second the body is turning (banks cloth and glide) */
  turn: number;
  /** look pitch for head / aim */
  pitch: number;
  /** 0..1 crouch / brace */
  crouch?: number;
  sprint?: boolean;
  /** world-space velocity, for cloth */
  vx: number;
  vz: number;
  facing: number;
  wind?: number;
}

const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _e = new THREE.Euler();

export class Animator {
  pose = new Pose();
  private base = new Pose();
  private act = new Pose();
  private prevAct = new Pose();
  phase = 0;
  clip: Clip | null = null;
  time = 0;
  private fade = 0; // 0..1 weight of the action layer
  private fadeIn = 0.06;
  private fadeOut = 0.16;
  private ending = false;
  private speedMul = 1;
  private fired = 0;
  onEvent?: (name: string) => void;
  /** hit flinch impulse (decays) */
  flinch = 0;
  flinchDir = 1;
  private modeBlend = new Map<BaseMode, number>();
  // cloth state
  private flap = new Float32Array(8); // 4 flaps x (x,z)
  private flapV = new Float32Array(8);
  private tail = new Float32Array(6);
  private tailV = new Float32Array(6);
  private breathe = Math.random() * 6;
  /** world positions of the blade base and tip after the last update (for trails / hit tests) */
  bladeBase = new THREE.Vector3();
  bladeTip = new THREE.Vector3();
  bladeLen = 1.0;
  private restArmDirL: THREE.Vector3;
  private restArmDirR: THREE.Vector3;
  private restForeDirL: THREE.Vector3;
  private restForeDirR: THREE.Vector3;
  private lenUp: number;
  private lenFore: number;
  smoothSpeed = 0;
  private lean = 0;

  constructor(public rig: Rig) {
    const bn = rig.bones;
    this.restArmDirL = bn[B.foreL].position.clone().normalize();
    this.restArmDirR = bn[B.foreR].position.clone().normalize();
    this.restForeDirL = bn[B.handL].position.clone().normalize();
    this.restForeDirR = bn[B.handR].position.clone().normalize();
    this.lenUp = bn[B.foreL].position.length();
    this.lenFore = bn[B.handL].position.length();
  }

  play(clip: Clip, o: { fadeIn?: number; fadeOut?: number; speed?: number; restart?: boolean } = {}) {
    if (this.clip === clip && !o.restart && !this.ending) return;
    if (this.clip && this.fade > 0.01) this.prevAct.copy(this.act);
    this.clip = clip;
    this.time = 0;
    this.fired = 0;
    this.ending = false;
    this.fadeIn = o.fadeIn ?? 0.06;
    this.fadeOut = o.fadeOut ?? 0.16;
    this.speedMul = o.speed ?? 1;
  }
  stop(fadeOut?: number) {
    if (!this.clip) return;
    this.ending = true;
    if (fadeOut !== undefined) this.fadeOut = fadeOut;
  }
  get playing(): boolean {
    return !!this.clip && !this.ending;
  }
  /** normalised progress of the current clip */
  get progress(): number {
    return this.clip ? this.time / this.clip.dur : 1;
  }

  update(dt: number, p: AnimParams) {
    const pose = this.pose;
    this.smoothSpeed = damp(this.smoothSpeed, p.speed, 10, dt);
    this.breathe += dt;
    // --- base layer: blend of modes
    for (const m of ['ground', 'air', 'glide', 'dive', 'zip', 'hang', 'hop', 'sit', 'dead', 'swim'] as BaseMode[]) {
      const cur = this.modeBlend.get(m) ?? (m === p.mode ? 1 : 0);
      const rate = m === 'dive' || p.mode === 'dive' ? 5 : 11;
      this.modeBlend.set(m, damp(cur, m === p.mode ? 1 : 0, rate, dt));
    }
    let total = 0;
    for (const w of this.modeBlend.values()) total += w;
    pose.clear();
    let first = true;
    for (const [m, w] of this.modeBlend) {
      if (w < 0.004) continue;
      this.basePose(m, p, dt, this.base);
      if (first) { pose.copy(this.base); first = false; }
      else pose.mix(this.base, w / total > 0.999 ? 1 : w / (w + (total - w) * 0 + 1e-6) * 0 + w / total);
    }
    // --- action layer
    if (this.clip) {
      this.time += dt * this.speedMul;
      const c = this.clip;
      if (c.ev) while (this.fired < c.ev.length && c.ev[this.fired][0] <= this.time) this.onEvent?.(c.ev[this.fired++][1]);
      if (!c.loop && this.time >= c.dur) this.ending = true;
      this.fade = this.ending ? Math.max(0, this.fade - dt / Math.max(0.01, this.fadeOut)) : Math.min(1, this.fade + dt / Math.max(0.01, this.fadeIn));
      sampleClip(c, this.time, this.act);
      const w = this.fade * this.fade * (3 - 2 * this.fade);
      pose.mix(this.act, w, c.upper ? MASK_UPPER : MASK_ALL);
      if (this.ending && this.fade <= 0) this.clip = null;
    } else this.fade = 0;

    // --- additive: breathing, flinch, head pitch
    const br = Math.sin(this.breathe * 1.7) * 0.014;
    pose.add(B.chest, br, 0, 0);
    pose.add(B.armL, 0, 0, br * 0.8);
    pose.add(B.armR, 0, 0, -br * 0.8);
    if (this.flinch > 0.001) {
      const f = this.flinch;
      pose.add(B.spine, -0.35 * f, 0.3 * f * this.flinchDir, 0);
      pose.add(B.chest, -0.3 * f, 0.25 * f * this.flinchDir, 0);
      pose.add(B.neck, 0.4 * f, 0, 0);
      pose.hip[2] -= 0.12 * f;
      pose.hip[1] -= 0.05 * f;
      this.flinch = Math.max(0, this.flinch - dt * 4.5);
    }
    pose.add(B.neck, -p.pitch * 0.35, 0, 0);
    pose.add(B.head, -p.pitch * 0.3, 0, 0);

    this.cloth(dt, p);
    this.apply();
  }

  /** writes the pose for one base mode into `o` */
  private basePose(mode: BaseMode, p: AnimParams, dt: number, o: Pose) {
    o.clear();
    const st = p.stance;
    if (mode === 'ground') {
      const sp = this.smoothSpeed;
      const moving = clamp(sp / 1.2, 0, 1);
      const k = clamp((sp - 3.5) / 5.5, 0, 1); // 0 walk .. 1 sprint
      const stride = lerp(1.7, 3.3, k);
      this.phase += (dt * Math.max(sp, 0.6 * moving) * Math.PI * 2) / stride;
      const ph = this.phase;
      const s = Math.sin(ph), cs = Math.cos(ph);
      const back = p.fwd < -0.5 ? -1 : 1;
      // legs
      const A = lerp(0.4, 0.95, k) * moving * back;
      const K = lerp(0.7, 1.55, k) * moving;
      const bias = -0.12 * moving - 0.06 * k;
      o.set(B.thighL, -A * s + bias, 0, 0.05);
      o.set(B.thighR, A * s + bias, 0, -0.05);
      o.set(B.shinL, 0.14 + K * Math.pow(0.5 + 0.5 * cs, 1.4), 0, 0);
      o.set(B.shinR, 0.14 + K * Math.pow(0.5 - 0.5 * cs, 1.4), 0, 0);
      o.set(B.footL, -0.1 + 0.35 * s * moving, 0, 0);
      o.set(B.footR, -0.1 - 0.35 * s * moving, 0, 0);
      // strafing: open the hips sideways
      const strafe = clamp(p.side / 5, -1, 1) * moving;
      o.add(B.thighL, 0, 0, 0.25 * strafe * s);
      o.add(B.thighR, 0, 0, 0.25 * strafe * s);
      // pelvis + spine counter rotation, bob, lean
      o.hip[1] = (-0.035 + 0.045 * Math.cos(ph * 2)) * moving * (0.6 + 0.6 * k) - (p.crouch ?? 0) * 0.22;
      o.set(B.hips, 0.02 * moving, -0.16 * s * moving, 0.03 * cs * moving);
      this.lean = damp(this.lean, clamp(p.turn * 0.09, -0.3, 0.3), 8, dt);
      o.add(B.hips, 0, 0, -this.lean * moving);
      o.set(B.spine, lerp(0.02, 0.2, k) * moving + (p.crouch ?? 0) * 0.3, 0.12 * s * moving, 0);
      o.set(B.chest, lerp(0.02, 0.14, k) * moving, 0.2 * s * moving, 0);
      o.set(B.neck, -lerp(0.04, 0.22, k) * moving, -0.1 * s * moving, 0);
      // arms
      const aS = lerp(0.35, 0.85, k) * moving;
      o.set(B.armL, aS * s + 0.05, 0, 0.14);
      o.set(B.armR, -aS * s + 0.05, 0, -0.14);
      o.set(B.foreL, -lerp(0.25, 1.25, k * moving + moving * 0.3) - 0.25 * s * moving, 0, 0);
      o.set(B.foreR, -lerp(0.25, 1.25, k * moving + moving * 0.3) + 0.25 * s * moving, 0, 0);
      // idle stance
      const idle = 1 - moving;
      o.add(B.thighL, -0.1 * idle, 0, 0.04 * idle);
      o.add(B.thighR, 0.08 * idle, 0, -0.04 * idle);
      o.add(B.shinL, 0.05 * idle);
      o.add(B.shinR, 0.02 * idle);
      o.add(B.hips, 0, 0.12 * idle, 0);
      o.add(B.chest, 0, -0.1 * idle, 0);
      o.hip[1] -= 0.012 * idle;
      this.stancePose(st, o, moving, k, s);
    } else if (mode === 'air') {
      const up = clamp(p.vy / 8, -1, 1);
      const u = up * 0.5 + 0.5; // 1 rising, 0 falling
      o.set(B.thighL, lerp(-0.45, -1.15, u), 0, 0.06);
      o.set(B.shinL, lerp(0.8, 1.5, u));
      o.set(B.thighR, lerp(-0.12, 0.32, u), 0, -0.06);
      o.set(B.shinR, lerp(0.95, 0.45, u));
      o.set(B.footL, 0.4); o.set(B.footR, 0.5);
      o.set(B.spine, lerp(-0.06, 0.12, u));
      o.set(B.chest, lerp(-0.08, 0.1, u));
      o.set(B.armL, lerp(-0.2, 0.3, u), 0, lerp(1.15, 0.55, u));
      o.set(B.armR, lerp(-0.2, 0.3, u), 0, -lerp(1.15, 0.55, u));
      o.set(B.foreL, -0.5); o.set(B.foreR, -0.5);
      this.stancePose(st, o, 0.6, 0.5, 0);
    } else if (mode === 'glide') {
      // hanging from the umbrella: right arm straight up, body trailing
      const bank = clamp(p.turn * 0.25, -0.5, 0.5);
      o.set(B.hips, 0.22, 0, -bank);
      o.set(B.spine, -0.05); o.set(B.chest, -0.08, 0, bank * 0.4);
      o.set(B.neck, -0.12);
      o.set(B.thighL, -0.5, 0, 0.05); o.set(B.shinL, 0.95);
      o.set(B.thighR, -0.12, 0, -0.05); o.set(B.shinR, 0.6);
      o.set(B.footL, 0.5); o.set(B.footR, 0.5);
      o.set(B.armL, 0.2, 0, 0.55); o.set(B.foreL, -0.5);
      o.hR.set([-0.12, 2.08, 0.1]); o.blade.set([0, 1, 0]); o.wR = 1;
      const sw = Math.sin(this.breathe * 1.3) * 0.05;
      o.add(B.hips, sw, 0, sw * 0.6);
    } else if (mode === 'dive') {
      // head-first swallow dive: arms swept back, legs together
      o.set(B.hips, 1.5, 0, clamp(p.turn * 0.2, -0.4, 0.4));
      o.set(B.spine, -0.1); o.set(B.chest, -0.12);
      o.set(B.neck, -0.55); o.set(B.head, -0.25);
      const fl = Math.sin(this.breathe * 9) * 0.03;
      o.set(B.thighL, 0.12 + fl, 0, 0.04); o.set(B.thighR, 0.08 - fl, 0, -0.04);
      o.set(B.shinL, 0.1); o.set(B.shinR, 0.16);
      o.set(B.footL, 0.9); o.set(B.footR, 0.9);
      o.set(B.armL, 0.25, 0, 0.42 + fl); o.set(B.armR, 0.25, 0, -0.42 - fl);
      o.set(B.foreL, -0.12); o.set(B.foreR, -0.12);
    } else if (mode === 'zip' || mode === 'hang') {
      // grapple: left fist leads, body stretched out behind it
      const zip = mode === 'zip';
      o.set(B.hips, zip ? 0.5 : 0.1, zip ? -0.3 : 0, 0);
      o.set(B.spine, zip ? -0.15 : 0); o.set(B.chest, zip ? -0.15 : 0, zip ? -0.2 : 0);
      o.set(B.neck, zip ? -0.25 : 0.1);
      o.set(B.thighL, zip ? 0.25 : -0.35, 0, 0.05); o.set(B.shinL, zip ? 0.55 : 0.8);
      o.set(B.thighR, zip ? -0.3 : -0.1, 0, -0.05); o.set(B.shinR, zip ? 1.0 : 0.5);
      o.set(B.footL, 0.6); o.set(B.footR, 0.6);
      o.set(B.armR, 0.6, 0, -0.5); o.set(B.foreR, -0.6);
      o.hL.set(zip ? [0.1, 1.75, 0.55] : [0.12, 2.05, 0.15]); o.aimL.set([0, 0.4, 1]); o.wL = 1;
    } else if (mode === 'hop') {
      // jiangshi: rigid, arms straight out
      const up = clamp(p.vy / 5, -1, 1);
      o.set(B.thighL, -0.05 - 0.1 * up, 0, 0.02); o.set(B.thighR, -0.05 - 0.1 * up, 0, -0.02);
      o.set(B.shinL, 0.1 + 0.25 * Math.max(0, -up)); o.set(B.shinR, 0.1 + 0.25 * Math.max(0, -up));
      o.set(B.spine, 0.04); o.set(B.neck, 0.1, 0, Math.sin(this.breathe * 2.3) * 0.12);
      o.set(B.armL, -1.5, 0, 0.05); o.set(B.armR, -1.5, 0, -0.05);
      o.set(B.foreL, -0.05); o.set(B.foreR, -0.05);
      o.set(B.handL, 0.5); o.set(B.handR, 0.5);
      o.hip[1] = -0.03 * Math.max(0, -up);
    } else if (mode === 'sit') {
      o.hip[1] = -0.5;
      o.set(B.thighL, -1.45, 0, 0.12); o.set(B.thighR, -1.45, 0, -0.12);
      o.set(B.shinL, 1.5); o.set(B.shinR, 1.5);
      o.set(B.spine, 0.06); o.set(B.neck, 0.05);
      o.set(B.armL, -0.5, 0, 0.1); o.set(B.armR, -0.5, 0, -0.1);
      o.set(B.foreL, -0.9); o.set(B.foreR, -0.9);
    } else if (mode === 'dead') {
      o.hip[1] = -0.86;
      o.set(B.hips, -1.45, 0, 0.15);
      o.set(B.spine, 0.1, 0.2, 0); o.set(B.neck, 0.2, 0.5, 0);
      o.set(B.thighL, 0.1, 0, 0.3); o.set(B.thighR, -0.25, 0, -0.2); o.set(B.shinR, 0.6);
      o.set(B.armL, 0.3, 0, 1.2); o.set(B.armR, -0.2, 0, -0.9); o.set(B.foreR, -0.7);
    } else if (mode === 'swim') {
      const s = Math.sin(this.breathe * 3);
      o.set(B.hips, 1.2, 0, 0);
      o.set(B.neck, -0.7);
      o.set(B.thighL, 0.25 * s); o.set(B.thighR, -0.25 * s);
      o.set(B.shinL, 0.3 + 0.2 * s); o.set(B.shinR, 0.3 - 0.2 * s);
      o.set(B.armL, -2.2 + 0.8 * s, 0, 0.3); o.set(B.armR, -2.2 - 0.8 * s, 0, -0.3);
    }
  }

  /** how the weapon is carried when no action plays */
  private stancePose(st: Stance, o: Pose, moving: number, k: number, s: number) {
    if (st === 'jian') {
      // sword low at the right side, blade trailing back and down while running; forward when still
      o.hR.set([-0.3 - 0.03 * s * moving, lerp(0.92, 0.98, moving), lerp(0.16, -0.05, moving) - 0.06 * s * moving]);
      o.blade.set([-0.12, lerp(-0.42, -0.5, moving), lerp(0.9, -0.86, moving * (0.4 + 0.6 * k))]);
      o.wR = 1;
      o.add(B.chest, 0, -0.14 * (1 - moving), 0);
    } else if (st === 'guandao') {
      // polearm held across the body with both hands
      o.hR.set([-0.26, 1.02, 0.08 - 0.05 * s * moving]);
      o.blade.set([0.35, 0.82, lerp(0.42, -0.2, moving)]);
      o.wR = 1;
      o.hL.set([0.1, 1.22, 0.24]); o.wL = 0.9;
    } else if (st === 'ropedart') {
      o.hR.set([-0.3, 1.0, 0.14]); o.blade.set([0, -1, 0.1]); o.wR = 1;
    } else if (st === 'brute') {
      o.hR.set([-0.34, 1.1, 0.1 - 0.05 * s * moving]); o.blade.set([-0.2, 0.9, -0.4]); o.wR = 1;
      o.add(B.spine, 0.12); o.add(B.neck, -0.1);
    } else if (st === 'spear') {
      o.hR.set([-0.25, 1.08, 0.12]); o.blade.set([0.05, 0.25, 1]); o.wR = 1;
      o.hL.set([0.05, 1.12, 0.52]); o.wL = 0.9;
    } else if (st === 'ranged') {
      o.hR.set([-0.14, 1.34, 0.36]); o.blade.set([0.05, 0.02, 1]); o.wR = 1;
      o.hL.set([0.02, 1.3, 0.62]); o.wL = 0.9;
    } else if (st === 'caster') {
      o.hL.set([0.22, 1.28, 0.3]); o.aimL.set([0, 0.6, 0.8]); o.wL = 0.8;
    } else if (st === 'jiangshi') {
      o.set(B.armL, -1.45, 0, 0.06); o.set(B.armR, -1.45, 0, -0.06);
      o.set(B.foreL, -0.08); o.set(B.foreR, -0.08);
    }
  }

  private cloth(dt: number, p: AnimParams) {
    // local-space velocity drives the flaps; springs give follow-through
    const cf = Math.cos(p.facing), sf = Math.sin(p.facing);
    const lvz = p.vx * sf + p.vz * cf; // forward speed
    const lvx = p.vx * cf - p.vz * sf; // leftward speed
    const r = this.pose.r;
    const legF = Math.min(r[B.thighL * 3], r[B.thighR * 3]);
    const legB = Math.max(r[B.thighL * 3], r[B.thighR * 3]);
    const wind = (p.wind ?? 0.15) * (Math.sin(this.breathe * 2.1) * 0.5 + Math.sin(this.breathe * 3.7) * 0.5);
    const targets = [
      // front flap follows the leading thigh, pushed back by speed
      legF * 0.85 + clamp(lvz * 0.045, -0.2, 0.5) - p.vy * 0.03, wind * 0.3 - lvx * 0.03,
      legB * 0.6 + clamp(lvz * 0.075, -0.3, 0.9) + p.vy * -0.03 + Math.abs(wind) * 0.2, wind * 0.3 - lvx * 0.03,
      clamp(lvz * 0.05, -0.2, 0.6), 0.06 + clamp(-lvx * 0.05, -0.3, 0.3) + clamp(-p.vy * 0.03, 0, 0.6) + wind * 0.2,
      clamp(lvz * 0.05, -0.2, 0.6), -0.06 + clamp(-lvx * 0.05, -0.3, 0.3) - clamp(-p.vy * 0.03, 0, 0.6) + wind * 0.2,
    ];
    for (let i = 0; i < 8; i++) {
      const a = (targets[i] - this.flap[i]) * 90 - this.flapV[i] * 11;
      this.flapV[i] += a * dt;
      this.flap[i] += this.flapV[i] * dt;
    }
    this.pose.set(B.flapF, this.flap[0], 0, this.flap[1]);
    this.pose.set(B.flapB, this.flap[2], 0, this.flap[3]);
    this.pose.set(B.flapL, this.flap[4], 0, this.flap[5]);
    this.pose.set(B.flapR, this.flap[6], 0, this.flap[7]);
    // tail (scarf): streams opposite to velocity; lifts when falling
    const sp = Math.hypot(lvx, lvz);
    const lift = clamp(sp * 0.07 - 0.3 - p.vy * 0.06, -0.9, 1.5);
    const sideways = clamp(lvx * 0.08 + p.turn * 0.12, -0.9, 0.9);
    for (let i = 0; i < 3; i++) {
      const fl = Math.sin(this.breathe * (5 + i) + i * 1.3) * (0.05 + sp * 0.012 + Math.abs(p.vy) * 0.01) * (i + 1);
      const tx = (i === 0 ? lift * 0.7 : lift * 0.25) + fl + (i > 0 ? 0.0 : 0);
      const ty = sideways * (i === 0 ? 0.6 : 0.3) + fl * 0.6;
      const j = i * 2;
      const ax = (tx - this.tail[j]) * 60 - this.tailV[j] * (7 + i * 2);
      this.tailV[j] += ax * dt; this.tail[j] += this.tailV[j] * dt;
      const ay = (ty - this.tail[j + 1]) * 60 - this.tailV[j + 1] * (7 + i * 2);
      this.tailV[j + 1] += ay * dt; this.tail[j + 1] += this.tailV[j + 1] * dt;
    }
    // +x rotation swings the tail (which points back/down) upward
    this.pose.set(B.tail1, this.tail[0], this.tail[1], 0);
    this.pose.set(B.tail2, this.tail[2], this.tail[3], 0);
    this.pose.set(B.tail3, this.tail[4], this.tail[5], 0);
  }

  /** write pose to bones, then solve arm IK */
  private apply() {
    const bn = this.rig.bones;
    const r = this.pose.r;
    for (let i = 1; i < N; i++) bn[i].rotation.set(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]);
    bn[B.hips].position.set(this.pose.hip[0], this.rig.hipsY + this.pose.hip[1], this.pose.hip[2]);
    if (this.pose.wR > 0.01 || this.pose.wL > 0.01) {
      bn[B.root].updateWorldMatrix(true, false);
      bn[B.hips].updateWorldMatrix(false, false);
      bn[B.spine].updateWorldMatrix(false, false);
      bn[B.chest].updateWorldMatrix(false, false);
      if (this.pose.wR > 0.01) this.armIK(B.armR, B.foreR, B.handR, this.pose.hR, this.pose.blade, this.pose.wR, -1, this.restArmDirR, this.restForeDirR);
      if (this.pose.wL > 0.01) this.armIK(B.armL, B.foreL, B.handL, this.pose.hL, this.pose.aimL, this.pose.wL, 1, this.restArmDirL, this.restForeDirL);
    }
  }

  private armIK(up: number, fore: number, hand: number, target: Float32Array, aim: Float32Array, w: number, side: number, restUp: THREE.Vector3, restFore: THREE.Vector3) {
    const bn = this.rig.bones;
    const root = bn[B.root];
    const chest = bn[B.chest];
    // everything in root-local space (root has identity local transform relative to the mesh)
    _m.copy(root.matrixWorld).invert();
    const shoulder = _v.copy(bn[up].position).applyMatrix4(chest.matrixWorld).applyMatrix4(_m);
    const tgt = _v2.set(target[0], target[1], target[2]);
    const a = this.lenUp, b = this.lenFore;
    const toT = _v3.copy(tgt).sub(shoulder);
    let d = toT.length();
    const maxD = (a + b) * 0.995;
    if (d > maxD) { toT.multiplyScalar(maxD / d); d = maxD; }
    if (d < 0.05) d = 0.05;
    toT.normalize();
    // elbow: bend outward and down/back
    const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    const sinA = Math.sqrt(1 - cosA * cosA);
    const pole = _v4.set(side * -0.55, -0.75, -0.45);
    // remove the component along toT
    pole.addScaledVector(toT, -pole.dot(toT)).normalize();
    const elbowDir = new THREE.Vector3().copy(toT).multiplyScalar(cosA).addScaledVector(pole, sinA).normalize();
    const elbow = new THREE.Vector3().copy(shoulder).addScaledVector(elbowDir, a);
    const foreDir = new THREE.Vector3().copy(shoulder).addScaledVector(toT, d).sub(elbow).normalize();
    // parent (chest) orientation in root-local space
    chest.getWorldQuaternion(_q);
    root.getWorldQuaternion(_q2);
    const chestLocal = _q2.invert().multiply(_q); // rootInv * chestWorld
    const chestInv = chestLocal.clone().invert();
    // upper arm
    const dirInChest = elbowDir.clone().applyQuaternion(chestInv);
    const qUp = new THREE.Quaternion().setFromUnitVectors(restUp, dirInChest);
    const fkUp = bn[up].quaternion.clone();
    bn[up].quaternion.copy(fkUp).slerp(qUp, w);
    // forearm
    const upWorld = chestLocal.clone().multiply(qUp);
    const upInv = upWorld.clone().invert();
    const qFore = new THREE.Quaternion().setFromUnitVectors(restFore, foreDir.clone().applyQuaternion(upInv));
    const fkFore = bn[fore].quaternion.clone();
    bn[fore].quaternion.copy(fkFore).slerp(qFore, w);
    // hand: its local +Z is the blade axis
    const foreWorld = upWorld.multiply(qFore);
    const aimDir = new THREE.Vector3(aim[0], aim[1], aim[2]).normalize().applyQuaternion(foreWorld.clone().invert());
    const qHand = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), aimDir);
    const fkHand = bn[hand].quaternion.clone();
    bn[hand].quaternion.copy(fkHand).slerp(qHand, w);
    void _e;
  }

  /** call after the rig's world matrices are updated */
  readBlade() {
    const h = this.rig.handR;
    h.updateWorldMatrix(true, false);
    this.bladeBase.setFromMatrixPosition(h.matrixWorld);
    this.bladeTip.set(0, 0, this.bladeLen).applyMatrix4(h.matrixWorld);
  }
}
