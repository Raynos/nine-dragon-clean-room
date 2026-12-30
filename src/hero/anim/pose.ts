// A pose is written the way an animator thinks: where the pelvis is, how the
// spine turns, where the hands and feet are and which way elbows and knees
// point. Poses blend as numbers; the solver turns one into bone rotations with
// closed-form two-bone IK. Everything here is in person space (feet at the
// origin, facing +Z, left is +X).
import { Quaternion, Vector3, Euler } from 'three/webgpu';
import type { Rig, Side } from '../skeleton';
import type { Contact, SwordSpace } from '../state';
import { clamp } from '../rng';

const SIDES: Side[] = ['L', 'R'];
const SX = { L: 1, R: -1 } as const;
const REST = [-.07, 0, .07, .15];
// Contact angles around the umbrella's 27 mm crook, from the palm
// outward. Each pad meets the wood. The thumb presses on the index
// finger instead of curling through it. Last column is lateral spread.
const CROOK = [
  [.619,1.096,1.261,-.385], [1.133,1.169,.931,-.071], [1.352,1.065,1.199,-.083],
  [1.384,1.042,1.07,-.082], [1.468,.7,.943,-.086],
];

export class Limb {
  /** Wrist or ankle target. */
  readonly pos = new Vector3();
  /** Direction the elbow or knee points. */
  readonly pole = new Vector3();
  /** Hands: wanted orientation and how much of it to take (0 leaves the hand in line with the forearm). */
  readonly rot = new Quaternion(); rotW = 0;
  /** Feet: heel lift (positive toes down), yaw from the natural toe-out, roll, and the ground's tilt. */
  pitch = 0; yaw = 0; roll = 0;
  /** Fingers: 0 flat .. 1 fist; thumb apart. Toes: bend. */
  curl = 0.25; thumb = 0.3; spread = 0; pinch = 0;
  /** Fingers: what each adds to the hand's curl, index to little. A hand at rest is not a paddle: the little finger is the most bent. */
  readonly shape = REST.slice();
  /** Release the last gesture before posing a new hand on the same limb. */
  release() {
    this.pinch = 0;
    for (let i = 0; i < 4; i++) this.shape[i] = REST[i];
  }
  copy(o: Limb) { this.pos.copy(o.pos); this.pole.copy(o.pole); this.rot.copy(o.rot); this.rotW = o.rotW; this.pitch = o.pitch; this.yaw = o.yaw; this.roll = o.roll; this.curl = o.curl; this.thumb = o.thumb; this.spread = o.spread; this.pinch = o.pinch; for (let i = 0; i < 4; i++) this.shape[i] = o.shape[i]; return this; }
  lerp(o: Limb, t: number) {
    this.pos.lerp(o.pos, t); this.pole.lerp(o.pole, t);
    if (o.rotW > 0 && this.rotW <= 0) this.rot.copy(o.rot); else if (o.rotW > 0) this.rot.slerp(o.rot, t);
    this.rotW += (o.rotW - this.rotW) * t; this.pitch += (o.pitch - this.pitch) * t; this.yaw += (o.yaw - this.yaw) * t; this.roll += (o.roll - this.roll) * t;
    this.curl += (o.curl - this.curl) * t; this.thumb += (o.thumb - this.thumb) * t; this.spread += (o.spread - this.spread) * t; this.pinch += (o.pinch - this.pinch) * t;
    for (let i = 0; i < 4; i++) this.shape[i] += (o.shape[i] - this.shape[i]) * t;
    return this;
  }
}

export class Pose {
  /** Pelvis offset from its rest place, and its turn (x pitch forward, y yaw left, z roll: left side up). */
  readonly hips = new Vector3(); readonly hipsRot = new Vector3();
  readonly spine = new Vector3(); readonly chest = new Vector3(); readonly neck = new Vector3(); readonly head = new Vector3();
  /** Shoulder shrug per side, radians up. */
  shrugL = 0; shrugR = 0;
  readonly handL = new Limb(); readonly handR = new Limb(); readonly footL = new Limb(); readonly footR = new Limb();
  hand(s: Side) { return s === 'L' ? this.handL : this.handR; }
  foot(s: Side) { return s === 'L' ? this.footL : this.footR; }
  copy(o: Pose) {
    this.hips.copy(o.hips); this.hipsRot.copy(o.hipsRot); this.spine.copy(o.spine); this.chest.copy(o.chest); this.neck.copy(o.neck); this.head.copy(o.head);
    this.shrugL = o.shrugL; this.shrugR = o.shrugR;
    this.handL.copy(o.handL); this.handR.copy(o.handR); this.footL.copy(o.footL); this.footR.copy(o.footR);
    return this;
  }
  /** Blend toward o: upper is trunk above the pelvis, arms and head; lower is pelvis and legs. */
  lerp(o: Pose, upper: number, lower = upper) {
    if (lower > 0) { this.hips.lerp(o.hips, lower); this.hipsRot.lerp(o.hipsRot, lower); this.footL.lerp(o.footL, lower); this.footR.lerp(o.footR, lower); }
    if (upper > 0) {
      this.spine.lerp(o.spine, upper); this.chest.lerp(o.chest, upper); this.neck.lerp(o.neck, upper); this.head.lerp(o.head, upper);
      this.shrugL += (o.shrugL - this.shrugL) * upper; this.shrugR += (o.shrugR - this.shrugR) * upper;
      this.handL.lerp(o.handL, upper); this.handR.lerp(o.handR, upper);
    }
    return this;
  }
}

const _e = new Euler(), _q = new Quaternion(), _q2 = new Quaternion(), _q3 = new Quaternion();
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _d = new Vector3(), _n = new Vector3(), _u = new Vector3(), _m = new Vector3();
const UP = new Vector3(0, 1, 0);
const eul = (v: Vector3, out: Quaternion) => out.setFromEuler(_e.set(v.x, v.y, v.z, 'YXZ'));

/** basis(): rotation with +Y along y and +Z toward zHint, without allocating. */
function frame(y: Vector3, zHint: Vector3, out: Quaternion): Quaternion {
  const Y = _a.copy(y).normalize();
  const Z = _b.copy(zHint).addScaledVector(Y, -Y.dot(zHint));
  if (Z.lengthSq() < 1e-8) { Z.set(1, 0, 0); if (Math.abs(Y.x) > 0.9) Z.set(0, 0, 1); Z.addScaledVector(Y, -Y.dot(Z)); }
  Z.normalize();
  const X = _c.crossVectors(Y, Z);
  // rotation matrix columns X, Y, Z to a quaternion
  const m00 = X.x, m10 = X.y, m20 = X.z, m01 = Y.x, m11 = Y.y, m21 = Y.z, m02 = Z.x, m12 = Z.y, m22 = Z.z, tr = m00 + m11 + m22;
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); out.set((m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s); }
  else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); out.set(0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s); }
  else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); out.set((m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s); }
  else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); out.set((m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s); }
  return out;
}
const smooth = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
/** m/s a knee may go round on top of what hip and foot make it go */
const SWINGS = 5;
/** rad/s he turns at most on his feet; more is a blow or a dodge that has him face the other way at once */
const TURNS = 20;

/** Turns poses into bone rotations for one skeleton. */
export class Solver {
  /** Results: local rotation per bone, and the pelvis position, ready for the Bones. */
  readonly localQ: Quaternion[];
  readonly hipsPos = new Vector3();
  /** Person-space transforms of the bones the solver walked. */
  readonly wq: Quaternion[]; readonly wp: Vector3[];
  readonly upper: number; readonly fore: number; readonly thigh: number; readonly shin: number;
  /** Ankle to ball of the foot, in the foot's flat frame (x right of the foot, y up, z forward). */
  readonly ballOff = new Vector3();
  readonly restYaw = { L: 0, R: 0 };
  private id: Record<string, number>;
  private relHand: Record<Side, Quaternion>;
  /** 0 to 1: a hand that nothing asks for and that hangs has its thumb ahead and its palm to the thigh. Without it the forearm's hinge alone turns it, and the back of the hand looks forward */
  readonly hangs: Record<Side, number> = { L: 0, R: 0 };
  /** a fist round what it holds, whatever the pose says */
  readonly shuts: Record<Side, boolean> = { L: false, R: false };
  readonly crook: Record<Side, number> = { L: 0, R: 0 };
  private readonly thumb: Record<Side, Vector3> = { L: new Vector3(), R: new Vector3() };
  private readonly _u = new Vector3(); private readonly _t = new Vector3(); private readonly _w = new Vector3(); private readonly _x = new Vector3(); private readonly _tq = new Quaternion(); private readonly _fq = new Quaternion();
  /** the turn about the forearm, in the forearm's own space, that brings the thumb round to the front; the lower the arm hangs the more of it */
  private hang(s: Side, f: number, hb: number, rot: Quaternion, weight: number, h: { curl: number }): void {
    const { wq, wp, id } = this, u = this._u.subVectors(wp[hb], wp[f]).normalize(), low = clamp((-u.y - 0.45) / 0.35, 0, 1) * weight; if (low < 0.01) return;
    const t = this._t.copy(this.thumb[s]).applyQuaternion(rot).applyQuaternion(wq[f]), to = this._w.set(-0.42 * SX[s], 0, 0.9).applyQuaternion(wq[id.chest]);
    t.addScaledVector(u, -t.dot(u)); to.addScaledVector(u, -to.dot(u)); if (t.lengthSq() < 1e-4 || to.lengthSq() < 1e-3) return;
    const by = Math.atan2(u.dot(this._x.crossVectors(t, to)), t.dot(to));
    // (tired fingers are never straight)
    h.curl = Math.max(h.curl, 0.34 * low);
    // (a forearm turns that far and no further)
    this._tq.setFromAxisAngle(u, clamp(by, -1.2, 1.2) * low); this._fq.copy(wq[f]); rot.premultiply(this._fq).premultiply(this._tq).premultiply(this._fq.invert());
  }
  private gripLocal: Record<Side, Quaternion> = { L: new Quaternion(), R: new Quaternion() };
  private gripAt: Record<Side, Vector3> = { L: new Vector3(), R: new Vector3() };
  /** Elbow and knee bends of the last solve, radians (0 straight), for the tests. */
  readonly bend = { armL: 0, armR: 0, legL: 0, legR: 0 };

  constructor(readonly rig: Rig, grips?: Record<string, { q: Quaternion; pos?: Vector3 }>) {
    const n = rig.names.length, id = (this.id = rig.id);
    this.localQ = rig.localQ.map((q) => q.clone());
    this.wq = Array.from({ length: n }, () => new Quaternion());
    this.wp = Array.from({ length: n }, () => new Vector3());
    const P = rig.restPos;
    this.upper = P[id.armL].distanceTo(P[id.foreL]); this.fore = P[id.foreL].distanceTo(P[id.handL]);
    this.thigh = P[id.thighL].distanceTo(P[id.shinL]); this.shin = P[id.shinL].distanceTo(P[id.footL]);
    this.relHand = { L: rig.restQ[id.foreL].clone().invert().multiply(rig.restQ[id.handL]), R: rig.restQ[id.foreR].clone().invert().multiply(rig.restQ[id.handR]) };
    for (const s of SIDES) {
      const hand = id['hand' + s]; this.thumb[s].copy(P[rig.finger(s, 0, 0)]).sub(P[hand]).applyQuaternion(rig.restQ[hand].clone().invert());
      const f = _d.set(0, 1, 0).applyQuaternion(rig.restQ[id['toe' + s]]);
      this.restYaw[s] = Math.atan2(f.x, f.z);
      if (grips) { this.gripLocal[s].copy(grips['grip' + s].q); const at = grips['grip' + s].pos; if (at) this.gripAt[s].copy(at); }
    }
    const yaw = this.restYaw.L, d = P[id.toeL].clone().sub(P[id.footL]);
    this.ballOff.set(0, d.y, d.x * Math.sin(yaw) + d.z * Math.cos(yaw));
  }

  /** Walk the trunk: pelvis, spine, chest, neck, head, collar bones and shoulder joints. */
  trunk(p: Pose) {
    const { id, rig, wq, wp, localQ } = this, L = rig.localPos;
    wp[id.hips].copy(rig.restPos[id.hips]).add(p.hips);
    eul(p.hipsRot, wq[id.hips]); localQ[id.hips].copy(wq[id.hips]);
    const chain = (bone: number, par: number, e: Vector3) => {
      eul(e, localQ[bone]);
      wq[bone].multiplyQuaternions(wq[par], localQ[bone]);
      wp[bone].copy(L[bone]).applyQuaternion(wq[par]).add(wp[par]);
    };
    chain(id.spine, id.hips, p.spine); chain(id.chest, id.spine, p.chest); chain(id.neck, id.chest, p.neck); chain(id.head, id.neck, p.head);
    for (const s of SIDES) {
      const c = id['clav' + s], a = id['arm' + s], sh = s === 'L' ? p.shrugL : p.shrugR;
      localQ[c].setFromAxisAngle(_d.set(0, 0, 1), sh * SX[s]);
      wq[c].multiplyQuaternions(wq[id.chest], localQ[c]);
      wp[c].copy(L[c]).applyQuaternion(wq[id.chest]).add(wp[id.chest]);
      wp[a].copy(L[a]).applyQuaternion(wq[c]).add(wp[c]);
      const t = id['thigh' + s];
      wp[t].copy(L[t]).applyQuaternion(wq[id.hips]).add(wp[id.hips]);
    }
  }

  /** Chest-space point to person space, for a pose whose trunk() has just run. */
  fromChest(x: number, y: number, z: number, out: Vector3) { return out.set(x, y, z).applyQuaternion(this.wq[this.id.chest]).add(this.wp[this.id.chest]); }
  dirFromChest(v: Vector3) { return v.applyQuaternion(this.wq[this.id.chest]); }

  /**
   * Set an arm the forward-kinematic way, after trunk(): swing the upper arm fwd (forward positive) and out from
   * hanging, bend the elbow, and turn the forearm in by twist. Stores the wrist target and the elbow's side.
   */
  arm(p: Pose, s: Side, fwd: number, out: number, bend: number, twist = 0) {
    const sx = SX[s], h = p.hand(s), co = Math.cos(out);
    _u.set(sx * Math.sin(out), -co * Math.cos(fwd), co * Math.sin(fwd));
    _n.set(-sx * Math.sin(twist), 0.3, Math.cos(twist)).addScaledVector(_u, -_u.dot(_n)).normalize();
    _m.copy(_u).multiplyScalar(Math.cos(bend)).addScaledVector(_n, Math.sin(bend));
    h.pos.copy(_u).multiplyScalar(this.upper).addScaledVector(_m, this.fore).applyQuaternion(this.wq[this.id.chest]).add(this.wp[this.id['arm' + s]]);
    h.pole.copy(_n).negate().applyQuaternion(this.wq[this.id.chest]);
    h.rotW = 0;
    return h;
  }

  /** Set a leg the forward-kinematic way, after trunk(): thigh flex (forward positive) and out, knee bend. */
  leg(p: Pose, s: Side, flex: number, out: number, knee: number) {
    const sx = SX[s], f = p.foot(s), co = Math.cos(out), hq = this.wq[this.id.hips];
    _u.set(sx * Math.sin(out), -co * Math.cos(flex), co * Math.sin(flex));
    _n.set(0, 0, -1).addScaledVector(_u, _u.z).normalize();
    _m.copy(_u).multiplyScalar(Math.cos(knee)).addScaledVector(_n, Math.sin(knee));
    f.pos.copy(_u).multiplyScalar(this.thigh).addScaledVector(_m, this.shin).applyQuaternion(hq).add(this.wp[this.id['thigh' + s]]);
    f.pole.copy(_n).negate().applyQuaternion(hq);
    return f;
  }

  /** A point along a held weapon in the current pose, measured from the palm. */
  handlePoint(p: Pose, side: Side, length: number, out: Vector3) {
    const h = p.hand(side);
    return out.set(0, length, 0).applyQuaternion(this.gripLocal[side]).add(this.gripAt[side]).applyQuaternion(h.rot).add(h.pos);
  }

  /** Hold a handle: hand at pos with the blade along `blade` and its edge toward `edge` (person space). */
  grip(p: Pose, s: Side, pos: Vector3, blade: Vector3, edge: Vector3, w = 1) {
    const h = p.hand(s);
    h.pos.copy(pos);
    frame(blade, edge, _q);
    h.rot.copy(_q).multiply(_q2.copy(this.gripLocal[s]).invert()); h.rotW = w;
    return h;
  }

  /** As grip(), but it is the palm that is put at `pos`, not the wrist: for a hand laid on something another hand holds. */
  hold(p: Pose, s: Side, pos: Vector3, blade: Vector3, edge: Vector3) {
    const h = this.grip(p, s, pos, blade, edge);
    h.pos.sub(_d.copy(this.gripAt[s]).applyQuaternion(h.rot));
    return h;
  }

  /** where the palm of a placed hand is */
  palm(p: Pose, s: Side, out: Vector3): Vector3 { const h = p.hand(s); return out.copy(this.gripAt[s]).applyQuaternion(h.rot).add(h.pos); }

  /** Place a grip socket in a world-directed pose, compensating for each actor's hand length. */
  touch(p: Pose, s: Side, pos: Vector3, fingers: Vector3, back: Vector3, weight: number, pinch = false) {
    const h = p.hand(s);
    frame(fingers, back, h.rot);
    h.rotW = weight;
    h.pinch = pinch ? weight : 0;
    // Midpoint of the pinched thumb and index pads on the 189 mm reference hand.
    if (pinch) _d.set(SX[s] * .03, .103, -.063).multiplyScalar(this.rig.m.hand / .189);
    else _d.copy(this.gripAt[s]);
    _d.applyQuaternion(h.rot).negate().add(pos);
    h.pos.lerp(_d, weight);
  }

  /** which way each knee pointed in the picture before (`to`), off the line from hip to foot (`on`), and s since then (-1: nobody asks, and it is not kept to; 0: the picture is held) */
  private readonly bent: Partial<Record<Side, { to: Vector3; on: Vector3 }>> = {}; private readonly along = new Quaternion(); private since = -1; private faced = 0;
  /** A knee swings round the line from hip to foot no faster than SWINGS. With the foot drawn up to the hip that line runs along the way the knee is to point, which may then turn over at once,
   *  and the knee was half a metre away in the next picture. The foot stays where it is meant to be. (Elbows are carried after the solve: flow.ts, `upper`) */
  private swings(leg: Side, m: Vector3, n: Vector3, off: number): void {
    const had = this.bent[leg]; if (!had) { this.bent[leg] = { to: m.clone(), on: n.clone() }; return; }
    const { to: was, on } = had;
    if (this.since >= 0) {
      // (the limb's line has gone on since: what is off it goes with it)
      was.applyQuaternion(this.along.setFromUnitVectors(on, n)); const most = (SWINGS * this.since) / Math.max(off, 1e-3), by = Math.atan2(_a.crossVectors(was, m).dot(n), was.dot(m));
      if (Math.abs(by) > most) m.copy(was).applyAxisAngle(n, Math.sign(by) * most).addScaledVector(n, -m.dot(n)).normalize();
    }
    was.copy(m); on.copy(n);
  }

  /** A knee is a hinge across him. Where the leg runs along the way his knee is to point (the heel drawn up behind him, a kick straight out in front), that way says nothing of where the knee
   *  goes, and turned over as the foot passed the height of his hip: there the hinge says it, down behind him and up in front */
  private hinge(m: Vector3, n: Vector3, pole: Vector3): void {
    const flat = Math.hypot(pole.x, pole.z), w = flat < 1e-3 ? 0 : smooth((Math.abs(n.dot(pole)) / pole.length() - 0.5) / 0.35); if (w <= 0) return;
    _a.crossVectors(n, _b.set(pole.z / flat, 0, -pole.x / flat)); if (_a.lengthSq() < 0.05) return;
    m.multiplyScalar(1 - w).addScaledVector(_a.normalize(), w); if (m.lengthSq() < 1e-3) m.copy(_a); m.addScaledVector(n, -m.dot(n)).normalize();
  }

  private ik(root: number, mid: number, A: Vector3, T: Vector3, pole: Vector3, l1: number, l2: number, par: Quaternion, leg?: Side): number {
    const { wq, wp, localQ } = this;
    _n.subVectors(T, A);
    let d = _n.length();
    if (d < 1e-5) { _n.set(0, -1, 0); d = 1e-5; }
    _n.multiplyScalar(1 / d);
    d = clamp(d, Math.abs(l1 - l2) + 1e-4, (l1 + l2) * 0.9995);
    _m.copy(pole).addScaledVector(_n, -_n.dot(pole));
    if (_m.lengthSq() < 1e-8) _m.set(0, 0, 1).addScaledVector(_n, -_n.z);
    _m.normalize();
    const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    if (leg) { this.hinge(_m, _n, pole); this.swings(leg, _m, _n, l1 * sa); }
    _u.copy(_n).multiplyScalar(ca).addScaledVector(_m, sa);          // upper bone direction
    wp[mid].copy(A).addScaledVector(_u, l1);
    _d.copy(A).addScaledVector(_n, d).sub(wp[mid]).normalize();       // lower bone direction
    frame(_u, _m, wq[root]);   // frame() works in _a.._c, so _u, _d and the pole in _m survive it
    frame(_d, _m, wq[mid]);
    localQ[root].copy(_q.copy(par).invert()).multiply(wq[root]);
    localQ[mid].copy(_q.copy(wq[root]).invert()).multiply(wq[mid]);
    return Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  }

  /** Solve a pose into localQ and hipsPos, with limbs placed from left to right. `dt`: s since the picture before, for a body that is seen moving, which looks `facing` now */
  solve(p: Pose, leftSleeve?: Contact['leftSleeve'], dt = -1, facing = 0) {
    // (he turns about in one picture for a dodge or a cut, and his feet and hands stay where they were on the floor: so do his knees. In a turn he makes on his feet they go with him)
    this.since = dt; const round = Math.atan2(Math.sin(this.faced - facing), Math.cos(this.faced - facing));
    if (dt >= 0) { if (Math.abs(round) > TURNS * dt) for (const b of [this.bent.L, this.bent.R]) if (b) for (const v of [b.to, b.on]) v.applyAxisAngle(UP, round); this.faced = facing; }
    const { id, rig, wq, wp, localQ } = this;
    this.trunk(p);
    this.hipsPos.copy(wp[id.hips]);
    for (const s of SIDES) {
      const sx = SX[s], h = p.hand(s), a = id['arm' + s], f = id['fore' + s], hb = id['hand' + s], tw = id['twist' + s], cl = id['clav' + s];
      // The left elbow was just solved for this frame. Follow that sleeve
      // through speech, breathing and weight shifts without running IK twice.
      if (leftSleeve && s === 'R') {
        const axis = _a.subVectors(wp[id.foreL], wp[id.armL]);
        const radial = _b.copy(this.gripAt.R).applyQuaternion(h.rot).add(h.pos).sub(wp[id.armL]);
        radial.addScaledVector(axis, -clamp(radial.dot(axis) / axis.lengthSq(), 0, 1));
        const d = radial.length();
        if (d > 1e-6) h.pos.addScaledVector(radial, leftSleeve.weight * (leftSleeve.radius / d - 1));
      }
      // a hand above the shoulder lifts the collar bone
      const lift = clamp((h.pos.y - wp[a].y + 0.05) / 0.5, 0, 1) * 0.38;
      if (lift > 0.01) {
        localQ[cl].setFromAxisAngle(_d.set(0, 0, 1), ((s === 'L' ? p.shrugL : p.shrugR) + lift) * sx);
        wq[cl].multiplyQuaternions(wq[id.chest], localQ[cl]);
        wp[a].copy(rig.localPos[a]).applyQuaternion(wq[cl]).add(wp[cl]);
      }
      this.bend[s === 'L' ? 'armL' : 'armR'] = this.ik(a, f, wp[a], h.pos, h.pole, this.upper, this.fore, wq[cl]);
      wp[hb].copy(rig.localPos[hb]).applyQuaternion(wq[f]).add(wp[f]);
      // hand: in line with the forearm unless the pose asks for an orientation
      _q3.copy(this.relHand[s]);
      if (h.rotW > 0) {
        _q2.copy(wq[f]).invert().multiply(h.rot);
        _q3.slerp(_q2, Math.min(1, h.rotW));
      }
      if (this.shuts[s]) { h.curl = Math.max(h.curl, 1); h.thumb = Math.max(h.thumb, 0.9); }
      if (this.hangs[s] > 0 && h.rotW < 1) this.hang(s, f, hb, _q3, this.hangs[s] * (1 - Math.max(0, h.rotW)), h);
      localQ[hb].copy(_q3); wq[hb].multiplyQuaternions(wq[f], _q3);
      // half the hand's twist about the forearm goes to the twist bone
      _q2.copy(_q3).multiply(_q.copy(this.relHand[s]).invert());
      const ang = 2 * Math.atan2(_q2.y, _q2.w), wrapped = Math.atan2(Math.sin(ang), Math.cos(ang));
      localQ[tw].setFromAxisAngle(UP, wrapped * 0.5);
      this.fingers(s, h);
    }
    for (const s of SIDES) {
      const ft = p.foot(s), t = id['thigh' + s], sh = id['shin' + s], fb = id['foot' + s], toe = id['toe' + s];
      this.bend[s === 'L' ? 'legL' : 'legR'] = this.ik(t, sh, wp[t], ft.pos, ft.pole, this.thigh, this.shin, wq[id.hips], s);
      wp[fb].copy(rig.localPos[fb]).applyQuaternion(wq[sh]).add(wp[sh]);
      // foot: rest frame turned by yaw, then pitched about its own side axis
      _q.setFromEuler(_e.set(ft.pitch, ft.yaw, ft.roll, 'YXZ'));
      wq[fb].multiplyQuaternions(_q, rig.restQ[fb]);
      localQ[fb].copy(_q2.copy(wq[sh]).invert()).multiply(wq[fb]);
      // toes stay on the ground while the heel lifts
      const bendToe = clamp(ft.pitch, 0, 1.1) * ft.spread;
      localQ[toe].copy(rig.localQ[toe]).multiply(_q.setFromAxisAngle(_d.set(1, 0, 0), bendToe));
    }
  }

  private readonly relQ = new Quaternion(); private readonly relP = new Vector3();
  private readonly was = [new Quaternion(), new Quaternion(), new Quaternion()]; private readonly want = new Quaternion(); private readonly to = new Vector3(); private readonly pole = new Vector3();
  private readonly near = new Vector3(); private readonly held = new Quaternion();
  /**
   * After solve(): how the left hand lies on what the right one holds, for `regrasp`. Returns how surely it holds it: 1 with its
   * palm on the shaft, 0 from a hand's breadth away.
   */
  grasp(): number {
    const { id, wq, wp, gripAt } = this, l = id.handL, r = id.handR;
    _q.copy(wq[r]).invert();
    this.relQ.multiplyQuaternions(_q, wq[l]); this.relP.subVectors(wp[l], wp[r]).applyQuaternion(_q);
    _u.copy(gripAt.L).applyQuaternion(this.relQ).add(this.relP).sub(gripAt.R);
    _d.set(0, 1, 0).applyQuaternion(this.gripLocal.R);
    const off = _u.addScaledVector(_d, -_u.dot(_d)).length(), x = clamp((off - 0.03) / 0.05, 0, 1);
    return 1 - x * x * (3 - 2 * x);
  }
  /** Let his whole arm turn when the point meets the side of the street.
   * The fingers, wrist and elbow keep their grip and bend. At the top of
   * the wind-up the blade lifts. In the follow-through it runs forward
   * along the wall. */
  private checkedCut(left: number, right: number, blade: number): void {
    this.regrasp(0);
    const { id, wq, wp, localQ } = this;
    const at = wp[id.armR], h = id.handR;
    const tip = _a.set(0, blade, 0).applyQuaternion(this.gripLocal.R)
      .add(this.gripAt.R).applyQuaternion(wq[h]).add(wp[h]);
    const grip = _c.copy(this.gripAt.R).applyQuaternion(wq[h]).add(wp[h]);
    const start = tip.x;
    let x = clamp(start,-right,left);
    let slack = clamp(grip.x,-right+.043,left-.043) - grip.x;
    if (x === start && !slack) return;
    const from = tip.sub(at);
    grip.sub(at);
    const span = from.lengthSq();
    // If his knuckles meet the face before the point, carry the point
    // farther inside. Adjust the same rotation, keeping his arm rigid.
    for (let i=0; i<4; i++) {
      const dx = x-at.x;
      const remain = Math.sqrt(Math.max(0,span - dx*dx));
      const y = clamp(from.y+.13*Math.abs(start-x),-.962*remain,.985*remain);
      const to = _b.set(dx,y,Math.sqrt(Math.max(0,remain*remain-y*y)));
      _q.setFromUnitVectors(_d.copy(from).normalize(),to.normalize());
      const palm = _u.copy(grip).applyQuaternion(_q).x + at.x;
      slack = clamp(palm,-right+.043,left-.043) - palm;
      if (Math.abs(slack) < .002) break;
      x = clamp(x+2.5*slack,-right,left);
    }
    if (Math.abs(slack) > .002) {
      // The two walls can be scarcely wider apart than his shoulders.
      // Roll the elbow around the shoulder-to-point axis. This buys room
      // for the fingers without moving the tip that is already clear.
      const pole = _b, rel = _u.copy(grip).applyQuaternion(_q);
      const arm = rel.x-pole.x*pole.dot(rel), turn = pole.y*rel.z - pole.z*rel.y;
      const r = Math.hypot(arm,turn);
      if (r > .001) {
        const target = Math.acos(clamp((arm+slack)/r,-1,1));
        const a = Math.atan2(turn,arm) - (turn<0 ? -target : target);
        _q.premultiply(_q2.setFromAxisAngle(pole,clamp(a,-.83,.83)));
      }
    }
    const parent = wq[id.clavR];
    localQ[id.armR].premultiply(_q2.copy(parent).invert().multiply(_q).multiply(parent));
  }
  /** Set the hands after the upper-body blend. A point pressed against
   * the wall runs up it, retaining the lateral stroke and full length.
   * In a corner the free hand tucks in, too. */
  braceBlade(room: SwordSpace, blade: number): void {
    let { left, right, front } = room;
    if (room.overLeft || room.overRight || room.overFront) {
      // Leave a high cut free to swing out over the handrail. As it
      // comes down the wrist takes up the last of the free travel.
      this.regrasp(0);
      const hand = this.id.handR, q = this.wq[hand];
      const palm = _a.copy(this.gripAt.R).applyQuaternion(q).add(this.wp[hand]);
      const tip = _c.set(0,blade,0).applyQuaternion(this.gripLocal.R).applyQuaternion(q).add(palm);
      const high = 2*smooth((Math.min(palm.y-.08,tip.y,this.wp[this.id.foreR].y-.05)-1.18)/.32);
      if (room.overLeft) left += high;
      if (room.overRight) right += high;
      if (room.overFront) front += high;
    }
    if (left !== Infinity || right !== Infinity) this.checkedCut(left,right,blade);
    this.regrasp(0);
    const { id, wq, wp, localQ, want, pole, to } = this;
    const l = id.handL, e = id.foreL;
    if (wp[l].z > room.front-.096 || wp[e].z > room.front-.065 || wp[l].x > room.left-.1 || wp[l].x < .1-room.right
      || wp[e].x > room.left-.064 || wp[e].x < .064-room.right) {
      to.copy(wp[l]);
      to.z = Math.min(to.z,room.front-.11);
      to.x = clamp(to.x,.1-room.right,room.left-.1);
      pole.subVectors(wp[e],wp[id.armL]);
      this.tuck(wp[id.armL],room);
      want.copy(wq[l]);
      this.ik(id.armL,e,wp[id.armL],to,pole,this.upper,this.fore,wq[id.clavL]);
      localQ[l].copy(wq[e]).invert().multiply(want);
    }
    const a = id.armR, f = id.foreR, h = id.handR;
    const grip = _a.copy(this.gripAt.R).applyQuaternion(wq[h]).add(wp[h]);
    const from = _c.set(0,1,0).applyQuaternion(this.gripLocal.R).applyQuaternion(wq[h]);
    room.edge?.(grip,from,blade);
    const { nx, nz, gap } = room;
    const over = (x: number,z: number,d = blade) => ((grip.x+d*x)*nx+(grip.z+d*z)*nz-gap)/d;
    // When a turn catches the guard on the corner of a post, the tip
    // can already point clear while the palm is still inside it.
    const inside = grip.x*nx+grip.z*nz-gap+.042;
    if (!room.touch && inside<=0 && over(from.x,from.z)<0 && wp[h].x < left-.042 && wp[h].x > .042-right && grip.z < front-.076 && grip.z+blade*from.z < front
      && wp[f].z < front-.075 && wp[f].x < left-.067 && wp[f].x > .067-right) return;
    // He draws the hilt towards his right hip when the wall reaches
    // his forearm. Reserve room for the wrist behind the knuckles.
    if (inside>0 && !room.touch) { grip.x -= inside*nx; grip.z -= inside*nz; }
    const pull = Math.max(0,grip.z-front+.093);
    grip.z -= pull;
    grip.x = clamp(grip.x-.35*pull,.113-right,left-.113);
    // Near the limit of reach, his elbow can give without changing
    // the direction of the stroke. Closer in, roll the point upwards.
    const give = smooth((front-.84)/.54)*Math.max(0,grip.z+blade*from.z-front);
    grip.z -= give;
    // Bring the palm onto the sphere of possible grips around the chip.
    // Preserve blade length, knuckle space and elbow reach at a corner.
    let reach = blade;
    if (room.touch) {
      const at = _d.copy(room.touch);
      at.z = Math.min(at.z-(room.rim ? .011 : 0),front);
      at.x = clamp(at.x,-right,left);
      const aim = _b.subVectors(at,grip);
      if (room.rim) {
        // At the rim the blade can slide beyond his hand. Meet the bar
        // with the forte and keep the point rising clear above it.
        reach = clamp(at.y-.83,.2,blade);
        aim.x *= .33;
        aim.y = reach;
        aim.z = Math.max(aim.z,.14);
      }
      grip.copy(at).addScaledVector(aim.normalize(),-reach);
      grip.z = Math.min(grip.z,front-.093);
      grip.x = clamp(grip.x,.113-right,left-.113);
    }
    let z = room.touch ? (_d.z-grip.z)/reach : Math.min((front-grip.z)/blade,from.z);
    const radius = Math.sqrt(Math.max(0,1-z*z));
    const lift = radius-Math.hypot(from.x,from.y);
    let x = room.touch ? (_d.x-grip.x)/reach : clamp((1-.1*lift)*from.x, (-right-grip.x)/blade,(left-grip.x)/blade);
    const past = over(x,z,reach);
    if (past>0) { x -= nx*past; z -= nz*past; }
    // A descending edge keeps descending along an angled side wall.
    // Only a head-on stop should roll the point back above the wrist.
    const low = room.touch ? _d.y<grip.y : !room.lifted && from.y<0 && (z>from.z-1e-5 || (past>0 && grip.z+blade*from.z<front));
    const y = Math.sqrt(Math.max(0,1-z*z-x*x)) * (low ? -1 : 1);
    // A side jamb can push the hilt back in after the reach solve.
    // Lift or lower the wrist on that same sphere around the point.
    if (room.touch) grip.y = _d.y-reach*y;
    want.setFromUnitVectors(from,_b.set(x,y,z).normalize()).multiply(wq[h]);
    to.copy(this.gripAt.R).applyQuaternion(want).negate().add(grip);
    to.z = Math.min(to.z,front-.057);
    // When his wrist approaches his shoulder, bring it below the
    // shoulder before his elbow can fold back on itself.
    const space = Math.hypot(to.x-wp[a].x,to.z-wp[a].z);
    const bend = .224-2.2*Math.max(0,space-.152);
    if (!room.touch) to.y -= smooth((pull+give)/.123)*Math.max(0,to.y-wp[a].y+bend)*smooth((wp[a].y+.49-to.y)/.32);
    pole.subVectors(wp[f],wp[a]);
    const press = smooth((pull+give)/.19);
    pole.x -= .36*press; pole.y -= .4*press; pole.z -= .58*press;
    this.tuck(wp[a],room);
    this.ik(a,f,wp[a],to,pole,this.upper,this.fore,wq[id.clavR]);
    localQ[h].copy(wq[f]).invert().multiply(want);
  }
  /** The elbow can turn on a circle between the shoulder and wrist.
   * Where that circle crosses a wall, try both intersections. Keep the
   * least turn which clears all three faces, without stretching a bone. */
  private tuck(at: Vector3, { left, right, front }: SwordSpace): void {
    const { to, pole, upper, fore } = this;
    const n = _n.subVectors(to,at);
    const d = clamp(n.length(),Math.abs(upper-fore)+1e-4,(upper+fore)*.9995);
    n.normalize();
    const a = (d*d+upper*upper-fore*fore)/(2*d), radius = Math.sqrt(Math.max(0,upper*upper-a*a));
    const along = _u.copy(pole).addScaledVector(n,-n.dot(pole)).normalize();
    const across = _m.crossVectors(n,along);
    const cx = at.x+a*n.x, cz = at.z+a*n.z;
    let best = Infinity, x = 1, y = 0;
    const test = (c: number, s: number) => {
      const aim = cx+radius*(c*along.x+s*across.x), z = cz+radius*(c*along.z+s*across.z);
      const error = Math.max(0,aim-left+.064,.064-right-aim,z-front+.07)+.0001*(1-c);
      if (error < best) { best = error; x = c; y = s; }
    };
    test(1,0);
    if (best === 0 || radius < .001) return;
    const edge = (p: number, q: number, target: number) => {
      const mag = Math.hypot(p,q);
      if (mag<.001 || !Number.isFinite(target)) return;
      const c = clamp(target/(radius*mag),-1,1), s = Math.sqrt(Math.max(0,1-c*c));
      test((p*c-q*s)/mag,(q*c+p*s)/mag);
      test((p*c+q*s)/mag,(q*c-p*s)/mag);
    };
    edge(along.x,across.x,left-.064-cx);
    edge(along.x,across.x,.064-right-cx);
    edge(along.z,across.z,front-.07-cz);
    pole.copy(along).multiplyScalar(x).addScaledVector(across,y);
  }
  /** The bones above the hips have been turned since the solve: where they are now, and the left hand laid back on the shaft in the right, by `w` */
  regrasp(w: number): void {
    const { id, rig, wq, wp, localQ } = this, a = id.armL, f = id.foreL, l = id.handL, r = id.handR;
    const walk = (bone: number, par: number) => { wq[bone].multiplyQuaternions(wq[par], localQ[bone]); wp[bone].copy(rig.localPos[bone]).applyQuaternion(wq[par]).add(wp[par]); };
    walk(id.spine, id.hips); walk(id.chest, id.spine); walk(id.neck, id.chest); walk(id.head, id.neck);
    for (const s of SIDES) { walk(id['clav' + s], id.chest); walk(id['arm' + s], id['clav' + s]); walk(id['fore' + s], id['arm' + s]); walk(id['hand' + s], id['fore' + s]); }
    if (w <= 0) return;
    const { was, want, to, pole } = this;
    was[0].copy(localQ[a]); was[1].copy(localQ[f]); was[2].copy(localQ[l]); want.multiplyQuaternions(wq[r], this.relQ);
    to.copy(this.relP).applyQuaternion(wq[r]).add(wp[r]);
    // (further out than the left arm is long: the shaft comes in to it, and the right hand with the shaft)
    const far = to.distanceTo(wp[a]), most = (this.upper + this.fore) * 0.995;
    if (far > most) {
      const ar = id.armR, fr = id.foreR, { near, held } = this;
      held.copy(wq[r]); near.subVectors(to, wp[a]).multiplyScalar((most / far - 1) * w).add(wp[r]);
      this.ik(ar, fr, wp[ar], near, pole.subVectors(wp[fr], wp[ar]), this.upper, this.fore, wq[id.clavR]);
      localQ[r].copy(wq[fr]).invert().multiply(held); walk(ar, id.clavR); walk(fr, ar); walk(r, fr);
      to.copy(this.relP).applyQuaternion(wq[r]).add(wp[r]);
    }
    pole.subVectors(wp[f], wp[a]);
    this.ik(a, f, wp[a], to, pole, this.upper, this.fore, wq[id.clavL]);
    localQ[l].copy(wq[f]).invert().multiply(want);
    if (w < 1) { localQ[a].copy(was[0].slerp(localQ[a], w)); localQ[f].copy(was[1].slerp(localQ[f], w)); localQ[l].copy(was[2].slerp(localQ[l], w)); }
    walk(a, id.clavL); walk(f, a); walk(l, f);
  }

  private fingers(s: Side, h: Limb) {
    const { rig, localQ } = this, grasp = this.crook[s];
    for (let f = 0; f < 5; f++) {
      if (!rig.fullFingers && f !== 0 && f !== 2) continue;
      const n = rig.fullFingers ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const b = rig.finger(s, f, k);
        let ang: number;
        if (f === 0) ang = (k === 0 ? 0.5 : k === 1 ? 0.55 : 0.8) * h.thumb;
        else ang = (k === 0 ? 1.35 : k === 1 ? 1.6 : 1.05) * clamp((h.curl + h.shape[f - 1] * (1 - 0.5 * h.curl)) * (0.86 + 0.1 * (f - 1)), 0, 1.05);
        if (h.pinch && (f === 0 || f === (rig.fullFingers ? 1 : 2))) {
          // A light pinch opposes the thumb at its base. The two-bone hand
          // shares its long fingers, so distribute the distal bend up a joint.
          const bend = f === 0 ? (k === 0 ? .6 : k === 1 ? .17 : .22)
            : rig.fullFingers ? (k === 0 ? .88 : k === 1 ? 1.04 : .68) : (k === 0 ? .98 : 1.17);
          ang += (bend - ang) * h.pinch;
        }
        if (grasp) ang += (CROOK[f][k]-ang)*grasp;
        _q.setFromAxisAngle(_d.set(1, 0, 0), -ang);
        if (k === 0 && f === 0 && h.pinch) _q.multiply(_q2.setFromAxisAngle(_d.set(0, 0, 1), .365 * h.pinch * SX[s]));
        if (k === 0 && f > 0 && h.spread) _q.multiply(_q2.setFromAxisAngle(_d.set(0, 0, 1), (f - 2.5) * -0.14 * h.spread * SX[s]*(1-grasp)));
        if (grasp && k===0) {
          _q.multiply(_q2.setFromAxisAngle(_d.set(0,0,1),CROOK[f][3]*grasp*SX[s]));
          if (f===0) _q.multiply(_q2.setFromAxisAngle(_d.set(0,1,0),1.2*grasp*SX[s]));
        }
        localQ[b].copy(rig.localQ[b]).multiply(_q);
      }
    }
  }
}

/** A hand with a thing in it holds it as it did: only an empty one turns as it hangs. And it shuts round what is called 'held', or with
 *  `shuts` round whatever it has (a ticket or a cup wants no fist, so it has to be said). Before the body's update */
export function emptyHands({ sockets, anim }: { sockets: Readonly<Record<'gripL' | 'gripR', { children: readonly { name: string }[] }>>; anim: { S: Solver } }, shuts = false): void {
  const { S } = anim;
  for (const s of ['L', 'R'] as const) { const { children } = sockets[`grip${s}`]; S.hangs[s] = children.length ? 0 : 1; S.shuts[s] = shuts ? children.length > 0 : children.some((c) => c.name === 'held'); }
}
