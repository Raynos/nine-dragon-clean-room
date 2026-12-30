// The story's own people who are met on the street, as themselves: what their trade puts on them over the kit's clothes,
// what it puts in their hand, and who they are. Each has an outline nobody else in the city has, to be known by at ten
// metres: Auntie Seven her apron, the cloth on her shoulder and the kettle that never leaves her hand; Conductor Pang his
// peaked cap, the bag across him and the signal he holds up. Invented people, from numbers; nobody's likeness.
// What they hold is part of their own mesh (skinned to the hand), so it costs no draw.
import { Quaternion, Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin, type Ring } from './geo';
import { beltY, coatRing, dressRing, fastening, neckLine, overlap, prism, type Outfit, type RGB, type Wardrobe } from './garments';
import { hold, type GangRole } from './gang';
import { lerp, ss } from './rng';
import { basis } from './skeleton';
import { workwear } from './workwear';
import type { Tier } from './params';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const UP = new Vector3(0, 1, 0);

// ---------------------------------------------------------------- cut out of the coat

interface Decal {
  /** which way a part of the coat must face to carry it: its normal's z (front is +) */
  faces(nz: number): boolean;
  /** how far outside it a point of the coat is (m; inside: less than 0) */
  dist(x: number, y: number, z: number): number;
  col(x: number, y: number, out: number[]): void;
  /** how far above the coat it lies (m) */
  lift: number;
}
/**
 * Something flat that lies on the coat (a bib, a strap, a cloth over the shoulder): cut out of the coat's own surface, a
 * step finer and a hair's breadth above it, with the coat's own weights. So it bends with the body and never comes through.
 */
function decal(W: Wardrobe, d: Decal) {
  const { B, gear: g } = W, coat = W.coat;
  if (!coat) return;
  const s = B.s, w = coat.nu + 1, cell = B.q > 0.4 ? 0.015 : 0.02, soft = cell * 0.3;
  const P = g.pos, N = g.nrm, C = g.col, sk = new Skin(), p = new Vector3(), n = new Vector3(), c = [0, 0, 0];
  for (let i = 0; i < coat.rows - 1; i++) for (let j = 0; j < coat.nu; j++) {
    const q4 = [coat.base + i * w + j, coat.base + i * w + j + 1, coat.base + (i + 1) * w + j + 1, coat.base + (i + 1) * w + j];
    if (q4.some((v) => !d.faces(N[v * 3 + 2])) || q4.every((v) => d.dist(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]) > 0.03 * s)) continue;
    const span = (a: number, b: number) => Math.hypot(P[q4[a] * 3] - P[q4[b] * 3], P[q4[a] * 3 + 1] - P[q4[b] * 3 + 1], P[q4[a] * 3 + 2] - P[q4[b] * 3 + 2]);
    const nx = Math.max(1, Math.ceil(span(0, 1) / cell)), ny = Math.max(1, Math.ceil(span(0, 3) / cell));
    const made = new Map<number, number>(), cover = new Float32Array((nx + 1) * (ny + 1));
    const mix = (a: ArrayLike<number>, o: number, size: number, u: number, v: number): number => (a[q4[0] * size + o] * (1 - u) + a[q4[1] * size + o] * u) * (1 - v) + (a[q4[3] * size + o] * (1 - u) + a[q4[2] * size + o] * u) * v;
    for (let b = 0; b <= ny; b++) for (let a = 0; a <= nx; a++) cover[b * (nx + 1) + a] = ss(soft, -soft, d.dist(mix(P, 0, 3, a / nx, b / ny), mix(P, 1, 3, a / nx, b / ny), mix(P, 2, 3, a / nx, b / ny)));
    const vert = (a: number, b: number): number => {
      const key = b * (nx + 1) + a, had = made.get(key);
      if (had !== undefined) return had;
      const u = a / nx, v = b / ny, in0 = cover[key];
      n.set(mix(N, 0, 3, u, v), mix(N, 1, 3, u, v), mix(N, 2, 3, u, v)).normalize();
      p.set(mix(P, 0, 3, u, v), mix(P, 1, 3, u, v), mix(P, 2, 3, u, v));
      d.col(p.x, p.y, c);
      p.addScaledVector(n, 0.002 * s + d.lift * in0);
      sk.clear();
      [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v].forEach((wt, e) => { for (let x = 0; x < 4; x++) sk.add(g.si[q4[e] * 4 + x], g.sw[q4[e] * 4 + x] * wt); });
      const id = g.vert(p, sk, p.x, p.y, MAT.cloth, [lerp(mix(C, 0, 4, u, v), c[0], in0), lerp(mix(C, 1, 4, u, v), c[1], in0), lerp(mix(C, 2, 4, u, v), c[2], in0), 1]);
      g.setNormal(id, n);
      made.set(key, id);
      return id;
    };
    for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) {
      const at = b * (nx + 1) + a;
      if (Math.max(cover[at], cover[at + 1], cover[at + nx + 1], cover[at + nx + 2]) < 0.03) continue;
      g.quad(vert(a, b), vert(a + 1, b), vert(a + 1, b + 1), vert(a, b + 1));
    }
  }
}

/** how far a point is outside a box with round corners, in a plane */
const box = (x: number, y: number, cx: number, cy: number, hw: number, hh: number, r: number): number => {
  const dx = Math.abs(x - cx) - hw + r, dy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
};

/**
 * An apron's bib, and the two straps that go up over the shoulders from it. What hangs below the waist is the coat's own
 * skirt, in the apron's colour across the front (garments.ts, skirt), so that it swings as cloth does.
 */
export function apron(W: Wardrobe) {
  const { B } = W, a = W.out.apron, s = B.s, M = B.rig.m;
  if (!a) return;
  const yb = beltY(B), top = lerp(yb, M.shY, 0.74), sh = M.shY + 0.03 * s;
  decal(W, {
    faces: (nz) => nz > 0.2, lift: 0.0025 * s,
    dist: (x, y) => Math.min(
      box(x, y, 0, (top + yb - 0.06 * s) / 2, 0.118 * s, (top - yb + 0.06 * s) / 2, 0.03 * s),
      // the straps, from the bib's corners up and a little in
      ...[-1, 1].map((sd) => Math.max(Math.abs(x - sd * lerp(0.095, 0.07, ss(top, sh, y)) * s) - 0.016 * s, top - 0.02 * s - y)),
    ),
    // an edge in another colour all round the bib
    col: (x, y, o) => { const e = box(x, y, 0, (top + yb - 0.06 * s) / 2, 0.118 * s, (top - yb + 0.06 * s) / 2, 0.03 * s) > -0.012 * s && y <= top + 0.001 ? a.edge : a.col; o[0] = e[0]; o[1] = e[1]; o[2] = e[2]; },
  });
  // and the straps down the back to the waist, crossed
  decal(W, {
    faces: (nz) => nz < 0.2, lift: 0.0025 * s,
    dist: (x, y) => Math.max(Math.min(...[-1, 1].map((sd) => Math.abs(x - sd * lerp(-0.09, 0.07, ss(yb, sh, y)) * s) - 0.016 * s)), yb - y),
    col: (_x, _y, o) => { o[0] = a.col[0]; o[1] = a.col[1]; o[2] = a.col[2]; },
  });
}

/** A cloth over the left shoulder, a stripe near each end: for hot handles and wet tables. */
export function towel(W: Wardrobe) {
  const { B } = W, c = W.out.towel, s = B.s, M = B.rig.m;
  if (!c) return;
  const sh = M.shY + 0.03 * s, lo = lerp(beltY(B), M.shY, 0.52);
  decal(W, {
    faces: () => true, lift: 0.006 * s,
    dist: (x, y, z) => Math.max(Math.abs(x - 0.118 * s) - 0.043 * s, (z > 0 ? lo : lo + 0.07 * s) - y, y - sh - 0.02 * s),
    col: (_x, y, o) => { const stripe = Math.abs(y - lo - 0.05 * s) < 0.011 * s || Math.abs(y - lo - 0.12 * s) < 0.006 * s ? c.stripe : c.col; o[0] = stripe[0]; o[1] = stripe[1]; o[2] = stripe[2]; },
  });
}

// ---------------------------------------------------------------- a uniform

/** Round metal buttons down the coat's lapped front edge. */
export function buttons(W: Wardrobe) {
  const { B, gear: g } = W, c = W.out.buttons, s = B.s;
  if (!c) return;
  const yb = beltY(B), neckTop = neckLine(W), p = new Vector3(), px = new Vector3(), n = new Vector3(), v = new Vector3(), sk = new Skin(), r = 0.0092 * s;
  for (const t of [0.14, 0.32, 0.5, 0.68, 0.85]) {
    // The last station lies underneath the residents' sash or waist seam.
    if (W.resident && W.placket && t === .85) continue;
    const fit = W.resident ? fastening(W, t) : null, m0 = g.mark();
    if (fit) {
      p.copy(fit.at); px.copy(fit.across); n.copy(fit.out);
    } else {
      const y = lerp(neckTop - 0.003 * s, yb - 0.02 * s, t), ring = dressRing(W, y), a = overlap(ring, t, s);
      const lift = (0.007 + 0.0075 * ss(0.61, 0.85, t)) * s;
      g.ringPoint(ring, a, lift, p); g.ringPoint(ring, a + 0.05, lift, px);
      px.sub(p).normalize(); n.crossVectors(px, UP).normalize(); if (n.z < 0) n.negate();
    }
    sk.clear(); B.torsoSkin(p, sk);
    // Recessed centre surrounded by a bright rolled brass edge.
    const steps = B.q < 0.6 ? 7 : 10;
    const mid = g.vert(v.copy(p).addScaledVector(n, 0.003 * s), sk, 0, 0, MAT.metal, [c[0], c[1], c[2], 0.45]);
    const edges = B.q < 0.6 ? [[0.8, 0.006, 1], [1, 0, 0.61]] : [[0.47, 0.004, 0.69], [0.65, 0.006, 1], [0.83, 0.0065, 1], [1, 0.004, 0.82], [0.87, 0, 0.46]];
    let previous = mid;
    for (const [radius, depth, tone] of edges) {
      const start = g.verts;
      for (let i = 0; i < steps; i++) {
        const theta = i * Math.PI * 2 / steps;
        v.copy(p).addScaledVector(px, Math.cos(theta) * r * radius).addScaledVector(fit?.up ?? UP, Math.sin(theta) * r * radius).addScaledVector(n, depth * s);
        g.vert(v, sk, 0, 0, MAT.metal, [c[0] * tone, c[1] * tone, c[2] * tone, 1]);
      }
      for (let i = 0; i < steps; i++) {
        const j = (i + 1) % steps;
        if (previous === mid) g.tri(mid, start + i, start + j);
        else g.quad(previous + i, start + i, start + j, previous + j);
      }
      previous = start;
    }
    g.smooth(m0);
  }
}

/** A continuous cut of hide over the right shoulder. Its narrow edges turn
 * in to the lining. The strap clears the deep folds over the belt and lies
 * closer across the chest. */
function shoulderStrap(W: Wardrobe, c: RGB) {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, yb = beltY(B), sh = M.shY + 0.03 * s;
  const n = Math.round(26 * B.q), m = Math.max(6, Math.round(12 * B.q));
  const path: Vector3[] = [], hint: Vector3[] = [];
  const point = (y: number, a: number, lift: number, rise = 0) => {
    const r = dressRing(W, y);
    path.push(g.ringPoint(r, a, lift * s, new Vector3()));
    hint.push(new Vector3(Math.sin(a), rise, Math.cos(a)));
  };
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = lerp(0.965, -0.53, t) + 0.49 * ss(0.17, 0, t);
    point(lerp(yb - 0.028 * s, sh, t), a, 0.012 + 0.022 * ss(0.4, 0.08, t));
  }
  // Over the shoulder the normal turns up, then away down the back.
  for (let i = 1; i < m; i++) {
    const t = i / m, k = Math.sin(t * Math.PI);
    point(sh + k * 0.55 * (neckLine(W) - sh), lerp(-0.53, 0.53 - Math.PI, t), 0.011, k * 3.2);
  }
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    point(lerp(yb - 0.028 * s, sh, t), Math.PI - lerp(0.61, -0.53, t), 0.013 + 0.021 * ss(0.4, 0.08, t));
  }
  const half = 0.019 * s, sk = new Skin(), start = g.mark();
  // Ease the run across the crest. A moving shoulder needs the strap
  // to start turning while it still lies on the chest.
  for (const i of [n - 1, n, n + 1, n + m - 1, n + m, n + m + 1]) {
    path[i].lerp(path[i - 1].clone().lerp(path[i + 1], 0.5), 0.43);
    hint[i].lerp(hint[i - 1].clone().lerp(hint[i + 1], 0.5), 0.29);
  }
  const frames = path.map((o, i) => {
    const y = path[Math.min(path.length - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize();
    const x = new Vector3().crossVectors(y, hint[i]).normalize(), z = new Vector3().crossVectors(x, y);
    return { o, x, y, z };
  });
  const profile = [[-1.03, -0.006, 0.19], [-1, 0, 0.57], [-0.92, 0.0014, 0.86], [0, 0.0019, 0.68],
    [0.92, 0.0014, 0.86], [1, 0, 0.57], [1.03, -0.006, 0.19], [-1.03, -0.006, 0.19]];
  let len = 0;
  g.grid(profile.length - 1, frames.length - 1, (i, j) => {
    const { o, x, z } = frames[i], [u, d, k] = profile[j];
    if (j === 0 && i) len += o.distanceTo(path[i - 1]);
    const p = o.clone().addScaledVector(x, u * half).addScaledVector(z, d * s);
    sk.clear(); B.torsoSkin(p, sk);
    return g.vert(p, sk, u * half, len, MAT.leather, [c[0] * k, c[1] * k, c[2] * k, 1], 2.8 + u, len * 160);
  });
  g.smooth(start);

  const { o, x, y, z } = frames[Math.round(n * 0.69)];
  const brass = W.out.buttons ?? [0.78, 0.56, 0.24];
  // Brass slider and pin. All five parts take the same torso weights.
  function bar(dx: number, dy: number, run: number, dir: Vector3) {
    const mark = g.mark(), q = basis(dir, z);
    const p = o.clone().addScaledVector(x, dx * s).addScaledVector(y, dy * s).addScaledVector(z, 0.0045 * s);
    const rings = [-run, run].map(t => ({ c: p.clone().addScaledVector(dir, t * s), q, rx: 0.0032 * s, rz: 0.0025 * s, n: 3, v: t * s }));
    g.tube(rings, 6, { mat: MAT.metal, cap0: true, cap1: true, skin: (_r, _i, _a, _p, out) => B.torsoSkin(o, out),
      col: (_r, _i, _a, out) => { for (let k = 0; k < 3; k++) out[k] = brass[k] * 0.79; } });
    g.smooth(mark);
  }
  for (const side of [-1, 1]) { bar(0, 0.016 * side, 0.024, x); bar(0.022 * side, 0, 0.017, y); }
  bar(0.003, 0, 0.016, y);
}

/** A bag on the left hip, on a strap that goes over the right shoulder. */
export function satchel(W: Wardrobe) {
  const { B, gear: g } = W, c = W.out.satchel, s = B.s;
  if (!c) return;
  const yb = beltY(B);
  shoulderStrap(W, c);
  // the bag: a deep flat box against the hip, its flap a shade darker with a brass catch
  // (behind the hip, where a hanging arm does not go through it)
  const hip = coatRing(B, yb - 0.1 * s), sk = new Skin().one(B.rig.id.hips), top = yb - 0.02 * s, h = 0.19 * s, wd = 0.105 * s, from = g.verts;
  const at = g.ringPoint(hip, 2.2, 0.012 * s, new Vector3()), out = new Vector3(at.x, 0, at.z - hip.c.z).normalize(), along = new Vector3().crossVectors(UP, out);
  const put = (dx: number, y: number, dz: number): Vector3 => new Vector3(at.x, y, at.z).addScaledVector(out, dx * s).addScaledVector(along, dz);
  const secs: Vector3[][] = [];
  for (const [dx, k] of [[0, 0.92], [0.012, 1], [0.06, 1], [0.072, 0.9]] as const) {
    const sec: Vector3[] = [];
    for (const [fy, fz] of [[0, -1], [0, 1], [0.86, 1], [1, 0.8], [1, -0.8], [0.86, -1]] as const) sec.push(put(dx, top - h * (0.5 + (fy - 0.5) * k), fz * wd * k));
    secs.push(sec);
  }
  prism(g, secs, sk, MAT.leather, [c[0], c[1], c[2], 1]);
  const far = new Vector3();
  for (let v = from; v < g.verts; v++) if (g.pos[v * 3 + 1] > top - h * 0.42 && far.set(g.pos[v * 3] - at.x, 0, g.pos[v * 3 + 2] - at.z).dot(out) > 0.05 * s) for (let i = 0; i < 3; i++) g.col[v * 4 + i] *= 0.62;
  const m0 = g.mark(), q = new Quaternion().setFromUnitVectors(UP, out), brass = W.out.buttons ?? [0.78, 0.56, 0.24];
  g.tube([[0.07, 0.004], [0.074, 0.014], [0.08, 0.012], [0.082, 0.004]].map(([dx, r]) => ({ c: put(dx, top - h * 0.44, 0), q, rx: r * s, rz: r * s, v: dx })), 7, { mat: MAT.metal, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(B.rig.id.hips), col: (_r, _i, _a, o) => { o[0] = brass[0]; o[1] = brass[1]; o[2] = brass[2]; } });
  g.smooth(m0);
}

/**
 * An engineer's drawings: a long tube across the back, low at the right hip and high over the left shoulder, on a strap
 * that crosses the chest; and on the strap, over the heart, a small lamp that is lit.
 */
export function plans(W: Wardrobe) {
  const { B, gear: g } = W, c = W.out.plans, s = B.s, M = B.rig.m;
  if (!c) return;
  const yb = beltY(B), sh = M.shY + 0.03 * s, chest = B.rig.id.chest;
  // the strap: from the left shoulder's top to the right hip, front and back
  const ax = 0.085 * s, ay = sh, bx = -0.15 * s, by = yb - 0.02 * s, l = Math.hypot(bx - ax, by - ay);
  decal(W, {
    faces: () => true, lift: 0.0035 * s,
    dist: (x, y) => Math.max(Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / l - 0.016 * s, by - y - 0.03 * s),
    col: (_x, _y, o) => { o[0] = c.col[0] * 0.6; o[1] = c.col[1] * 0.6; o[2] = c.col[2] * 0.6; },
  });
  // the tube: clear of the coat's back by a finger, a hand longer than the back is, a cap at each end
  const back = (y: number, out: Vector3) => g.ringPoint(coatRing(B, y), Math.PI, 0, out);
  const lo = back(yb + 0.05 * s, new Vector3()), hi = back(sh - 0.05 * s, new Vector3()), r = 0.036 * s;
  const a = new Vector3(-0.15 * s, yb + 0.03 * s, lo.z - r - 0.012 * s), b = new Vector3(0.15 * s, sh + 0.085 * s, hi.z - r - 0.012 * s);
  const dir = new Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
  const q = new Quaternion().setFromUnitVectors(UP, dir), m0 = g.mark();
  // [along it 0..1, radius of r, a cap]
  const R: [number, number, number][] = [[0, 0.5, 1], [0.004, 1.08, 1], [0.07, 1.08, 1], [0.072, 1, 0], [0.5, 1, 0], [0.928, 1, 0], [0.93, 1.08, 1], [0.996, 1.08, 1], [1, 0.5, 1]];
  g.tube(R.map(([t, k, cap]) => ({ c: new Vector3().copy(a).addScaledVector(dir, t * len), q, rx: r * k, rz: r * k, v: t * len, s: cap })), Math.max(8, Math.round(14 * B.q)), {
    mat: MAT.leather, cap0: true, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(chest),
    col: (ring, _i, _a, o) => { const k = ring.s ? c.cap : c.col; o[0] = k[0]; o[1] = k[1]; o[2] = k[2]; },
  });
  g.smooth(m0);
  // the lamp: a brass drum on the strap over the heart, its glass a piece of its own (a light is never part of what it is set in)
  const y = lerp(ay, by, 0.36), ring = coatRing(B, y), ang = Math.atan2(lerp(ax, bx, 0.36), 0.1 * s), p = g.ringPoint(ring, ang, 0.006 * s, new Vector3()), px = g.ringPoint(ring, ang + 0.05, 0.006 * s, new Vector3());
  px.sub(p).normalize(); const n = new Vector3().crossVectors(px, UP).normalize(); if (n.z < 0) n.negate();
  const lq = new Quaternion().setFromUnitVectors(UP, n), lr = 0.024 * s, m1 = g.mark();
  g.tube([[0, 0.8], [0.004, 1], [0.03, 1], [0.034, 0.86], [0.034, 0.7]].map(([d, k]) => ({ c: new Vector3().copy(p).addScaledVector(n, d * s), q: lq, rx: lr * k, rz: lr * k, v: d })), 9, {
    mat: MAT.metal, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(chest), col: (_r, _i, _a, o) => { o[0] = c.cap[0]; o[1] = c.cap[1]; o[2] = c.cap[2]; },
  });
  g.smooth(m1);
  const m2 = g.mark();
  g.tube([[0.0345, 0.68], [0.039, 0.5], [0.041, 0.2]].map(([d, k]) => ({ c: new Vector3().copy(p).addScaledVector(n, d * s), q: lq, rx: lr * k, rz: lr * k, v: d })), 9, {
    mat: MAT.glow, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(chest), col: (_r, _i, _a, o) => { o[0] = c.lamp[0]; o[1] = c.lamp[1]; o[2] = c.lamp[2]; },
  });
  g.smooth(m2);
}

/** The peak of a cap (gang.ts makes the cap), and a badge over it. */
export function peak(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.cap, head = B.rig.id.head;
  if (!c?.peak || W.out.guard) return; // the guard's peaked cap is made whole in gang.ts
  const sk = new Skin().one(head), y0 = M.headY + 0.104 * hk, cz = -0.006 * hk, n = Math.max(8, Math.round(18 * B.q)), p = new Vector3(), col = [c.peak[0], c.peak[1], c.peak[2], 1];
  // a stiff shade over the eyes: widest at the front, dipping a little, gone before the ears
  for (const side of [1, -1]) {
    const m0 = g.mark(), base = g.verts;
    for (let i = 0; i <= n; i++) {
      const a = lerp(-1.25, 1.25, i / n), out = 0.062 * hk * Math.pow(Math.cos(a * 1.15), 0.6);
      for (const k of [0, 0.55, 1]) {
        p.set(Math.sin(a) * (0.0855 * hk + out * k), y0 - 0.02 * hk * k * k + side * 0.0012 * hk, cz + Math.cos(a) * (0.104 * hk + out * k));
        g.vert(p, sk, a, k, MAT.leather, col);
      }
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = base + i * 3 + k; if (side > 0) g.quad(a, a + 1, a + 4, a + 3); else g.quad(a, a + 3, a + 4, a + 1); }
    g.smooth(m0);
  }
  const m1 = g.mark(), q = new Quaternion().setFromUnitVectors(UP, new Vector3(0, 0, 1)), brass = W.out.buttons ?? [0.78, 0.56, 0.24];
  g.tube([[0, 0.006], [0.006, 0.019], [0.011, 0.016], [0.013, 0.005]].map(([dz, r]) => ({ c: new Vector3(0, M.headY + 0.158 * hk, cz + (0.102 + dz) * hk), q, rx: r * hk, rz: r * hk * 1.25, v: dz })), 8, { mat: MAT.metal, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(head), col: (_r, _i, _a, o) => { o[0] = brass[0]; o[1] = brass[1]; o[2] = brass[2]; } });
  g.smooth(m1);
}

// ---------------------------------------------------------------- what is in their hands

/** a round bar along a line of points */
function bar(g: Geo, pts: Vector3[], r: number, mat: number, col: number[], ends = true) {
  const m0 = g.mark(), dir = new Vector3();
  const rings: Ring[] = pts.map((c, i) => {
    dir.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize();
    return { c, q: new Quaternion().setFromUnitVectors(UP, dir), rx: r, rz: r, v: i * 0.02 };
  });
  g.tube(rings, 6, { mat, cap0: ends, cap1: ends, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: (_r, _i, _a, o) => { o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; } });
  g.smooth(m0);
}

/**
 * A big copper kettle by its handle, in the grip's space: the fist round the handle's bar at the origin (the bar along +Y,
 * which is forward when the arm hangs), the kettle hanging toward +Z (the knuckles: down), its spout forward.
 */
export function kettleGeo(s = 1): Geo {
  const g = new Geo(), q = new Quaternion().setFromUnitVectors(UP, new Vector3(0, 0, 1));
  const copper = [0.78, 0.34, 0.15], dark = [0.2, 0.09, 0.05], brass = [0.82, 0.6, 0.25];
  // the body, round and broad, a lid with a knob; soot under it
  const m0 = g.mark();
  const R: [number, number][] = [[0.062, 0.004], [0.064, 0.014], [0.074, 0.012], [0.078, 0.05], [0.086, 0.062], [0.1, 0.088], [0.135, 0.108], [0.175, 0.11], [0.215, 0.098], [0.238, 0.076], [0.24, 0.05]];
  g.tube(R.map(([z, r], i) => ({ c: new Vector3(0, 0.005 * s, z * s), q, rx: r * s, rz: r * s, v: z * s, s: i })), 14, {
    mat: MAT.leather, cap0: true, cap1: true, skin: (_r, _i, _a, _p, o) => o.add(0, 1),
    col: (r, _i, _a, o) => { const c = r.s! < 2.5 ? brass : r.s! > 8.5 ? dark : copper, k = r.s === 5 ? 1.25 : 1; o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; },
  });
  g.smooth(m0);
  // the handle: over the top from one side of the lid to the other
  const H: [number, number][] = [[-0.07, 0.09], [-0.082, 0.05], [-0.07, 0.012], [-0.04, 0], [0, 0], [0.04, 0], [0.07, 0.012], [0.082, 0.05], [0.07, 0.09]];
  bar(g, H.map(([y, z]) => new Vector3(0, (y + 0.005) * s, z * s)), 0.0075 * s, MAT.leather, brass);
  // the spout: long, from low on the belly, up and out
  const m1 = g.mark(), S: [number, number, number][] = [[0.085, 0.19, 0.03], [0.13, 0.17, 0.024], [0.17, 0.13, 0.017], [0.2, 0.09, 0.013], [0.225, 0.06, 0.011]], dir = new Vector3();
  g.tube(S.map(([y, z, r], i) => {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
    dir.set(0, b[0] - a[0], b[1] - a[1]).normalize();
    return { c: new Vector3(0, (y + 0.005) * s, z * s), q: new Quaternion().setFromUnitVectors(UP, dir), rx: r * s, rz: r * s, v: i * 0.03 };
  }), 8, { mat: MAT.leather, cap1: true, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: (_r, _i, _a, o) => { o[0] = copper[0]; o[1] = copper[1]; o[2] = copper[2]; } });
  g.smooth(m1);
  return g;
}

/**
 * A station signal, in the grip's space: a round board on a short staff, up +Y, its green face toward +Z (the knuckles: at
 * whoever he holds it up to) and its red face behind.
 */
export function paddleGeo(s = 1): Geo {
  const g = new Geo(), q = new Quaternion().setFromUnitVectors(UP, new Vector3(0, 0, 1));
  bar(g, [-0.09, -0.02, 0.1, 0.2].map((y) => new Vector3(0, y * s, 0)), 0.011 * s, MAT.leather, [0.2, 0.12, 0.07]);
  const green = hex(0x1faa55), red = hex(0xd8291f), white = hex(0xf4f0e6), m0 = g.mark();
  const R: [number, number, number[]][] = [[-0.007, 0.092, red], [-0.007, 0.118, white], [0.007, 0.118, white], [0.007, 0.092, green]];
  g.tube(R.map(([z, r, c], i) => ({ c: new Vector3(0, 0.31 * s, z * s), q, rx: r * s, rz: r * s, v: i * 0.02, s: i })), 16, {
    mat: MAT.cloth, cap0: true, cap1: true, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: (r, _i, _a, o) => { const c = R[r.s!][2]; o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; },
  });
  g.smooth(m0);
  return g;
}

/** Everything of a trade that an outfit asks for, over the kit's clothes. */
export function tradePieces(W: Wardrobe) {
  const o = W.out, s = W.B.s;
  if (W.B.q < 0.6) workwear(W);
  else {
    if (o.apron) apron(W);
    if (o.towel) towel(W);
  }
  if (o.satchel) satchel(W);
  if (o.plans) plans(W);
  if (o.buttons) buttons(W);
  if (o.cap?.peak) peak(W);
  if (o.held === 'kettle') hold(W, kettleGeo(s));
  if (o.held === 'paddle') hold(W, paddleGeo(s));
}

// ---------------------------------------------------------------- who they are

const TEAL = hex(0x1f7f8c), CREAM = hex(0xf2e8cf), INDIGO = hex(0x2b3f8f), GREY_HAIR: RGB = [0.42, 0.42, 0.44];
const PAPER = hex(0xbdb49c), SLATE = hex(0x3a4a55);
const RAIL = hex(0x2a56b0), PIPING = hex(0xd23a2a), BRASS: RGB = [0.82, 0.6, 0.25], HIDE = hex(0x8a5a2e);

/**
 * The story's people by their names in it (quests/people.ts).
 * - Auntie Seven keeps the tea stall in Dragon Gate Square: sixties, short and solid, a face that says kind things as if
 *   they were complaints. A teal tunic with the sleeves pushed up, a cream apron edged in indigo, the kettle in her hand.
 * - Conductor Pang has the door of the train hall at Through-Tower Station: fifties, round, dignified and easily alarmed.
 *   The line's blue coat with brass buttons down its edge, a peaked cap, the ticket bag, the signal in his hand.
 * - Chief Engineer Ma keeps the city standing, and is found in the gauge yard of Dragon Vein: mid fifties, tall, spare
 *   and upright, calm as a good doctor and tired under it. A long coat the colour of drawing paper, big boots, her
 *   drawings in a tube across her back and a small lamp over her heart. Her hands are free: she reads walls with them.
 */
export const NAMED: Readonly<Record<'shan' | 'qiao' | 'mei' | 'ling' | 'seven' | 'pang' | 'ma', GangRole>> = {
  // Shan runs messages between floors. Sleeves out of the way, brass fasteners,
  // a faded bag and the light edge of a high collar against black hair.
  shan: {
    seed: 1283,
    params: { sex: 0, age: 27, height: 1.76, build: -0.26, muscle: 0.54, skin: 0.38, legRatio: 0.26, headScale: 1.01,
      face: { jawWidth: 0.25, chin: 0.21, cheek: 0.18, noseLen: -0.12, noseWidth: 0.13, noseBridge: 0.12, eyeSize: 0.67, eyeTilt: 0.25, eyeSpace: 0.08, lidFold: 0.55, lips: 0.16, mouthWidth: 0.38, brow: 0.23, browTilt: 0.24, fat: 0.06 } },
    outfit: {
      coat: { col: hex(0x27696a), sleeves: hex(0x27474c), trim: hex(0xb78b54), hem: 0.66, flare: 0.066, sleeve: 1.5, sash: hex(0x54382e), belt: hex(0x492a1c) },
      trousers: hex(0x313743), boots: { col: hex(0x50392c), top: 1.35, sole: 0.021 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
      hair: { col: [0.012, 0.009, 0.006], style: 'short', cut: 'parted' }, buttons: BRASS, satchel: hex(0x90522c),
    },
  },
  // Qiao has broad shoulders and a long, closely fastened coat. The silver at
  // his temples and the line of his eyebrows must read in the reverse shot.
  qiao: {
    seed: 1709,
    params: { sex: 0, age: 52, height: 1.72, build: 0.36, muscle: 0.46, skin: 0.47, legRatio: -0.28, headScale: 1.035,
      face: { jawWidth: 0.86, chin: 0.32, cheek: 0.6, noseLen: 0.54, noseWidth: 0.51, noseBridge: 0.45, eyeSize: -0.24, eyeTilt: -0.22, eyeSpace: -0.18, lidFold: 0.48, lips: -0.25, mouthWidth: -0.14, brow: 0.83, browTilt: -0.34, fat: 0.34 } },
    outfit: {
      coat: { col: hex(0x383b4b), trim: hex(0x887862), hem: 0.36, flare: 0.054, sleeve: 1.86, sash: null, belt: hex(0x392c26) },
      trousers: hex(0x272730), boots: { col: hex(0x372823), top: 1.17, sole: 0.025 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
      hair: { col: [0.035, 0.031, 0.028], style: 'short', cut: 'brushed' }, buttons: [0.49, 0.4, 0.26],
    },
  },
  mei: {
    seed: 1857,
    params: { sex: 1, age: 42, height: 1.61, build: 0.08, muscle: 0.32, skin: 0.33, legRatio: 0.06, headScale: 1.01,
      face: { jawWidth: -0.35, chin: -0.36, cheek: 0.66, noseLen: -0.24, noseWidth: -0.48, noseBridge: 0.05, eyeSize: 0.31, eyeTilt: 0.57, eyeSpace: 0.1, lidFold: 0.23, lips: 0.26, mouthWidth: -0.12, brow: -0.4, browTilt: 0.37, fat: 0.14 } },
    outfit: {
      coat: { col: hex(0x893744), trim: hex(0xca9a63), hem: 0.57, flare: 0.072, sleeve: 1.38, sash: hex(0x542633), belt: null },
      trousers: hex(0x2d2e37), boots: { col: hex(0x422922), top: 1.46, sole: 0.015 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
      hair: { col: [0.025, 0.015, 0.012], style: 'bun' }, apron: { col: hex(0x51485a), edge: hex(0xf2cd89) },
    },
  },
  ling: {
    seed: 67,
    params: { sex: 1, age: 19, height: 1.58, build: -0.47, muscle: 0.38, skin: 0.36, legRatio: 0.2, headScale: 1.025,
      face: { jawWidth: -0.58, chin: -0.42, cheek: 0.1, noseLen: -0.51, noseWidth: -0.2, noseBridge: -0.5, eyeSize: 0.8, eyeTilt: 0.35, eyeSpace: 0.25, lidFold: 0.3, lips: 0.3, mouthWidth: -0.1, brow: -0.8, browTilt: 0.15, fat: 0.32 } },
    outfit: {
      coat: { col: hex(0xca8c28), trim: hex(0x78472d), hem: 0.69, flare: 0.074, sleeve: 1.72, sash: null, belt: hex(0x514437) },
      trousers: hex(0x353541), boots: { col: hex(0x532719), top: 1.05, sole: 0.025 }, bracers: null, scarf: { col: hex(0x1c655e), tail: 0.3 }, hat: null, sword: false, hook: false,
      hair: { col: [0.016, 0.013, 0.012], style: 'long', cut: 'parted' }, hood: hex(0xca8c28),
    },
  },
  ma: {
    seed: 929,
    params: { sex: 1, age: 54, height: 1.71, build: -0.35, muscle: 0.25, skin: 0.33, legRatio: 0.3, headScale: 1.0,
      face: { jawWidth: -0.3, chin: 0.2, cheek: 0.65, noseLen: 0.3, noseWidth: -0.35, noseBridge: 0.45, eyeSize: 0.3, eyeTilt: 0.1, eyeSpace: -0.05, lidFold: 0.65, lips: -0.1, mouthWidth: 0.15, brow: -0.45, browTilt: -0.2, fat: -0.25 } },
    outfit: {
      coat: { col: PAPER, trim: SLATE, hem: 0.4, flare: 0.035, sleeve: 1.8, sash: null, belt: [0.06, 0.04, 0.028] },
      trousers: [0.04, 0.042, 0.048], boots: { col: [0.05, 0.034, 0.024], top: 1.05, sole: 0.036 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
      hair: { col: [0.2, 0.2, 0.215], style: 'bun' }, buttons: BRASS, plans: { col: HIDE, cap: BRASS, lamp: [1, 0.74, 0.34] },
    },
  },
  seven: {
    seed: 707,
    params: { sex: 1, age: 64, height: 1.53, build: 0.55, muscle: 0.1, skin: 0.4, legRatio: -0.35, headScale: 1.04,
      face: { jawWidth: 0.55, chin: -0.2, cheek: 0.5, noseLen: -0.2, noseWidth: 0.45, noseBridge: -0.3, eyeSize: -0.25, eyeTilt: 0.15, eyeSpace: 0.1, lidFold: 0.5, lips: -0.2, mouthWidth: 0.35, brow: 0.45, browTilt: 0.55, fat: 0.55 } },
    outfit: {
      coat: { col: TEAL, trim: INDIGO, hem: 0.5, flare: 0.09, sleeve: 1.3, sash: CREAM, belt: null },
      trousers: [0.03, 0.03, 0.04], boots: { col: [0.03, 0.03, 0.035], top: 1.9, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
      hair: { col: GREY_HAIR, style: 'bun' }, apron: { col: CREAM, edge: INDIGO }, towel: { col: hex(0xf7f3ea), stripe: PIPING }, held: 'kettle',
    },
  },
  pang: {
    seed: 818,
    params: { sex: 0, age: 55, height: 1.66, build: 0.8, muscle: -0.1, skin: 0.38, legRatio: -0.15, headScale: 1.05,
      face: { jawWidth: 0.35, chin: -0.35, cheek: 0.2, noseLen: 0.1, noseWidth: 0.3, noseBridge: 0.2, eyeSize: 0.3, eyeTilt: -0.2, eyeSpace: -0.1, lidFold: 0.2, lips: 0.1, mouthWidth: -0.25, brow: -0.2, browTilt: -0.55, fat: 0.85 } },
    outfit: {
      coat: { col: RAIL, trim: PIPING, hem: 0.5, flare: 0.07, sleeve: 1.84, sash: null, belt: [0.05, 0.04, 0.035] },
      trousers: hex(0x1b2a4a), boots: { col: [0.025, 0.022, 0.02], top: 1.3, sole: 0.02 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
      hair: { col: [0.09, 0.09, 0.095], style: 'bald' }, cap: { col: RAIL, band: PIPING, peak: [0.03, 0.03, 0.035] }, buttons: BRASS, satchel: HIDE, held: 'paddle',
    },
  },
};
export type NamedId = keyof typeof NAMED;

/** The noodle-house exchange is filmed at arm's length, down to the hands.
 * Use one continuous body for each principal from the walk through the cut. */
export function storyTier(id: string, screen: 'phone' | 'desktop'): Tier {
  const lead = id === 'shan' || id === 'qiao';
  return screen === 'desktop' ? (lead ? 'hero' : 'heroPhone') : (lead ? 'heroPhone' : 'npc');
}
