// The standard skeleton every person shares: names, parents and a rest pose
// measured from the body numbers. Pure maths; the three.js Bones are made from
// this in hero.ts.
//
// Space: metres, Y up, the person faces +Z, their LEFT is +X, feet on y = 0.
// Trunk and face bones keep world-aligned rest frames. Limb, hand, finger and
// foot bones have +Y along the bone and +Z toward the side the joint bends out
// (elbow back, knee front, back of the hand, top of the foot).
import { Quaternion, Vector3, Matrix4 } from 'three/webgpu';
import type { BodyParams } from './params';
import { ss } from './rng';

export type Side = 'L' | 'R';
const FINGERS = ['th', 'ix', 'mi', 'ri', 'pi'] as const;

export interface Rig {
  names: string[];
  id: Record<string, number>;
  parent: number[];
  /** Rest pose in person space. */
  restPos: Vector3[];
  restQ: Quaternion[];
  /** Rest pose relative to the parent bone. */
  localPos: Vector3[];
  localQ: Quaternion[];
  /** Named measures the mesh builders read. */
  m: Measures;
  fullFingers: boolean;
  /** Bone id of finger f (0 thumb .. 4 little), joint k (0..2), or the mitt bone standing in. */
  finger(side: Side, f: number, k: number): number;
}

export interface Measures {
  H: number; sole: number; hk: number; hand: number;
  ankleY: number; kneeY: number; hipY: number; hipsY: number; shY: number; neckY: number; headY: number;
  sw: number; hw: number; upper: number; fore: number; thigh: number; shin: number; foot: number;
}

/** Rotation whose +Y is y and whose +Z is zHint made square to it. */
export function basis(y: Vector3, zHint: Vector3, out = new Quaternion()): Quaternion {
  const Y = _a.copy(y).normalize();
  const Z = _b.copy(zHint).addScaledVector(Y, -Y.dot(zHint));
  if (Z.lengthSq() < 1e-10) { Z.set(1, 0, 0); if (Math.abs(Y.x) > 0.9) Z.set(0, 0, 1); Z.addScaledVector(Y, -Y.dot(Z)); }
  Z.normalize();
  const X = _c.crossVectors(Y, Z);
  return out.setFromRotationMatrix(_m.makeBasis(X, Y, Z));
}
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _m = new Matrix4();

/** Knuckle layout of a left hand in hand space (thumb +X, fingers +Y, back of hand +Z), for a 0.189 m hand. */
export const HAND = {
  knuckle: [[0.036, 0.024, -0.012], [0.029, 0.098, 0.002], [0.0085, 0.104, 0.004], [-0.0115, 0.099, 0.002], [-0.03, 0.089, -0.002]],
  dir: [[0.68, 0.62, -0.38], [0.07, 1, 0], [0.01, 1, 0], [-0.05, 1, 0], [-0.12, 1, 0]],
  len: [[0.042, 0.031, 0.027], [0.041, 0.024, 0.021], [0.045, 0.028, 0.022], [0.042, 0.026, 0.021], [0.033, 0.019, 0.019]],
  rad: [0.0105, 0.0088, 0.009, 0.0085, 0.0075],
};

/** All five digits have their own rest geometry, even if several share the
 * same curling bones on a resident. */
export function fingerRest(f: number, sx: number, hs: number, wrist: Vector3, hand: Quaternion) {
  const world = (v: number[]) => new Vector3(v[0] * sx, v[1], v[2]).applyQuaternion(hand);
  const pos = world(HAND.knuckle[f]).multiplyScalar(hs).add(wrist);
  const d = world(HAND.dir[f]).normalize();
  const q = basis(d, world(f === 0 ? [0.7, 0, 0.7] : [0, 0, 1]));
  return { pos, q, d };
}

export function buildRig(p: BodyParams, sole = 0, fullFingers = true): Rig {
  const H = p.height, s = H / 1.75;
  const k = 1 + 0.035 * p.legRatio;
  const hk = p.headScale * (0.35 + 0.65 * s);
  const ankleY = 0.04 * H + sole, kneeY = ankleY + 0.246 * H * k, hipY = kneeY + 0.245 * H * k;
  const hipsY = hipY + 0.035 * H, /* (a relaxed shoulder hangs a little below where the collarbone holds it) */ shY = (0.8 + (p.neck ?? 0) - (p.square ? 0 : 0.004)) * H + sole, T = shY - hipsY;
  const neckY = (0.847 + 0.6 * (p.neck ?? 0)) * H + sole, headY = H + sole - 0.166 * hk;
  // shoulders: narrower on women, on the young and on the old; build and muscle widen them, but strength lies in the arm and the chest more than in the bones: a strong man of two metres is some 70 cm wide in his coat
  const young = ss(19, 11, p.age), aged = ss(60, 82, p.age);
  const sw = (p.shoulders ?? 1) * H * (0.106 + 0.008 * Math.min(0.6, p.muscle) + 0.003 * Math.max(0, p.muscle - 0.6) - 0.009 * p.sex + 0.007 * p.build - 0.008 * young - 0.005 * aged);
  const hw = H * (0.05 + 0.004 * p.sex);
  const upper = 0.186 * H, fore = 0.146 * H, hand = 0.108 * H * (p.hands ?? 1);
  const m: Measures = { H, sole, hk, hand, ankleY, kneeY, hipY, hipsY, shY, neckY, headY, sw, hw, upper, fore,
    thigh: hipY - kneeY, shin: kneeY - ankleY, foot: 0.152 * H };

  const names: string[] = [], parent: number[] = [], restPos: Vector3[] = [], restQ: Quaternion[] = [];
  const id: Record<string, number> = {};
  const add = (name: string, par: string | null, pos: Vector3, q?: Quaternion) => {
    id[name] = names.length; names.push(name); parent.push(par === null ? -1 : id[par]);
    restPos.push(pos.clone()); restQ.push(q ? q.clone() : new Quaternion());
    return pos;
  };
  const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

  add('hips', null, V(0, hipsY, 0));
  add('spine', 'hips', V(0, hipsY + 0.25 * T, 0.004 * s));
  add('chest', 'spine', V(0, hipsY + 0.58 * T, -0.006 * s));
  add('neck', 'chest', V(0, neckY, -0.022 * s));
  add('head', 'neck', V(0, headY, 0));
  add('jaw', 'head', V(0, headY + 0.012 * hk, 0.012 * hk));
  for (const [sd, sx] of [['L', 1], ['R', -1]] as const) {
    const eye = V(sx * (0.0315 + 0.0018 * p.face.eyeSpace) * hk, headY + 0.052 * hk, 0.0775 * hk);
    add('eye' + sd, 'head', eye);
    add('lid' + sd, 'head', eye);
  }
  for (const [sd, sx] of [['L', 1], ['R', -1]] as const) {
    const sh = V(sx * sw, shY, -0.012 * s);
    const dA = V(sx * 0.7071, -0.7071, 0), dF = V(sx * 0.7071, -0.7071, 0.1).normalize();
    const el = sh.clone().addScaledVector(dA, upper), wr = el.clone().addScaledVector(dF, fore);
    const back = V(0, 0, -1);
    add('clav' + sd, 'chest', V(sx * 0.022 * s, shY + 0.012 * H, 0.045 * s));
    add('arm' + sd, 'clav' + sd, sh, basis(dA, back));
    add('fore' + sd, 'arm' + sd, el, basis(dF, back));
    add('twist' + sd, 'fore' + sd, el.clone().lerp(wr, 0.55), basis(dF, back));
    const hq = basis(dF, V(sx, 1, 0));
    add('hand' + sd, 'fore' + sd, wr, hq);
    const hs = hand / 0.189;
    for (let f = 0; f < 5; f++) {
      if (!fullFingers && f !== 0 && f !== 2) continue;
      const nk = fullFingers ? 3 : 2;
      const digit = fingerRest(f, sx, hs, wr, hq), { q, d } = digit;
      let pos = digit.pos;
      for (let j = 0; j < nk; j++) {
        add(FINGERS[f] + sd + (j + 1), j === 0 ? 'hand' + sd : FINGERS[f] + sd + j, pos, q);
        pos = pos.clone().addScaledVector(d, HAND.len[f][j] * hs);
      }
    }
  }
  for (const [sd, sx] of [['L', 1], ['R', -1]] as const) {
    const hip = V(sx * hw, hipY, 0), knee = V(sx * hw * 0.9, kneeY, 0.012 * s), ank = V(sx * hw * 0.84, ankleY, -0.012 * s);
    const yaw = sx * 0.12;
    const fwd = V(Math.sin(yaw), 0, Math.cos(yaw));
    const ball = ank.clone().addScaledVector(fwd, 0.125 * s); ball.y = sole + 0.018 * s;
    const front = V(0, 0, 1), up = V(0, 1, 0);
    add('thigh' + sd, 'hips', hip, basis(knee.clone().sub(hip), front));
    add('shin' + sd, 'thigh' + sd, knee, basis(ank.clone().sub(knee), front));
    add('foot' + sd, 'shin' + sd, ank, basis(ball.clone().sub(ank), up));
    add('toe' + sd, 'foot' + sd, ball, basis(fwd, up));
  }

  const localPos: Vector3[] = [], localQ: Quaternion[] = [];
  for (let i = 0; i < names.length; i++) {
    const par = parent[i];
    if (par < 0) { localPos.push(restPos[i].clone()); localQ.push(restQ[i].clone()); continue; }
    const pi = restQ[par].clone().invert();
    localPos.push(restPos[i].clone().sub(restPos[par]).applyQuaternion(pi));
    localQ.push(pi.multiply(restQ[i]));
  }
  // The bends are contiguous from each thumb. Address them directly during
  // every pose. The mitt shares two bends between the four long fingers.
  const left = id.thL1, right = id.thR1;
  const finger = (side: Side, f: number, k: number) => {
    const first = side === 'L' ? left : right;
    return fullFingers ? first + f * 3 + k : first + (f === 0 ? 0 : 2) + Math.min(k, 1);
  };
  return { names, id, parent, restPos, restQ, localPos, localQ, m, fullFingers, finger };
}

/** A fixed attachment on a bone: where things are held or fired from. */
export interface SocketSpec { bone: string; pos: Vector3; q: Quaternion }

/**
 * Sockets in bone space.
 * - gripR / gripL: a held handle. +Y runs up the blade (out of the thumb side of the fist), +Z is the cutting edge (knuckles).
 * - hook: the wrist launcher on the left forearm; +Y is the line's direction.
 * - sheath: the scabbard mouth at the hip; +Y points down the scabbard.
 * - back: between the shoulder blades, +Z away from the body (umbrella, long weapons).
 * - head: top of the skull, world axes.
 */
export function sockets(rig: Rig, sheathSide: Side = 'R'): Record<string, SocketSpec> {
  const out: Record<string, SocketSpec> = {};
  const put = (name: string, bone: string, wp: Vector3, wq: Quaternion) => {
    const b = rig.id[bone], inv = rig.restQ[b].clone().invert();
    out[name] = { bone, pos: wp.clone().sub(rig.restPos[b]).applyQuaternion(inv), q: inv.multiply(wq) };
  };
  const hs = rig.m.hand / 0.189, s = rig.m.H / 1.75;
  for (const [sd, sx] of [['L', 1], ['R', -1]] as const) {
    const h = rig.id['hand' + sd], hq = rig.restQ[h];
    const c = new Vector3(0.004 * sx, 0.078, -0.03).multiplyScalar(hs).applyQuaternion(hq).add(rig.restPos[h]);
    const blade = new Vector3(sx, 0.3, 0).normalize().applyQuaternion(hq);
    const edge = new Vector3(0, 1, 0).applyQuaternion(hq);
    put('grip' + sd, 'hand' + sd, c, basis(blade, edge));
  }
  const tw = rig.id.twistL, fq = rig.restQ[tw];
  put('hook', 'twistL', rig.restPos[tw].clone().add(new Vector3(0.036 * s, 0.03 * s, 0.01 * s).applyQuaternion(rig.restQ[rig.id.handL]).multiplyScalar(1)),
    basis(new Vector3(0, 1, 0).applyQuaternion(fq), new Vector3(1, 1, 0)));
  const sx = sheathSide === 'L' ? 1 : -1;
  put('sheath', 'hips', new Vector3(sx * 0.2 * s, rig.m.hipsY + 0.07 * s, -0.01 * s),
    basis(new Vector3(sx * 0.1, -0.86, -0.5), new Vector3(sx, 0, 0)));
  put('back', 'chest', new Vector3(0, rig.m.shY - 0.08 * s, -0.16 * s), new Quaternion());
  put('head', 'head', new Vector3(0, rig.m.H + rig.m.sole, 0), new Quaternion());
  return out;
}
