// The parametric body: trunk, limbs and hands as lofted rings measured from
// the skeleton, plus the shape and weight functions clothes are cut from.
import { Quaternion, Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin, type Ring } from './geo';
import { ss, spl, lerp, clamp } from './rng';
import { fingerRest, HAND, type Rig, type Side } from './skeleton';
import type { BodyParams } from './params';

export interface TorsoSection { cz: number; w: number; f: number; b: number; n: number }

export interface Body {
  rig: Rig; p: BodyParams; q: number; s: number;
  skinTone: [number, number, number];
  /** Trunk section at height y in the rest pose. */
  torso(y: number): TorsoSection;
  /** Bone weights for a point on or near the trunk. */
  torsoSkin(p: Vector3, out: Skin): void;
  /** Ring on a limb at station st: 0 root joint, 1 middle joint, 2 end joint. grow adds to the radius. */
  limbRing(kind: 'arm' | 'leg', side: Side, st: number, grow?: number): Ring;
  limbSkin(kind: 'arm' | 'leg', side: Side, st: number, out: Skin): void;
  /** Bare limb radius at a station. */
  limbRadius(kind: 'arm' | 'leg', st: number): number;
  crotchY: number; waistY: number; chestY: number;
}

const SX = { L: 1, R: -1 } as const;
const _q = new Quaternion(), _v = new Vector3();
/** The outside of an arm: narrow at the joint, round over the muscle, fullest two fifths down, and falling in from there to the elbow. Share of the arm's width at a station */
const SWELLS = 0.45;
export const swell = (t: number): number => (1 - 0.09 * (1 - ss(1, 1.5, t))) * (t >= SWELLS ? 1 - 0.36 * ss(0.48, 0.95, t) * (1 - ss(1.05, 1.5, t)) : Math.sqrt(1 - ((SWELLS - Math.max(-0.1, t)) / (SWELLS + 0.1)) ** 2));

/** Skin albedo from the tone number, linear RGB. */
/** what the skin of the dead comes to (params.ts, `pallor`) */
export const PALLOR = [0.3, 0.4, 0.36];
export function skinColor(tone: number): [number, number, number] {
  const a = [0.62, 0.43, 0.32], b = [0.4, 0.245, 0.155], c = [0.17, 0.097, 0.063];
  const t = clamp(tone, 0, 1);
  const m = (i: number) => (t < 0.5 ? lerp(a[i], b[i], t * 2) : lerp(b[i], c[i], t * 2 - 1));
  return [m(0), m(1), m(2)];
}

/** `falls`: his shoulders fall and are round, and the arm swells below them. The courier's only a little (0 not at all .. 1): his coat has its own cut */
export function makeBody(rig: Rig, p: BodyParams, q: number, falls = 1): Body {
  const M = rig.m, s = M.H / 1.75, id = rig.id;
  const T = M.shY - M.hipsY;
  // a child is slight and an old body has lost its chest: build alone does not say that
  const young = ss(19, 11, p.age), aged = ss(60, 82, p.age);
  const gb = (1 + 0.2 * p.build) * (1 - 0.1 * young - 0.05 * aged), gm = (0.96 + 0.08 * p.muscle) * (1 - 0.06 * young - 0.07 * aged);
  const belly = Math.max(0, p.build) * 0.05 * s + Math.max(0, p.age - 45) * 0.0004 * s + (p.belly ?? 0) * s;
  const crotchY = M.hipY - 0.105 * s, waistY = M.hipsY + 0.27 * T + (p.waist ?? 0), chestY = M.hipsY + 0.72 * T;
  const fem = p.sex;
  // [y, halfWidth, front, back, centreZ, power]
  const st: number[][] = [
    [crotchY, 0.05, 0.05, 0.06, 0, 2],
    [M.hipY - 0.02 * s, (0.17 + 0.012 * fem) * gb, 0.095 * gb, 0.122 * gb, -0.004, 2.3],
    [M.hipY + 0.11 * s, (0.156 + 0.008 * fem) * gb, 0.104 * gb + belly * 0.6, 0.1 * gb, 0, 2.3],
    [waistY, (0.138 - 0.012 * fem) * (1 + 0.3 * p.build) + 0.4 * (p.belly ?? 0), 0.1 * gb + belly, 0.086 * gb, 0.006, 2.2],
    [M.hipsY + 0.5 * T, 0.152 * gb * gm, 0.108 * gb + belly * 0.5, 0.098 * gb, 0.002, 2.3],
    [chestY, 0.168 * gb * gm, (0.116 + 0.016 * fem) * gb * gm, 0.108 * gb, -0.004, 2.5],
    [M.hipsY + 0.9 * T, 0.168 * gb * gm, 0.11 * gb * gm, 0.112 * gb, -0.008, 2.5],
    [M.shY + 0.03 * s, 0.125 * gm, 0.082 * gb, 0.096 * gb, -0.014, 2.3],
    [M.neckY, 0.066 * gm, 0.06, 0.06, -0.018, 2],
  ];
  for (const r of st) { r[1] *= s; r[2] *= s; r[3] *= s; r[4] *= s; }
  const col = (k: number) => st.map((r) => [r[0], r[k]] as const);
  const kw = col(1), kf = col(2), kb = col(3), kc = col(4), kn = col(5);
  const torso = (y: number): TorsoSection => ({ w: spl(kw, y), f: spl(kf, y), b: spl(kb, y), cz: spl(kc, y), n: spl(kn, y) });

  const spineY = rig.restPos[id.spine].y, chestJ = rig.restPos[id.chest].y;
  const torsoSkin = (v: Vector3, o: Skin) => {
    const y = v.y, ax = Math.abs(v.x), sd: Side = v.x >= 0 ? 'L' : 'R';
    const a = ss(spineY - 0.07 * s, spineY + 0.07 * s, y), b = ss(chestJ - 0.08 * s, chestJ + 0.08 * s, y);
    const c = ss(M.neckY - 0.035 * s, M.neckY + 0.04 * s, y), d = ss(M.headY - 0.05 * s, M.headY + 0.012 * s, y);
    o.add(id.hips, 1 - a).add(id.spine, a * (1 - b)).add(id.chest, b * (1 - c)).add(id.neck, c * (1 - d)).add(id.head, d);
    const up = ss(M.shY - 0.1 * s, M.shY - 0.02 * s, y) * (1 - c);
    o.mix(id['clav' + sd], 0.65 * up * ss(0.05 * s, M.sw * 0.85, ax));
    o.mix(id['arm' + sd], 0.55 * ss(M.shY - 0.14 * s, M.shY - 0.05 * s, y) * ss(M.sw - 0.05 * s, M.sw + 0.03 * s, ax) * (1 - c));
    const low = ss(M.hipY + 0.05 * s, M.hipY - 0.09 * s, y);
    if (low > 0) {
      const l = ss(-0.035 * s, 0.05 * s, v.x);
      o.mix(id.thighL, 0.75 * low * l); o.mix(id.thighR, 0.75 * low * (1 - l));
    }
  };

  const legR: [number, number][] = [[0, 0.089], [0.3, 0.083], [0.7, 0.064], [0.92, 0.056], [1, 0.054], [1.12, 0.05], [1.35, 0.056], [1.7, 0.041], [1.92, 0.036], [2, 0.037]];
  const armR: [number, number][] = [[0, 0.056], [0.25, 0.052], [0.55, 0.046], [0.9, 0.04], [1, 0.041], [1.2, 0.043], [1.6, 0.034], [1.9, 0.027], [2, 0.027]];
  // somebody who lifts for a living: the upper arm and the forearm swell, the thigh a little (nobody under 0.75 has any of it). A strong man of two metres has an upper arm of 50 cm round
  const brawn = ss(0.75, 1, p.muscle), bulk = (kind: 'arm' | 'leg', t: number) => 1 + brawn * (kind === 'arm' ? 0.2 * Math.exp(-((t - 0.38) * (t - 0.38)) / 0.14) + 0.08 * Math.exp(-((t - 1.26) * (t - 1.26)) / 0.07) : 0.1 * Math.exp(-((t - 0.4) * (t - 0.4)) / 0.2));
  const limbRadius = (kind: 'arm' | 'leg', t: number) =>
    bulk(kind, t) * spl(kind === 'arm' ? armR : legR, t) * s * (1 + (kind === 'arm' ? 0.16 : 0.18) * p.build * (t < 1.6 ? 1 : 0.5)) * (0.94 + 0.1 * p.muscle) * (1 - 0.1 * young - 0.08 * aged);

  const limbRing = (kind: 'arm' | 'leg', side: Side, t: number, grow = 0): Ring => {
    const [a, b, e] = kind === 'arm' ? [id['arm' + side], id['fore' + side], id['hand' + side]] : [id['thigh' + side], id['shin' + side], id['foot' + side]];
    const P = rig.restPos, Q = rig.restQ;
    const c = t <= 1 ? P[a].clone().lerp(P[b], t) : P[b].clone().lerp(P[e], t - 1);
    const q2 = Q[a].clone().slerp(Q[b], ss(0.8, 1.2, t));
    const r = limbRadius(kind, t);
    let rx = r, rz = r;
    if (kind === 'arm') {
      const f = ss(1.5, 1.95, t);
      q2.slerp(_q.copy(Q[e]), f);
      rx = r * (1 + 0.12 * f); rz = r * (1 - 0.2 * f);
      // (the inside, in the armpit, stays where it is)
      if (t < 1.5) { const less = 0.5 * falls * (rx + grow) * (1 - swell(t)), out = _v.set(1, 0, 0).applyQuaternion(q2); c.addScaledVector(out, out.y > 0 ? -less : less); rx -= less; }
    } else {
      const calf = Math.exp(-((t - 1.33) * (t - 1.33)) / 0.05);
      c.addScaledVector(new Vector3(0, 0, -1), 0.012 * s * calf);
      rx = r * (1 - 0.05 * calf);
    }
    const len = kind === 'arm' ? (t <= 1 ? t * M.upper : M.upper + (t - 1) * M.fore) : (t <= 1 ? t * M.thigh : M.thigh + (t - 1) * M.shin);
    return { c, q: q2, rx: rx + grow, rz: rz + grow, v: len, s: t };
  };

  const limbSkin = (kind: 'arm' | 'leg', side: Side, t: number, o: Skin) => {
    if (kind === 'arm') {
      const e = ss(0.84, 1.16, t), h = ss(1.92, 2.05, t), tw = ss(1.2, 1.85, t) * (1 - h);
      // Both the wrist and the twist have already taken their share.
      // Blending (1 - tw) * (1 - h) put the untwisted forearm back
      // into the last ring, pulling its radius in as the palm turns.
      o.add(id['arm' + side], 1 - e).add(id['fore' + side], e * (1 - h - tw)).add(id['twist' + side], e * tw).add(id['hand' + side], h);
      // (what stays behind with the collarbone stands out as a corner as soon as the arm hangs)
      o.mix(id['clav' + side], (0.6 - 0.45 * falls) * (1 - ss(-0.02, 0.3, t)));
    } else {
      const k = ss(0.86, 1.14, t), f = ss(1.9, 2.03, t);
      o.add(id['thigh' + side], 1 - k).add(id['shin' + side], k * (1 - f)).add(id['foot' + side], f);
      o.mix(id.hips, 0.6 * (1 - ss(-0.05, 0.26, t)));
    }
  };

  // (the dead: grey-green, a little of whoever it was left in it)
  const live = skinColor(p.skin), k = clamp(p.pallor ?? 0, 0, 1) * 0.86, skinTone: [number, number, number] = [lerp(live[0], PALLOR[0], k), lerp(live[1], PALLOR[1], k), lerp(live[2], PALLOR[2], k)];
  return { rig, p, q, s, skinTone, torso, torsoSkin, limbRing, limbSkin, limbRadius, crotchY, waistY, chestY };
}

/** Stations along a limb with extra rings at the middle joint. */
export function stations(a: number, b: number, n: number, joint = 1): number[] {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(lerp(a, b, i / n));
  if (a < joint - 0.12 && b > joint + 0.12) out.push(joint - 0.1, joint - 0.04, joint, joint + 0.04, joint + 0.1);
  return [...new Set(out.map((x) => Math.round(x * 1000) / 1000))].sort((x, y) => x - y)
    .filter((x, i, l) => i === 0 || x - l[i - 1] > 0.025);
}

const ID_Q = new Quaternion();

/** Bare trunk from crotch to neck base. */
export function buildTorso(g: Geo, B: Body, mat: number = MAT.skin, colour?: [number, number, number]) {
  const m0 = g.mark(), M = B.rig.m, nv = Math.round(22 * B.q), nu = Math.max(12, Math.round(28 * B.q));
  const rings: Ring[] = [];
  for (let i = 0; i <= nv; i++) {
    const y = lerp(B.crotchY, M.neckY, i / nv), t = B.torso(y);
    rings.push({ c: new Vector3(0, y, t.cz), q: ID_Q, rx: t.w, rz: t.f, rzb: t.b, n: t.n, v: y });
  }
  const c = colour ?? B.skinTone;
  g.tube(rings, nu, { mat, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: (_r, _i, _a, o) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }, cap0: true });
  g.smooth(m0);
}

/** A bare limb between two stations. */
function wristSegments(B: Body): number { return Math.max(8, Math.round(14 * B.q)); }
function wristNormals(g: Geo, at: number, nu: number, wrist: Ring) {
  const n = new Vector3();
  for (let i = 0; i <= nu; i++) {
    const a = (i / nu) * Math.PI * 2;
    n.set(Math.sin(a) / wrist.rx, 0, Math.cos(a) / wrist.rz).normalize().applyQuaternion(wrist.q);
    n.toArray(g.nrm, (at + i) * 3);
  }
}
export function buildLimb(g: Geo, B: Body, kind: 'arm' | 'leg', side: Side, a: number, b: number, mat: number = MAT.skin, colour?: [number, number, number]) {
  const m0 = g.mark(), nu = kind === 'arm' ? wristSegments(B) : Math.max(8, Math.round(16 * B.q));
  const sts = stations(a, b, Math.max(3, Math.round((b - a) * 7 * B.q)));
  const rings = sts.map((t) => B.limbRing(kind, side, t));
  const c = colour ?? [B.skinTone[0] * BODY_TINT, B.skinTone[1] * BODY_TINT, B.skinTone[2] * BODY_TINT];
  const wrist = kind === 'arm' && b === 2;
  g.tube(rings, nu, { mat, skin: (r, _i, _a, _p, o) => B.limbSkin(kind, side, r.s!, o), col: (_r, _i, _a, o) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }, cap0: true, cap1: !wrist });
  g.smooth(m0);
  if (wrist) wristNormals(g, m0.v + (rings.length - 1) * (nu + 1), nu, rings[rings.length - 1]);
}

/** Skin of the body sits under no painted map, so it is this much darker than the tone the face starts from. */
export const BODY_TINT = 0.76;
/** ... and where much of it is seen beside the face it is warmer by this, or the head looks put on from another man (measured in the picture, head and arm
 * equally bright). A body that has it says so: `userData.tone` of its skin mesh */
export const BARE_TONE: readonly [number, number, number] = [1, 0.9, 0.79];

export function buildHand(g: Geo, B: Body, side: Side, mat: number = MAT.skin, glove?: readonly number[] | null, joint = B.rig.finger,
  palm?: (point: Vector3, skin: Skin, y: number) => void) {
  const rig = B.rig, sx = SX[side], hb = rig.id['hand' + side], hq = rig.restQ[hb], hp = rig.restPos[hb];
  const hs = rig.m.hand / 0.189, tone = B.skinTone;
  const m0 = g.mark();
  // Ho's hands are seen as closely as the courier's when he offers
  // the pail. He keeps all his finger joints on a lighter body. Follow
  // each bend with two folds in the leather, without changing the mitts.
  const fitted = mat === MAT.leather && glove && rig.fullFingers && B.q <= .5;
  const nuP = wristSegments(B), nuF = fitted || B.q > 0.8 ? 10 : B.q > 0.6 ? 8 : 6;
  // The palm grows out of the forearm's own last ring, so the wrist shows no step; it is thick at the ball of the thumb and
  // thins to the knuckle line, where it is no thicker than a finger, so the knuckles stand proud of it.
  // rings: [y, halfWidth, back, palm, centreX, squareness]
  const wr = B.limbRing('arm', side, 2), wx = wr.rx / hs, wz = wr.rz / hs;
  const pr = [[0, wx, wz, wz, 0, 2], [0.006, wx * 1.012, wz * 1.014, wz * 1.03, 0, 2.05], [0.014, 0.032, 0.0175, 0.0205, 0.002, 2.2],
    [0.03, 0.039, 0.0165, 0.023, 0.0045, 2.4], [0.055, 0.043, 0.0145, 0.021, 0.002, 2.5], [0.078, 0.042, 0.0125, 0.0155, -0.0005, 2.5],
    [0.092, 0.041, 0.0105, 0.012, -0.001, 2.5], [0.101, 0.0385, 0.0085, 0.009, -0.001, 2.4], [0.107, 0.033, 0.004, 0.0045, -0.001, 2.2]];
  const tint = (o: number[], k = 1, red = 0) => { o[0] = tone[0] * BODY_TINT * k; o[1] = tone[1] * BODY_TINT * k * (1 - 0.1 * red); o[2] = tone[2] * BODY_TINT * k * (1 - 0.14 * red); };
  // Black hide wears pale over the knuckles and the gripping pads. The
  // turn-ins stay dark. Keep the wear tied to the hand through every curl.
  const hide = mat === MAT.leather && glove ? glove : null;
  const dark = hide ? 1 - ss(.005, .095, hide[0] * .21 + hide[1] * .72 + hide[2] * .07) : 0;
  const leather = (o: number[], worn: number, fold: number) => {
    const rub = Math.min(1, worn), own = 1 - fold * .38;
    const scuff = (.014 + .051 * rub) * dark;
    o[0] = (hide![0] + scuff * 1.07) * own;
    o[1] = (hide![1] + scuff) * own;
    o[2] = (hide![2] + scuff * .88) * own;
    o[3] = 1 - .36 * fold;
  };
  // Use the same two lines of thread and metric pitch as the coat seams.
  const line = hide ? (_p: Vector3, out: number[], ring: Ring, a: number) => {
    out[0] = 2.8 + Math.sin(a) * .98; out[1] = ring.v / .005;
  } : undefined;
  const rings: Ring[] = pr.map((r) => ({
    c: new Vector3(r[4] * sx, r[0], 0).multiplyScalar(hs).applyQuaternion(hq).add(hp), q: hq, rx: r[1] * hs, rz: r[2] * hs, rzb: r[3] * hs, n: r[5], v: r[0] * hs,
  }));
  // back of the hand darker with tendons and veins, palm paler
  g.tube(rings, nuP, { mat, uv1: line, skin: (r, _i, _a, point, o) => {
    B.limbSkin('arm', side, 2, o);
    o.mix(hb, ss(0, 0.018 * hs, r.v!));
    palm?.(point, o, r.v / hs);
  },
    col: (r, _i, a, o) => {
      const y = r.v! / hs, back = ss(-0.2, 0.5, Math.cos(a)), tendon = back * ss(0.03, 0.08, y) * Math.pow(Math.abs(Math.sin(a * 4.5)), 3);
      if (hide) {
        const grip = (1 - back) * ss(.02, .065, y);
        leather(o, grip * .55 + back * ss(.04, .095, y) * .36, tendon * .7);
        return;
      }
      tint(o, lerp(1, lerp(1.1, 0.94, back) * (1 - 0.1 * tendon), ss(0, 0.02, y)), 0.25 * back * ss(0, 0.02, y));
      o[3] = 1 - 0.3 * tendon;
    },
    disp: (r, _i, a) => { const y = r.v! / hs; return 0.0011 * hs * ss(0.03, 0.07, y) * ss(0.2, 0.7, Math.cos(a)) * Math.pow(Math.abs(Math.sin(a * 4.5)), 4); }, cap1: true, uScale: 1 });
  g.smooth(m0);
  wristNormals(g, m0.v, nuP, wr);
  for (let f = 0; f < 5; f++) {
    const mf = g.mark();
    const b0 = joint(side, f, 0), { pos: base, q, d: dir } = fingerRest(f, sx, hs, hp, hq);
    const L = HAND.len[f].map((l) => l * hs), r0 = HAND.rad[f] * hs * (f === 0 ? 1.13 : 1.06);
    const total = L[0] + L[1] + L[2];
    const ts: number[] = [-0.018 * hs, -0.009 * hs, 0, 0.007 * hs];
    let acc = 0;
    for (let k = 0; k < 3; k++) {
      const n = B.q > 0.8 ? [0.12, 0.5, 0.88] : [0.5];
      for (const u of n) if (acc + u * L[k] > 0.009 * hs) ts.push(acc + u * L[k]);
      acc += L[k];
      if (k < 2) {
        if (fitted) ts.push(acc - .0045 * hs, acc + .0045 * hs);
        ts.push(acc);
      }
    }
    ts.push(total - r0 * 0.55, total - r0 * 0.22, total - r0 * 0.04);
    // The two samples nearest the nail can change order with finger length.
    ts.sort((a, b) => a - b);
    const muscle = new Vector3(-0.017 * sx, 0.009, 0.004).multiplyScalar(hs).applyQuaternion(hq);
    const fr: Ring[] = ts.map((t) => {
      const u = clamp(t / total, 0, 1);
      const tip = t > total - r0 ? Math.sqrt(Math.max(0.03, 1 - Math.pow((t - (total - r0)) / r0, 2))) : 1;
      const knob = 1 + 0.11 * (Math.exp(-Math.pow((t - L[0]) / (0.004 * hs), 2)) + Math.exp(-Math.pow((t - L[0] - L[1]) / (0.004 * hs), 2)));
      // in the palm the root is fatter than the finger, so neighbours meet in a web
      const root = f === 0 ? lerp(0.35, 1, ss(-0.018 * hs, 0.007 * hs, t)) : 1 + 0.14 * ss(0.004 * hs, -0.012 * hs, t);
      const r = (r0 * lerp(1.04, 0.86, u) * knob + (hide ? .001 * hs : 0)) * tip * root;
      // The thumb grows out of the heel of the hand. Its first bone runs
      // inside the thenar pad. Only its two smaller segments are free.
      const pad = f === 0 ? ss(0.051 * hs, 0.003 * hs, t) : 0;
      const c = base.clone().addScaledVector(dir, t).addScaledVector(muscle, pad);
      const nail = ss(total - 0.7 * L[2], total - 0.43 * L[2], t);
      return { c, q, rx: r * (1 + 0.57 * pad), rz: r * (0.93 - nail * 0.13 + 0.49 * pad),
        rzb: r * (1.05 + 0.52 * pad), n: 2 + nail * 0.56, v: t, s: t };
    });
    g.tube(fr, nuF, {
      mat,
      // Distance from a nail tip in distal phalanges, and how far around it.
      uv1: mat === MAT.skin ? (_p, out, ring, a) => { out[0] = -2 - Math.cos(a); out[1] = (total - ring.s!) / L[2]; } : line,
      skin: (r, _i, _a, _p, o) => {
        const t = r.s!, w = 0.005 * hs;
        const a = ss(L[0] - w, L[0] + w, t), b = ss(L[0] + L[1] - w, L[0] + L[1] + w, t);
        o.add(b0, 1 - a).add(joint(side, f, 1), a * (1 - b)).add(joint(side, f, 2), b);
        // The skin bridging thumb and index rides the palm until the first joint.
        const web = f === 0 ? ss(0.05, 0.84, -sx * Math.sin(_a)) : 0;
        o.mix(hb, 1 - (f === 0 ? ss(0, (0.013 + 0.022 * web) * hs, t) : ss(-0.012 * hs, 0.004 * hs, t)));
      },
      // the knuckle: a boss on the back of the hand where the finger begins
      disp: (r, _i, a) => {
        const t = r.s! / hs;
        const web = f === 0 ? 0.007 * Math.exp(-Math.pow((t - 0.017) / 0.017, 2)) * ss(0.05, 0.84, -sx * Math.sin(a)) : 0;
        let piping = 0;
        if (fitted && t > 0) {
          // Turned seam along each side, with wrinkles gathered in the
          // crook. The outside of the joint stays round under tension.
          const joint = Math.min(Math.abs(t - L[0] / hs), Math.abs(t - (L[0] + L[1]) / hs));
          const welt = Math.pow(Math.abs(Math.sin(a)), 12) * ss(.01, .022, t) * ss(total / hs, total / hs - .009, t);
          const fold = ss(.007, 0, joint) * ss(.6, -.4, Math.cos(a));
          piping = .00088 * welt - .00125 * fold;
        }
        return hs * (piping + web + (f > 0 ? 0.0024 : 0.001) * Math.exp(-Math.pow(t / 0.0075, 2)) * ss(0.1, 0.85, Math.cos(a)));
      },
      col: (r, _i, a, o) => {
        // nail: a paler, glossier patch on the back of the last joint
        const nail = ss(total - L[2] * 0.62, total - L[2] * 0.5, r.s!) * ss(0.41, 0.76, Math.cos(a));
        const kn = (Math.exp(-Math.pow((r.s! - L[0]) / (0.005 * hs), 2)) + Math.exp(-Math.pow((r.s! - L[0] - L[1]) / (0.004 * hs), 2)) + Math.exp(-Math.pow(r.s! / (0.006 * hs), 2))) * ss(0.2, 0.8, Math.cos(a));
        const crease = (Math.exp(-Math.pow((r.s! - L[0]) / (0.0022 * hs), 2)) + Math.exp(-Math.pow((r.s! - L[0] - L[1]) / (0.002 * hs), 2))) * ss(0.3, -0.5, Math.cos(a));
        if (hide) {
          const pad = ss(.35, -.45, Math.cos(a)) * ss(.005 * hs, total, r.s!);
          const side = fitted ? Math.pow(Math.abs(Math.sin(a)), 10) : 0;
          leather(o, kn * .82 + pad * .91 + nail * .44 + .31 * side, crease);
          return;
        }
        const edge = nail * ss(total - r0 * 0.5, total - r0 * 0.17, r.s!);
        tint(o, (1 + 0.34 * nail + 0.28 * edge) * (1 - 0.14 * kn) * (1 - 0.38 * crease) * lerp(1.09, 0.94, ss(-0.3, 0.4, Math.cos(a))),
          1.16 * kn * (1 - nail) + 0.69 * nail - 0.95 * edge); o[3] = 1 - 0.29 * nail - 0.3 * kn - 0.42 * crease;
      },
      cap1: true,
    });
    g.smooth(mf);
    if (f === 0) {
      // As the pad meets the oval section of the palm, ease its shading
      // into the palm's normal. Both pieces retain independent joint weights.
      const toHand = hq.clone().invert(), pad = new Vector3(), normal = new Vector3();
      for (let i = 0; i < ts.length && ts[i] < 0.036 * hs; i++) for (let j = 0; j <= nuF; j++) {
        const k = (mf.v + i * (nuF + 1) + j) * 3;
        pad.fromArray(g.pos, k).sub(hp).applyQuaternion(toHand).divideScalar(hs);
        const blend = ss(0.036, 0.006, ts[i] / hs) * ss(1.56, 0.98, Math.hypot(pad.x / 0.044, pad.z / 0.023));
        pad.set(pad.x - sx * 0.004, 0, pad.z * 3.6).normalize().applyQuaternion(hq);
        normal.fromArray(g.nrm, k);
        normal.lerp(pad, blend * ss(-0.55, 0.25, pad.dot(normal))).normalize().toArray(g.nrm, k);
      }
    }
  }
}
