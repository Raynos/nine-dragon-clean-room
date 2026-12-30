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
  /** A skirt closed all round and longer than the knee: seated, it goes round both legs (Patch.lap). */
  lap?: Lap;
}
/** `legs`: hip, knee and ankle of each side; `thick`: their half thickness there, cloth and all; `a`: a column's way round, 0 in front; `down`: how far below the belt a row is;
 * `in`: how far a column lies under the one over it; `wide`: how much wider than the legs the hem falls. All in metres */
export interface Lap { legs: readonly (readonly [number, number, number])[]; thick: readonly [number, number, number]; a: Float32Array; down: number[]; in: Float32Array; wide: number; s: number }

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

/** a limb as Patch.relax wants it: its end, its way, that squared, its thickness, and the box round it */
const CAP = 14; let C = new Float64Array(CAP * 32);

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

  /** 0 on their feet, 1 seated: how far a closed skirt has gone over to its lap */ private laps = 0;
  /**
   * Seated in a long closed skirt: it goes round both legs, over the lap, round the knees and down to the floor. The way is along the legs, so many metres
   * of cloth to so many of leg, and each row is a ring across it. Hung from the belt instead, it catches on the thighs and tears open between them.
   */
  private lap(lap: Lap, f: Frame, frameOf: (bone: number) => Frame): void {
    const { cols, rows } = this.spec, G = this.goal, L = this.local, { s, thick } = lap, mid: Vector3[] = [], half: number[] = [], k0 = this.laps * this.laps * (3 - 2 * this.laps), side = _u.set(1, 0, 0).applyQuaternion(_qy).clone();
    for (let j = 0; j < 3; j++) { const l = frameOf(lap.legs[0][j]).pos.clone(), r = frameOf(lap.legs[1][j]).pos; half[j] = Math.abs(_v.subVectors(l, r).dot(side)) / 2 + thick[j]; mid[j] = l.add(r).multiplyScalar(0.5); }
    const way = [mid[1].clone().sub(mid[0]), mid[2].clone().sub(mid[1])], long = way.map((w) => w.length()), ahead = way.map((w, j) => { w.divideScalar(long[j] || 1); return new Vector3().crossVectors(w, side).normalize(); });
    for (let r = 0; r < rows; r++) {
      const d = lap.down[r] - 0.1 * s, bend = 0.09 * s, u = Math.min(1, Math.max(0, d / long[0])), v = Math.max(0, d - long[0] - bend) / long[1], turn = Math.min(1, Math.max(0, (d - long[0] + bend) / (2.4 * bend))), k = turn * turn * (3 - 2 * turn);
      _n.copy(ahead[0]).lerp(ahead[1], k).normalize(); _d.copy(mid[0]).addScaledVector(way[0], u * long[0]).addScaledVector(way[1], v * long[1]);
      const thin = v > 0 ? thick[1] + (thick[2] - thick[1]) * Math.min(1, v) : thick[0] + (thick[1] - thick[0]) * u, flares = lap.wide * Math.min(1, v) ** 1.3;
      const wide = (v > 0 ? half[1] + (half[2] - half[1]) * Math.min(1, v) : half[0] + (half[1] - half[0]) * u) + 0.01 * s + flares, deep = thin - 0.006 * s + flares * 0.6, on = Math.min(1, Math.max(0, (lap.down[r] - 0.07 * s) / (0.17 * s))), w = k0 * on * on * (3 - 2 * on);
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3, sn = Math.sin(lap.a[c]), cs = Math.cos(lap.a[c]), x = Math.sign(sn) * Math.abs(sn) ** 0.75 * (wide - lap.in[c]), z = Math.sign(cs) * Math.abs(cs) ** 0.75 * (deep - lap.in[c] + (1 - u) * (cs < 0 ? 0.035 : 0.012) * s); /* (fuller by the hip, and most behind) */
        // (near the belt it keeps to the pelvis, which leans back as they sit)
        _l.set(L[i], L[i + 1], L[i + 2]).applyQuaternion(f.q).add(f.pos); const near = k0 * (1 - on);
        for (const [q, a] of ['x', 'y', 'z'].entries() as IterableIterator<[number, 'x' | 'y' | 'z']>) { const to = _d[a] + side[a] * x + _n[a] * z; G[i + q] += (to - G[i + q]) * w; G[i + q] += (_l[a] - G[i + q]) * near * 0.5; }
      }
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
    if (this.spec.lap && frameOf) { this.laps = Math.min(1, Math.max(0, this.laps + (this.seat ? 0.05 : -0.05))); if (this.laps > 0) this.lap(this.spec.lap, f, frameOf); }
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
  step(dt: number, wind: Vector3, caps: Capsule[], floorY: number, u = 1, passes = ClothSim.PASSES, slip = 0, flutter = 0) {
    const { cols, rows, hold, reach, skin, drag } = this.spec, pin = this.spec.pinRows ?? 1;
    const P = this.pos, O = this.prev, G = this.gs, G0 = this.goal0, G1 = this.goal, N = this.nrm;
    for (let i = 0; i < this.n * 3; i++) G[i] = G0[i] + (G1[i] - G0[i]) * u;
    const part = dt / ClothSim.STEP, keep = Math.pow(0.985, part), far = 0.25 * part;
    // At flying speed the wide, free end of the scarf fills. Pressure
    // scales with speed squared. Limit it when he closes into a dive.
    const tail = slip > 0 && this.spec.name === 'scarf', pressure = tail ? Math.min(1, slip / 4) : 0;
    const g = -9.8 * dt * dt, gain = Math.min(1, drag * dt * (1 + Math.min(slip, 8) * (tail ? .4 : .048)));
    const along = .25 + .21 * pressure;
    const ahead = this.spec.ahead, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    for (let r = 0; r < rows; r++) {
      // (over a lap there is nowhere to swing)
      const w = pressure * r / (rows - 1);
      const k = slip && !tail ? gain * (.23 + .8 * r / (rows - 1)) : gain;
      const lies = this.laps, h = 1 - Math.pow(1 - Math.max(hold[r] * (1 - .73 * w), 0.3 * lies), part);
      const far0 = reach[r] + (Math.min(reach[r], 0.04) - reach[r]) * lies;
      // The cloth can lift away from its resting cut when the shoulders
      // shed a wake. The links to the collar still set its true length.
      const free = far0 * w * w * (1 - lies);
      // The wake shed by the shoulder travels down the tail. Push
      // across the warp, leaving the length and body constraints intact.
      const gust = w ? w * Math.sin(flutter - r * 4.6 / (rows - 1)) * dt * (.52 + .24 * slip) : 0;
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3;
        if (r < pin) { O[i] = P[i]; O[i + 1] = P[i + 1]; O[i + 2] = P[i + 2]; P[i] = G[i]; P[i + 1] = G[i + 1]; P[i + 2] = G[i + 2]; continue; }
        let vx = P[i] - O[i], vy = P[i + 1] - O[i + 1], vz = P[i + 2] - O[i + 2];
        // air: the cloth is dragged toward the wind, mostly across its face
        const rx = wind.x * dt - vx + fz * gust, ry = wind.y * dt - vy, rz = wind.z * dt - vz - fx * gust;
        const dn = rx * N[i] + ry * N[i + 1] + rz * N[i + 2];
        vx += (rx * along + N[i] * dn * (1 - along)) * k; vy += (ry * along + N[i + 1] * dn * (1 - along)) * k; vz += (rz * along + N[i + 2] * dn * (1 - along)) * k;
        O[i] = P[i]; O[i + 1] = P[i + 1]; O[i + 2] = P[i + 2];
        P[i] += vx * keep + (G[i] - P[i]) * h; P[i + 1] += vy * keep + g + (G[i + 1] - P[i + 1]) * h; P[i + 2] += vz * keep + (G[i + 2] - P[i + 2]) * h;
        // The resistance to folding back grows quadratically, leaving
        // the wind room to move the tip. Scale the impulse with dt².
        const dx = P[i] - G[i], dy = P[i + 1] - G[i + 1], dz = P[i + 2] - G[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > far0) {
          const excess = d - far0;
          const give = free > 0 ? Math.min(.58 * free, excess / (1 + .46 * part * part * excess / free)) : 0;
          const s = (far0 + give) / d;
          P[i] = G[i] + dx * s; P[i + 1] = G[i + 1] + dy * s; P[i + 2] = G[i + 2] + dz * s;
        }
        if (ahead) { const f = (P[i] - G[i]) * fx + (P[i + 2] - G[i + 2]) * fz - ahead[r]; if (f > 0) { P[i] -= fx * f; P[i + 2] -= fz * f; } }
      }
    }
    this.relax(caps, floorY, passes, slip > 0);
    for (let i = pin * cols * 3; i < this.n * 3; i += 3) {
      // a particle that still moved too far this step has lost its speed
      const dx = P[i] - O[i], dy = P[i + 1] - O[i + 1], dz = P[i + 2] - O[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > far) { const s = far / d; O[i] = P[i] - dx * s; O[i + 1] = P[i + 1] - dy * s; O[i + 2] = P[i + 2] - dz * s; }
    }
    this.normals();
  }

  /** Length, then the body, a few times over: a knee under the cloth lifts it, and the cloth gives by sliding, not by stretching. */
  relax(caps: Capsule[], floorY: number, times: number, flying = false) {
    const { cols, rows } = this.spec, pin = this.spec.pinRows ?? 1, P = this.pos, seat = this.seat, skin = this.spec.skin - 0.008 * this.laps; /* (a lap lies on the leg itself, or the hands on it sink in) */
    // The limbs it can touch, worked out once for all points and passes: this is the innermost loop of everybody who wears cloth.
    const end = this.n * 3; let many = 0;
    for (const { a, b, r, group } of caps) {
      if (!(group & this.spec.collide)) continue;
      if (many + CAP > C.length) { const more = new Float64Array(C.length * 2); more.set(C); C = more; }
      const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, rr = r + skin, far = Math.abs(rr);
      C[many] = a.x; C[many + 1] = a.y; C[many + 2] = a.z; C[many + 3] = x; C[many + 4] = y; C[many + 5] = z; C[many + 6] = x * x + y * y + z * z; C[many + 7] = rr;
      C[many + 8] = Math.min(a.x, b.x) - far; C[many + 9] = Math.max(a.x, b.x) + far; C[many + 10] = Math.min(a.y, b.y) - far; C[many + 11] = Math.max(a.y, b.y) + far; C[many + 12] = Math.min(a.z, b.z) - far; C[many + 13] = Math.max(a.z, b.z) + far;
      many += CAP;
    }
    // The body has the last word, but only half of it: where a knee comes up to the belt there is no room for
    // both, and a little of each (a few millimetres in, a little long) shows less than all of either.
    for (let it = 0; it <= times; it++) {
      const push = it === times ? ClothSim.LAST : 1;
      for (let i = pin * cols * 3; i < end; i += 3) {
        if (flying && it === times) {
          // A crease can hide a stretched link even if the total length
          // is sound. Take up any slack from the waistband down.
          const t = i - cols * 3, l = this.lenV[t / 3] * 1.08;
          const x = P[i] - P[t], y = P[i+1] - P[t+1], z = P[i+2] - P[t+2], d2 = x*x + y*y + z*z;
          if (d2 > l*l) {
            const f = l / Math.sqrt(d2);
            P[i] = P[t] + x*f; P[i+1] = P[t+1] + y*f; P[i+2] = P[t+2] + z*f;
          }
        }
        // Moving along the limb changes the closest point on it. Recheck
        // only where a taut fold bridges a pair of moving capsules.
        for (let pass = 0, count = 1; pass < count; pass++) for (let k = 0; k < many; k += CAP) {
          const x = P[i], y = P[i + 1], z = P[i + 2];
          // (outside the box round the capsule it is out of its reach)
          if (y < C[k + 10] || y > C[k + 11] || x < C[k + 8] || x > C[k + 9] || z < C[k + 12] || z > C[k + 13]) continue;
          const ax = C[k], ay = C[k + 1], az = C[k + 2], bx = C[k + 3], by = C[k + 4], bz = C[k + 5], ll = C[k + 6], rr = C[k + 7];
          let w = ll > 0 ? ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / ll : 0;
          w = w < 0 ? 0 : w > 1 ? 1 : w;
          const qx = x - (ax + bx * w), qy = y - (ay + by * w), qz = z - (az + bz * w), q2 = qx * qx + qy * qy + qz * qz;
          if (q2 < rr * rr && q2 > 1e-10) {
            const s = (rr / Math.sqrt(q2) - 1) * push;
            P[i] += qx * s; P[i + 1] += qy * s; P[i + 2] += qz * s;
            if (flying) {
              if (it === times && pass < 2 && q2 < (rr - .008) ** 2) count = pass + 2;
              const seam = (pin - 1) * cols * 3 + i % (cols * 3);
              this.slide(i, seam, (this.lenTop[i / 3] - this.lenTop[seam / 3]) * 1.04, x - qx, y - qy, z - qz, rr);
              const prev = i - cols * 3;
              if (prev > seam) this.slide(i, prev, this.lenV[prev / 3] * 1.12, x - qx, y - qy, z - qz, rr);
            }
          }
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
        const dx = P[i] - P[t], dy = P[i + 1] - P[t + 1], dz = P[i + 2] - P[t + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const max = (this.lenTop[r * cols + c] - this.lenTop[(pin - 1) * cols + c]) * 1.03;
        if (d > max) { const s = max / d; P[i] = P[t] + dx * s; P[i + 1] = P[t + 1] + dy * s; P[i + 2] = P[t + 2] + dz * s; }
      }
    }
  }

  // A leg swings hard into the coat on catching air. If pushing along
  // the limb normal would stretch the cloth, slide around it to the
  // intersection of the limb and the sphere tethered at the seam.
  private slide(i: number, t: number, l: number, x: number, y: number, z: number, r: number) {
    const P = this.pos;
    const dx = P[i] - P[t], dy = P[i + 1] - P[t + 1], dz = P[i + 2] - P[t + 2], d2 = dx*dx + dy*dy + dz*dz;
    if (d2 <= l*l) return;
    const ax = x - P[t], ay = y - P[t + 1], az = z - P[t + 2], a2 = ax*ax + ay*ay + az*az;
    if (a2 < 1e-8) return;
    const k = (l*l + a2 - r*r) / (2 * a2), q = (dx*ax + dy*ay + dz*az) / a2;
    const f = l / Math.sqrt(d2);
    if (f*q <= k) { P[i] = P[t] + dx*f; P[i+1] = P[t+1] + dy*f; P[i+2] = P[t+2] + dz*f; return; }
    const across = Math.sqrt(Math.max(0, l*l - k*k*a2) / Math.max(1e-8, d2 - q*q*a2));
    if (!across) return;
    P[i] = P[t] + k*ax + (dx - q*ax)*across;
    P[i+1] = P[t+1] + k*ay + (dy - q*ay)*across;
    P[i+2] = P[t+2] + k*az + (dz - q*az)*across;
  }

  private link(a: number, b: number, rest: number, pa: boolean, pb: boolean, stiff: number) {
    if (pa && pb) return;
    const P = this.pos, i = a * 3, j = b * 3;
    const dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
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
  flying = false;
  private flutter = 0;
  private readonly flow = new Vector3();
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
    for (const p of this.patches) { p.seat = this.seat; p.setGoals(frameOf(p.spec.bone), frameOf); }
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
    let air = wind, slip = 0;
    const carry = this.flying ? 1 : ClothSim.CARRY_MOVE;
    if (this.flying && this.patches.length) {
      // carry() adds some of the wearer's velocity to both Verlet
      // samples. The relative flow sees that same moving frame.
      const p = this.patches[0], vel = this.flow.subVectors(p.at, p.at0).multiplyScalar(1 / (n * ClothSim.STEP));
      // Shielded by the body in free fall. Cap the flow through the
      // folds, not the translation. Even a 32 m/s dive should never
      // exceed the solver's 15 m/s limit in the frame of the cloth.
      const speed = vel.distanceTo(wind), k = speed > 14 ? 14 / speed : 1;
      slip = speed * k;
      air = vel.multiplyScalar(1 - carry - k).addScaledVector(wind, k);
    }
    for (let j = 1; j <= parts; j++) {
      const u = j / parts;
      if (slip) this.flutter += h * (9 + 1.62 * slip);
      for (let i = 0; i < C.length; i++) {
        const c = C[i], k = i * 6;
        c.a.set(was[k] + (now[k] - was[k]) * u, was[k + 1] + (now[k + 1] - was[k + 1]) * u, was[k + 2] + (now[k + 2] - was[k + 2]) * u);
        c.b.set(was[k + 3] + (now[k + 3] - was[k + 3]) * u, was[k + 4] + (now[k + 4] - was[k + 4]) * u, was[k + 5] + (now[k + 5] - was[k + 5]) * u);
      }
      for (const p of this.patches) {
        let dy = p.yaw - p.yaw0; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI;
        const m = carry / parts;
        p.carry((dy * ClothSim.CARRY_TURN) / parts, (p.at.x - p.at0.x) * m, (p.at.y - p.at0.y) * m, (p.at.z - p.at0.z) * m);
        p.step(h, air, C, floorY, u, this.passes, slip, this.flutter);
      }
    }
    for (const p of this.patches) p.taken();
    was.set(now);
    return n;
  }
}
