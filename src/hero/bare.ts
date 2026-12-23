// The bare arm of somebody who works with it: shoulder cap, biceps, triceps, elbow, the forearm's two bellies, the wrist's bones, all
// in the shape. It grows out of the trunk (chest.ts): its first ring IS the rim of a hole in the trunk's mesh, and it leaves that rim the
// way the skin was running there, so there is no seam to see in shape or in light. It ends on the hand's own first ring.
// Angles here are the man's own and not the bones' (their frame turns a quarter on the way to the wrist): 0 is the arm's outer side, a
// quarter turn its front, a half its inner side, three quarters its back, on both arms alike.
import { Vector3 } from 'three/webgpu';
import type { Body } from './body';
import { swell } from './body';
import type { RGB } from './garments';
import { MAT, Skin, type Geo, type Ring } from './geo';
import { clamp, gauss, lerp, ss } from './rng';
import type { Side } from './skeleton';

const TAU = Math.PI * 2;
/** corners round an arm; the hole in the trunk has as many */
export const ROUND = 20;
/** how far down the arm its own shape begins: later on the inner side, where the armpit is */
const BEGINS = [0.2, 0.42] as const;

/** what the muscles add to a plain tube at t down the arm (1 the elbow, 2 the wrist) and at angle a (m) */
export function muscle(B: Body, t: number, a: number): number {
  const out = Math.cos(a), front = Math.sin(a), fore = Math.max(0, front), back = Math.max(0, -front), strong = clamp(0.4 + 0.65 * B.p.muscle, 0.3, 1.05), lean = clamp(1.05 - 0.5 * Math.max(0, B.p.build) - 0.008 * Math.max(0, B.p.age - 45), 0.45, 1.05);
  const at = (deg: number, k: number): number => Math.max(0, Math.cos(a - (deg * Math.PI) / 180)) ** k;
  // the upper arm: the cap that ends in a point on the outer side, the biceps that is short and high, the triceps long and with a flat below
  const cap = 0.0165 * gauss(t, 0.18, 0.16) * (0.3 + 0.7 * Math.max(0, out)) - 0.008 * lean * gauss(t, 0.5, 0.06) * at(0, 2.5);
  const biceps = 0.0195 * gauss(t, 0.62, 0.14) * fore ** 1.7 - 0.005 * lean * gauss(t, 0.88, 0.05) * fore ** 2, triceps = 0.016 * gauss(t, 0.47, 0.17) * back ** 1.3 - 0.007 * lean * gauss(t, 0.79, 0.08) * at(270, 3);
  const between = -0.0085 * lean * gauss(t, 0.6, 0.17) * (at(8, 14) + at(176, 14));
  // the elbow: its point behind, a knob on either side, the hollow of the crook in front
  const elbow = 0.0075 * gauss(t, 0.99, 0.045) * at(270, 6) + 0.0035 * gauss(t, 0.97, 0.05) * (at(200, 6) + at(340, 6)) - 0.0045 * gauss(t, 1.0, 0.06) * at(95, 5);
  // the forearm: the long belly on the outer front that starts above the elbow, the thick one on the inner side, the bone between them behind
  const lower = 0.015 * gauss(t, 1.17, 0.13) * at(38, 2) + 0.0125 * gauss(t, 1.26, 0.15) * at(158, 2) + 0.0045 * gauss(t, 1.24, 0.15) * at(300, 3) - 0.007 * lean * gauss(t, 1.24, 0.16) * at(98, 8) - 0.003 * lean * gauss(t, 1.35, 0.2) * at(262, 16);
  // the wrist: thin above, the knob of the outer bone, two tendons inside
  const wrist = 0.0042 * lean * gauss(t, 1.92, 0.035) * at(292, 8) - 0.0015 * gauss(t, 1.8, 0.1) + 0.0014 * lean * gauss(t, 1.84, 0.09) * (at(166, 60) + at(190, 60));
  return B.s * (strong * (cap + biceps + triceps + between + lower) + elbow + wrist);
}

export interface Rim { /** round the hole from the middle of its upper edge, forward first; as many as ROUND */ at: readonly Vector3[]; /** which way the trunk's skin runs into the hole there */ way: readonly Vector3[]; col: readonly (readonly number[])[]; skin: (p: Vector3, o: Skin) => void }

/** One bare arm to the hand. With a rim it grows out of the trunk; without one it starts plainly at `from`, under a sleeve. */
export function bareArm(g: Geo, B: Body, sd: Side, tone: RGB, rim: Rim | null, from = 0, rows = 21, n: number = ROUND): void {
  const { rig, s } = B, M = rig.m, id = rig.id, P = rig.restPos, A = P[id[`arm${sd}`]], E = P[id[`fore${sd}`]], W = P[id[`hand${sd}`]], sx = sd === 'L' ? 1 : -1;
  const up = E.clone().sub(A).normalize(), low = W.clone().sub(E).normalize(), FRONT = new Vector3(0, 0, 1), d = new Vector3(), o = new Vector3(), f = new Vector3(), c = new Vector3();
  /** the arm's own skin at t, a */
  const place = (t: number, a: number, out: Vector3): Vector3 => {
    if (t <= 1) c.copy(A).lerp(E, t); else c.copy(E).lerp(W, t - 1);
    d.copy(up).lerp(low, ss(0.8, 1.2, t)).normalize(); f.copy(FRONT).addScaledVector(d, -FRONT.dot(d)).normalize(); o.crossVectors(f, d).multiplyScalar(sx).normalize(); if (o.x * sx < 0) o.negate();
    // (towards the wrist it is flat: wider from front to back than from side to side)
    const flat = ss(1.5, 1.95, t), r = B.limbRadius('arm', Math.max(0, t));
    // (out of a sleeve or an arm hole the shoulder is round; where the trunk is bare too, its own shape goes on into the arm)
    const wide = rim || Math.cos(a) < 0 ? 1 : swell(t);
    return out.copy(c).addScaledVector(o, Math.cos(a) * wide * (r * (1 - 0.2 * flat) + muscle(B, t, a))).addScaledVector(f, Math.sin(a) * (r * (1 + 0.12 * flat) + muscle(B, t, a)));
  };
  // the last ring lies on the hand's first, corner for corner of that one
  const nh = Math.max(8, Math.round(14 * B.q)), hand = B.limbRing('arm', sd, 2), ox = new Vector3(1, 0, 0).applyQuaternion(hand.q), oz = new Vector3(0, 0, 1).applyQuaternion(hand.q), u = new Vector3();
  const onHand = (a: number, out: Vector3): Vector3 => { place(1.98, a, u).sub(c); const k = ((Math.atan2(u.dot(ox) / hand.rx, u.dot(oz) / hand.rz) / TAU + 1) % 1) * nh, i = Math.floor(k); g.ringPoint(hand, (i / nh) * TAU, 0, u); return g.ringPoint(hand, ((i + 1) / nh) * TAU, 0, out).lerp(u, 1 - (k - i)); };
  const LOFT = rim ? 5 : 0, first = g.mark(), p = new Vector3(), q = new Vector3(), q2 = new Vector3(), sk = new Skin(), s1 = new Skin(), s2 = new Skin();
  const begins = (a: number): number => (rim ? lerp(BEGINS[1], BEGINS[0], 0.5 + 0.5 * Math.cos(a)) : from);
  const put = (t: number, a: number, j: number, k: number, colour: readonly number[]): void => {
    const e = clamp(t, 0, 2), len = e <= 1 ? e * M.upper : M.upper + (e - 1) * M.fore, round = TAU * B.limbRadius('arm', e);
    // (uv1 says where on the arm it is, for the map of its skin: once round from the back, inner side first, and down; 1 is added as the sign that it is an arm)
    g.vert(p, sk, (j / n - 0.5) * round, len, MAT.skin, [colour[0] * k, colour[1] * k, colour[2] * k, colour[3] ?? 1], 2.75 - a / TAU, e <= 1 ? 0.56 * e : 0.56 + 0.44 * (e - 1));
  };
  // (rows: the way out of the trunk, then down the arm, closer together where it bends and where a muscle ends)
  const down: number[] = []; for (let i = 0; i <= rows; i++) down.push(i / rows);
  const middle = begins(Math.PI / 2), stations = down.map((x) => lerp(middle, 2, x)).map((t) => t + 0.045 * Math.sin((t - 1) * Math.PI) * (Math.abs(t - 1) < 1 ? -1 : 0));
  for (let i = 0; i < LOFT; i++) for (let j = 0; j <= n; j++) {
    const m = j % n, a = (j / n) * TAU, t1 = begins(a), x = i / LOFT, a0 = rim!.at[m], way = rim!.way[m];
    if (i === 0) p.copy(a0);
    else {
      place(t1, a, q); place(t1 + 0.02, a, q2).sub(q).normalize(); const l = a0.distanceTo(q), inner = 0.5 - 0.5 * Math.cos(a), x2 = x * x, x3 = x2 * x;
      p.copy(a0).multiplyScalar(2 * x3 - 3 * x2 + 1).addScaledVector(way, (x3 - 2 * x2 + x) * l * lerp(1.15, 0.45, inner)).addScaledVector(q, 3 * x2 - 2 * x3).addScaledVector(q2, (x3 - x2) * l * lerp(1.1, 0.6, inner));
    }
    // (it goes over from the trunk's bones to the arm's)
    const w = ss(0, 1, x), t = t1 * x; rim!.skin(a0, s1.clear()); B.limbSkin('arm', sd, t, s2.clear()); sk.clear(); for (let h = 0; h < 4; h++) sk.add(s1.b[h], s1.w[h] * (1 - w)); for (let h = 0; h < 4; h++) sk.add(s2.b[h], s2.w[h] * w);
    const c0 = rim!.col[m]; put(t, a, j, 1, [0, 1, 2].map((h) => lerp(c0[h], tone[h], w)).concat(lerp(c0[3] ?? 1, 1, w)));
  }
  stations.forEach((t0, i) => {
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * TAU, last = i === stations.length - 1, t = last ? 2 : t0 + (begins(a) - middle) * ss(1, middle, t0); if (last) onHand(a, p); else place(t, a, p);
      B.limbSkin('arm', sd, t, sk.clear());
      // (a hollow between two muscles is a little darker, the point of the elbow redder)
      const deep = clamp((muscle(B, t, a) / s) * 9, -0.07, 0.03), red = 0.1 * gauss(t, 0.99, 0.06) * Math.max(0, -Math.sin(a)) ** 3; put(t, a, j, 1 + deep, [tone[0] * (1 + 0.4 * red), tone[1] * (1 - red), tone[2] * (1 - red)]);
    }
  });
  const w = n + 1, all = LOFT + stations.length, base = first.v;
  for (let i = 0; i + 1 < all; i++) for (let j = 0; j < n; j++) { const a = base + i * w + j, b = a + 1, e = a + w, h = e + 1; if (sx > 0) g.idx.push(a, h, e, a, b, h); else g.idx.push(a, e, h, a, h, b); }
  if (!rim) { g.smooth(first); wristLight(g, B, sd, g.verts, n); }
}
/** what is under the skin of a leg (0 the hip, 1 the knee, 2 the ankle), `front` 1 before and -1 behind, `out` 1 on its outer side */
const shank = (t: number, front: number, out: number): number => {
  const f = Math.max(0, front), b = Math.max(0, -front);
  return 0.012 * gauss(t, 0.72, 0.16) * f ** 2 * (0.7 + 0.3 * Math.abs(out)) + 0.009 * gauss(t, 0.98, 0.05) * f ** 3 - 0.006 * gauss(t, 1.0, 0.06) * b ** 3
    + 0.019 * gauss(t, 1.27, 0.13) * b ** 1.3 * (1 + 0.15 * out) - 0.006 * gauss(t, 1.25, 0.2) * f ** 4 - 0.004 * gauss(t, 1.78, 0.1) + 0.006 * gauss(t, 1.95, 0.035) * Math.abs(out) ** 5;
};
/** a bare leg from a place on it to the ankle */
export function bareLeg(g: Geo, B: Body, sd: Side, from: number, tone: RGB): void {
  const m = g.mark(), sx = sd === 'L' ? 1 : -1, strong = clamp(0.5 + 0.55 * B.p.muscle, 0.4, 1.05), w = new Vector3(), n = 15, rows = Math.max(6, Math.round((2 - from) * 13));
  const at = (r: Ring, a: number): number => { w.set(Math.sin(a), 0, Math.cos(a)).applyQuaternion(r.q); const l = Math.hypot(w.x, w.z) || 1; return B.s * strong * shank(r.s!, w.z / l, (w.x / l) * sx); };
  g.tube(Array.from({ length: rows + 1 }, (_v, i) => B.limbRing('leg', sd, lerp(from, 2, i / rows))), n, { mat: MAT.skin, disp: (r, _i, a) => at(r, a), skin: (r, _i, _a, _p, o) => B.limbSkin('leg', sd, r.s!, o),
    col: (r, _i, a, o) => { const k = 1 + clamp((at(r, a) / B.s) * 7, -0.06, 0.03), red = 0.07 * gauss(r.s!, 0.98, 0.06); o[0] = tone[0] * k; o[1] = tone[1] * k * (1 - red); o[2] = tone[2] * k * (1 - red); }, cap0: true });
  g.smooth(m);
}
/** the light on the wrist's last ring is the hand's own: after the smoothing */
export function wristLight(g: Geo, B: Body, sd: Side, end = g.verts, n: number = ROUND): void {
  const last = end - n - 1, r = B.limbRing('arm', sd, 2), v = new Vector3(), q = r.q.clone().invert();
  for (let i = 0; i <= n; i++) { v.fromArray(g.pos, (last + i) * 3).sub(r.c).applyQuaternion(q); g.setNormal(last + i, v.set(v.x / r.rx ** 2, 0, v.z / r.rz ** 2).normalize().applyQuaternion(r.q)); }
}
