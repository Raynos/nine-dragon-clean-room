// Cloth for coat tails and scarves: a small grid of particles per piece.
// Position based, so it cannot blow up: each particle is pulled toward the
// shape the garment was cut in, tied to its top row, kept out of the legs and
// body, then blown by the air it moves through. Pure maths.
import { Quaternion, Vector3 } from 'three/webgpu';

export interface PatchSpec {
  name: string;
  cols: number; rows: number;
  /** Rest positions in person space, row by row from the pinned top. */
  rest: Float32Array;
  /** Bone the rest shape rides on. */
  bone: number;
  /** Pull toward the rest shape each 1/60 s, 0..1, a value per row. */
  hold: number[];
  /** Furthest a particle may sit from its rest place, metres, a value per row. */
  reach: number[];
  /** 0 the row turns with the bone, 1 it only yaws with it (it hangs). */
  hang: number[];
  /** Cloth half thickness kept clear of bodies. */
  skin: number;
  /**
   * How far forward of its rest place a particle may come, metres, a value per row: forward as the bone faces on the
   * ground. For what hangs down a back and must not come round a turning body to lie on its front.
   */
  ahead?: number[];
  /** Which collider groups touch it. */
  collide: number;
  /** Rows pinned to the bone; 1 unless a patch is held along more. */
  pinRows?: number;
  /** Weight of air drag, 1/s. */
  drag: number;
  /**
   * Limbs under the cloth that it rides on where they push it outward: a thigh under a skirt. `w` is a weight
   * per particle; `at` is the limb's joint and `end` the height of its far end (the knee), at rest in person space.
   */
  ride?: { bone: number; w: Float32Array; at: Vector3; end: number }[];
}

/**
 * What somebody sits on: a flat top at height y, from `front` ahead of (x, z) along (fx, fz) back as far as the cloth goes.
 * Cloth behind its front edge lies on it; cloth ahead of the edge hangs past it.
 */
export interface Seat { x: number; y: number; z: number; fx: number; fz: number; front: number }

/** A capsule between two points, moved by its owner every step. */
export interface Capsule { a: Vector3; b: Vector3; r: number; group: number }

export interface Frame { pos: Vector3; q: Quaternion }

const _g = new Vector3(), _l = new Vector3(), _d = new Vector3(), _n = new Vector3(), _u = new Vector3(), _v = new Vector3();
const _qy = new Quaternion(), _y = new Vector3(0, 1, 0);

export class Patch {
  readonly n: number;
  readonly pos: Float32Array; readonly prev: Float32Array; readonly goal: Float32Array; readonly nrm: Float32Array;
  /** The goal at the last step taken, and the goal of the part-step being taken now (between that one and `goal`). */
  readonly goal0: Float32Array; readonly gs: Float32Array;
  /** Where the bone is and which way it faces on the ground, now and at the last step taken. */
  yaw = 0; readonly at = new Vector3(); yaw0 = 0; readonly at0 = new Vector3();
  /** Rest offsets from the bone, in the bone's rest frame. */
  readonly local: Float32Array;
  readonly lenU: Float32Array; readonly lenV: Float32Array; readonly lenTop: Float32Array;
  private readonly rest0 = new Vector3();
  constructor(readonly spec: PatchSpec, boneRestPos: Vector3, boneRestQ: Quaternion) {
    this.rest0.copy(boneRestPos);
    const { cols, rows, rest } = spec;
    this.n = cols * rows;
    this.pos = new Float32Array(this.n * 3); this.prev = new Float32Array(this.n * 3);
    this.goal = new Float32Array(this.n * 3); this.nrm = new Float32Array(this.n * 3);
    this.goal0 = new Float32Array(this.n * 3); this.gs = new Float32Array(this.n * 3);
    this.local = new Float32Array(this.n * 3);
    this.lenU = new Float32Array(this.n); this.lenV = new Float32Array(this.n); this.lenTop = new Float32Array(this.n);
    const inv = boneRestQ.clone().invert();
    for (let i = 0; i < this.n; i++) {
      _l.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]).sub(boneRestPos).applyQuaternion(inv);
      this.local[i * 3] = _l.x; this.local[i * 3 + 1] = _l.y; this.local[i * 3 + 2] = _l.z;
    }
    const d = (a: number, b: number) => Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) this.lenU[i] = d(i, i + 1);
      if (r + 1 < rows) this.lenV[i] = d(i, i + cols);
      this.lenTop[i] = r === 0 ? 0 : this.lenTop[i - cols] + d(i, i - cols);
    }
  }

  /** Where the rest shape is now. Lower rows lean on the yaw alone, so they hang. */
  setGoals(f: Frame, frameOf?: (bone: number) => Frame) {
    const { cols, rows, hang } = this.spec, L = this.local, G = this.goal;
    // yaw of the bone: where its forward lands on the ground plane
    _d.set(0, 0, 1).applyQuaternion(f.q);
    this.yaw = Math.atan2(_d.x, _d.z); this.at.copy(f.pos);
    _qy.setFromAxisAngle(_y, this.yaw);
    for (let r = 0; r < rows; r++) {
      const h = hang[r];
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3;
        _l.set(L[i], L[i + 1], L[i + 2]);
        _g.copy(_l).applyQuaternion(f.q);
        if (h > 0) { _l.applyQuaternion(_qy); _g.lerp(_l, h); }
        G[i] = _g.x + f.pos.x; G[i + 1] = _g.y + f.pos.y; G[i + 2] = _g.z + f.pos.z;
      }
    }
    // A limb under the cloth takes the cut with it, but only outward: a thigh coming forward lifts the front of
    // a skirt and leaves the back hanging. Below the limb's end the cloth hangs from that end.
    if (this.spec.ride && frameOf) {
      const R = this.spec.rest, n = this.n;
      for (const rd of this.spec.ride) {
        const fl = frameOf(rd.bone);
        for (let k = 0; k < n; k++) {
          const w = rd.w[k];
          if (w <= 0) continue;
          const i = k * 3, y = Math.max(R[i + 1], rd.end);
          _u.set(R[i] - rd.at.x, y - rd.at.y, R[i + 2] - rd.at.z).applyQuaternion(fl.q).add(fl.pos);
          _v.set(R[i] - this.rest0.x, y - this.rest0.y, R[i + 2] - this.rest0.z).applyQuaternion(f.q).add(f.pos);
          _u.sub(_v);
          const d = _u.length();
          if (d < 1e-4) continue;
          _n.set(R[i], 0, R[i + 2] + 0.02).normalize().applyQuaternion(f.q);
          const o = Math.min(1, Math.max(0, (_u.dot(_n) / d + 0.7) / 1.0)), gate = o * o * (3 - 2 * o);
          G[i] += _u.x * w * gate; G[i + 1] += _u.y * w * gate; G[i + 2] += _u.z * w * gate;
        }
      }
    }
  }

  reset() { this.pos.set(this.goal); this.prev.set(this.goal); this.taken(); }
  /** A step has been taken up to `goal`: the next one starts from here. */
  taken() { this.goal0.set(this.goal); this.yaw0 = this.yaw; this.at0.copy(this.at); }

  /**
   * Take the cloth some of the way with its bone: turned by `dyaw` about the bone and moved by (dx, dy, dz).
   * A body that spins on its heel or bolts would otherwise leave its coat behind and then drag it through itself.
   */
  carry(dyaw: number, dx: number, dy: number, dz: number) {
    const P = this.pos, O = this.prev, c = Math.cos(dyaw), s = Math.sin(dyaw), ax = this.at.x, az = this.at.z;
    for (let i = (this.spec.pinRows ?? 1) * this.spec.cols * 3; i < this.n * 3; i += 3) {
      for (const A of [P, O]) {
        const x = A[i] - ax, z = A[i + 2] - az;
        A[i] = ax + x * c + z * s + dx; A[i + 1] += dy; A[i + 2] = az - x * s + z * c + dz;
      }
    }
  }

  /**
   * One part-step of dt seconds. `u` says how far this part-step is from the last full step (0) to the frame
   * being drawn (1): the pinned row and the pull toward the cut are placed there, so nothing jumps.
   */
  /** what its wearer sits on, if anything (ClothSim.seat) */
  seat: Seat | null = null;
  step(dt: number, wind: Vector3, caps: Capsule[], floorY: number, u = 1, passes = ClothSim.PASSES) {
    const { cols, rows, hold, reach, skin, drag } = this.spec, pin = this.spec.pinRows ?? 1;
    const P = this.pos, O = this.prev, G = this.gs, G0 = this.goal0, G1 = this.goal, N = this.nrm;
    for (let i = 0; i < this.n * 3; i++) G[i] = G0[i] + (G1[i] - G0[i]) * u;
    const part = dt / ClothSim.STEP, keep = Math.pow(0.985, part), far = 0.25 * part;
    const g = -9.8 * dt * dt, k = Math.min(1, drag * dt);
    const ahead = this.spec.ahead, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    for (let r = 0; r < rows; r++) {
      const h = 1 - Math.pow(1 - hold[r], part);
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3;
        if (r < pin) { O[i] = P[i]; O[i + 1] = P[i + 1]; O[i + 2] = P[i + 2]; P[i] = G[i]; P[i + 1] = G[i + 1]; P[i + 2] = G[i + 2]; continue; }
        let vx = P[i] - O[i], vy = P[i + 1] - O[i + 1], vz = P[i + 2] - O[i + 2];
        // air: the cloth is dragged toward the wind, mostly across its face
        const rx = wind.x * dt - vx, ry = wind.y * dt - vy, rz = wind.z * dt - vz;
        const dn = rx * N[i] + ry * N[i + 1] + rz * N[i + 2];
        vx += (rx * 0.25 + N[i] * dn * 0.75) * k; vy += (ry * 0.25 + N[i + 1] * dn * 0.75) * k; vz += (rz * 0.25 + N[i + 2] * dn * 0.75) * k;
        O[i] = P[i]; O[i + 1] = P[i + 1]; O[i + 2] = P[i + 2];
        P[i] += vx * keep + (G[i] - P[i]) * h; P[i + 1] += vy * keep + g + (G[i + 1] - P[i + 1]) * h; P[i + 2] += vz * keep + (G[i + 2] - P[i + 2]) * h;
        // never further from its cut than the row allows. Done first, so the body and the cloth's own length have the last word.
        const dx = P[i] - G[i], dy = P[i + 1] - G[i + 1], dz = P[i + 2] - G[i + 2], d = Math.hypot(dx, dy, dz);
        if (d > reach[r]) { const s = reach[r] / d; P[i] = G[i] + dx * s; P[i + 1] = G[i + 1] + dy * s; P[i + 2] = G[i + 2] + dz * s; }
        if (ahead) { const f = (P[i] - G[i]) * fx + (P[i + 2] - G[i + 2]) * fz - ahead[r]; if (f > 0) { P[i] -= fx * f; P[i + 2] -= fz * f; } }
      }
    }
    this.relax(caps, floorY, passes);
    for (let i = pin * cols * 3; i < this.n * 3; i += 3) {
      // a particle that still moved too far this step has lost its speed
      const dx = P[i] - O[i], dy = P[i + 1] - O[i + 1], dz = P[i + 2] - O[i + 2], d = Math.hypot(dx, dy, dz);
      if (d > far) { const s = far / d; O[i] = P[i] - dx * s; O[i + 1] = P[i + 1] - dy * s; O[i + 2] = P[i + 2] - dz * s; }
    }
    this.normals();
  }

  /** Length, then the body, a few times over: a knee under the cloth lifts it, and the cloth gives by sliding, not by stretching. */
  relax(caps: Capsule[], floorY: number, times: number) {
    const { cols, rows, skin } = this.spec, pin = this.spec.pinRows ?? 1, P = this.pos, seat = this.seat;
    // The body has the last word, but only half of it: where a knee comes up to the belt there is no room for
    // both, and a little of each (a few millimetres in, a little long) shows less than all of either.
    for (let it = 0; it <= times; it++) {
      const push = it === times ? ClothSim.LAST : 1;
      for (let r = pin; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3;
        for (const cp of caps) {
          if (!(cp.group & this.spec.collide)) continue;
          _d.subVectors(cp.b, cp.a);
          const ll = _d.lengthSq();
          let w = ll > 0 ? ((P[i] - cp.a.x) * _d.x + (P[i + 1] - cp.a.y) * _d.y + (P[i + 2] - cp.a.z) * _d.z) / ll : 0;
          w = w < 0 ? 0 : w > 1 ? 1 : w;
          const qx = P[i] - (cp.a.x + _d.x * w), qy = P[i + 1] - (cp.a.y + _d.y * w), qz = P[i + 2] - (cp.a.z + _d.z * w);
          const q2 = qx * qx + qy * qy + qz * qz, rr = cp.r + skin;
          if (q2 < rr * rr && q2 > 1e-10) { const s = (rr / Math.sqrt(q2) - 1) * push; P[i] += qx * s; P[i + 1] += qy * s; P[i + 2] += qz * s; }
        }
        if (P[i + 1] < floorY + skin) P[i + 1] = floorY + skin;
        if (seat && P[i + 1] < seat.y + skin && (P[i] - seat.x) * seat.fx + (P[i + 2] - seat.z) * seat.fz < seat.front) P[i + 1] = seat.y + skin;
      }
      if (it === times) break;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (r + 1 < rows) this.link(i, i + cols, this.lenV[i], r < pin, r + 1 < pin, 1);
        if (c + 1 < cols) this.link(i, i + 1, this.lenU[i], r < pin, r < pin, 0.8);
      }
      for (let r = pin; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3, t = ((pin - 1) * cols + c) * 3;
        // never longer than the cloth from its pinned top
        const dx = P[i] - P[t], dy = P[i + 1] - P[t + 1], dz = P[i + 2] - P[t + 2], d = Math.hypot(dx, dy, dz);
        const max = (this.lenTop[r * cols + c] - this.lenTop[(pin - 1) * cols + c]) * 1.03;
        if (d > max) { const s = max / d; P[i] = P[t] + dx * s; P[i + 1] = P[t + 1] + dy * s; P[i + 2] = P[t + 2] + dz * s; }
      }
    }
  }

  private link(a: number, b: number, rest: number, pa: boolean, pb: boolean, stiff: number) {
    if (pa && pb) return;
    const P = this.pos, i = a * 3, j = b * 3;
    const dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2];
    const d = Math.hypot(dx, dy, dz);
    if (d < 1e-7) return;
    let e = (d - rest) / d;
    e *= e > 0 ? stiff : stiff * 0.35; // cloth resists stretch far more than it resists folding
    const wa = pa ? 0 : pb ? 1 : 0.5, wb = pb ? 0 : pa ? 1 : 0.5;
    P[i] += dx * e * wa; P[i + 1] += dy * e * wa; P[i + 2] += dz * e * wa;
    P[j] -= dx * e * wb; P[j + 1] -= dy * e * wb; P[j + 2] -= dz * e * wb;
  }

  /** Outward normals: down the cloth crossed with along it. */
  normals() {
    const { cols, rows } = this.spec, P = this.pos, N = this.nrm;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const c0 = c > 0 ? c - 1 : c, c1 = c + 1 < cols ? c + 1 : c, r0 = r > 0 ? r - 1 : r, r1 = r + 1 < rows ? r + 1 : r;
      const a = (r * cols + c0) * 3, b = (r * cols + c1) * 3, t = (r0 * cols + c) * 3, u = (r1 * cols + c) * 3;
      _u.set(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]);
      _v.set(P[u] - P[t], P[u + 1] - P[t + 1], P[u + 2] - P[t + 2]);
      _n.crossVectors(_v, _u).normalize();
      const i = (r * cols + c) * 3;
      N[i] = _n.x; N[i + 1] = _n.y; N[i + 2] = _n.z;
    }
  }
}

/** Every patch of one person, stepped on a fixed clock. */
export class ClothSim {
  readonly patches: Patch[] = [];
  readonly caps: Capsule[] = [];
  private acc = 0;
  private started = false;
  static readonly STEP = 1 / 60;
  /** Parts each step is taken in. */
  static PARTS = 2;
  /** How much of the bone's turn and of its travel the cloth is simply given, 0..1. The rest it has to be pulled through. */
  static CARRY_TURN = 0.85; static CARRY_MOVE = 0.25;
  /** How far the last pass moves cloth out of the body, 0..1. */
  static LAST = 0.5;
  /** Passes of length and body in each part-step. */
  static PASSES = 4;
  /** This person's own: fewer for a face in the crowd. */
  parts = ClothSim.PARTS; passes = ClothSim.PASSES;
  private capNow = new Float32Array(0); private cap0 = new Float32Array(0);
  /** What this person sits on now, in the world; null when on their feet. */
  seat: Seat | null = null;

  add(spec: PatchSpec, boneRestPos: Vector3, boneRestQ: Quaternion): Patch {
    const p = new Patch(spec, boneRestPos, boneRestQ);
    this.patches.push(p);
    return p;
  }

  /**
   * Advance by dt. frameOf gives each patch's bone in the world now; the caller has already moved the capsules.
   * Returns the number of steps taken.
   */
  update(dt: number, frameOf: (bone: number) => Frame, wind: Vector3, floorY: number, reset = false): number {
    for (const p of this.patches) { p.setGoals(frameOf(p.spec.bone), frameOf); p.seat = this.seat; }
    const C = this.caps;
    if (this.capNow.length !== C.length * 6) { this.capNow = new Float32Array(C.length * 6); this.cap0 = new Float32Array(C.length * 6); reset = true; }
    const now = this.capNow, was = this.cap0;
    for (let i = 0; i < C.length; i++) { const c = C[i]; now.set([c.a.x, c.a.y, c.a.z, c.b.x, c.b.y, c.b.z], i * 6); }
    if (!this.started || reset) {
      // set down in its cut, then let out of whatever the body is doing under it
      for (const p of this.patches) { p.reset(); p.relax(C, floorY, 8); p.prev.set(p.pos); p.normals(); }
      was.set(now);
      this.started = true; this.acc = 0;
      return 0;
    }
    this.acc = Math.min(this.acc + dt, ClothSim.STEP * 3);
    let n = 0;
    while (this.acc >= ClothSim.STEP - 1e-6) { this.acc -= ClothSim.STEP; n++; }
    if (!n) return 0;
    // Each 1/60 s is taken in parts, with the bones and the body's capsules moved a part of the way each time:
    // a leg at a sprint crosses its own width in 1/60 s, and would pass through cloth that only looked once.
    const parts = n * this.parts, h = ClothSim.STEP / this.parts;
    for (let j = 1; j <= parts; j++) {
      const u = j / parts;
      for (let i = 0; i < C.length; i++) {
        const c = C[i], k = i * 6;
        c.a.set(was[k] + (now[k] - was[k]) * u, was[k + 1] + (now[k + 1] - was[k + 1]) * u, was[k + 2] + (now[k + 2] - was[k + 2]) * u);
        c.b.set(was[k + 3] + (now[k + 3] - was[k + 3]) * u, was[k + 4] + (now[k + 4] - was[k + 4]) * u, was[k + 5] + (now[k + 5] - was[k + 5]) * u);
      }
      for (const p of this.patches) {
        let dy = p.yaw - p.yaw0; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI;
        const m = ClothSim.CARRY_MOVE / parts;
        p.carry((dy * ClothSim.CARRY_TURN) / parts, (p.at.x - p.at0.x) * m, (p.at.y - p.at0.y) * m, (p.at.z - p.at0.z) * m);
        p.step(h, wind, C, floorY, u, this.passes);
      }
    }
    for (const p of this.patches) p.taken();
    was.set(now);
    return n;
  }
}
