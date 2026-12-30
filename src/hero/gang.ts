// The Golden Carp Boys, who take the toll on every road out: what they wear over the kit's own clothes, what they carry, and
// who they are. Loud in daylight, so that they are seen across a square: orange and red, a gold fish on the back. Each kind
// has an outline of its own at twenty metres: the Cleaver Boy bare-armed and broad with a chopper as wide as his head, the
// Toll Shooter long and narrow in a knee coat and a round cap, with a gun as tall as his shoulder, the Runner a boy in pale
// trousers with nothing in his hands and a band round his head, the Red Pole a head taller than anybody, in a coat to the
// shin, with one arm of bright metal.
// Invented people, from numbers. What they hold is part of their own mesh (skinned to the hand), so it costs no draw.
import { Quaternion, Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin, type Ring } from './geo';
import { beltY, prism, type Outfit, type RGB, type Wardrobe } from './garments';
import type { BodyParams, FaceParams } from './params';
import { clamp, lerp, spl, ss } from './rng';
import { sockets } from './skeleton';
import { livery } from './livery';
import { DEAD, deadCap, pigtail, talisman } from './dead';
import { atOnce } from '../core/breath';
import { guard, laid, pad } from './guard';
import { serviceCap } from './service-cap';
import { riot } from './riot';
import { aerial, beamGeo, faceplate, fins, helmet, neon, NEON, smgGeo, vest, vibroGeo, visor } from './visors';
import { butterflyGeo, knifeGeo, coil, dartGeo, flags, guandaoGeo, lanternGeo, OPERA, plumes, pompoms, wings, yoke } from './opera';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
/** the gang's colours, as the eye sees them in the sun */
export const CARP = { gold: hex(0xdc9831), orange: hex(0xc45420), red: hex(0xa92720), deep: hex(0x6e1c19), cream: hex(0xf1e3c0), ink: hex(0x2a2224) };

// ---------------------------------------------------------------- the fish

type P2 = [number, number];
/** circles that make up the fish, as it is drawn 0.26 m long: [x, y, r]. x is to the right of somebody looking at the back. */
const FISH: [number, number, number][] = [];
const EYE: [number, number, number] = [0, 0, 0.0065];
{
  // the back's line, tail to nose: a carp leaping up to the right
  const A: P2 = [-0.082, -0.07], B: P2 = [0.03, -0.075], C: P2 = [0.082, 0.066];
  const at = (t: number): P2 => [(1 - t) * (1 - t) * A[0] + 2 * t * (1 - t) * B[0] + t * t * C[0], (1 - t) * (1 - t) * A[1] + 2 * t * (1 - t) * B[1] + t * t * C[1]];
  /** the side its back fin is on */
  const out = (t: number): P2 => { const a = at(Math.max(0, t - 0.02)), b = at(Math.min(1, t + 0.02)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const wide = (t: number) => spl([[0, 0.011], [0.18, 0.016], [0.45, 0.035], [0.7, 0.041], [0.88, 0.034], [1, 0.017]], t);
  for (let i = 0; i <= 26; i++) { const t = i / 26, c = at(t); FISH.push([c[0], c[1], wide(t)]); }
  const leaf = (a: P2, b: P2, r: [number, number, number]) => { for (let i = 0; i <= 6; i++) { const t = i / 6; FISH.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), spl([[0, r[0]], [0.5, r[1]], [1, r[2]]], t)]); } };
  const off = (t: number, d: number): P2 => { const c = at(t), n = out(t); return [c[0] + n[0] * d, c[1] + n[1] * d]; };
  // the tail, in two blades
  leaf(A, [A[0] - 0.062, A[1] + 0.04], [0.009, 0.02, 0.005]); leaf(A, [A[0] - 0.05, A[1] - 0.042], [0.009, 0.019, 0.005]);
  // the fin on its back, and two under it
  leaf(off(0.36, 0.03), off(0.66, 0.062), [0.006, 0.017, 0.004]);
  leaf(off(0.74, -0.03), off(0.6, -0.074), [0.006, 0.013, 0.003]); leaf(off(0.34, -0.022), off(0.22, -0.05), [0.005, 0.01, 0.003]);
  const e = off(0.9, 0.009); EYE[0] = e[0]; EYE[1] = e[1];
}
/** how far outside the fish a point is, in the drawing's metres (inside: less than 0) */
function fish(x: number, y: number): number {
  let d = 1;
  for (const c of FISH) d = Math.min(d, Math.hypot(x - c[0], y - c[1]) - c[2]);
  return Math.max(d, EYE[2] - Math.hypot(x - EYE[0], y - EYE[1]));
}

/**
 * The fish on the back of the coat. It is cut out of the coat's own surface, a small step finer and a hair's breadth above
 * it, with the coat's own weights: so it bends with the back and never comes through it.
 */
export function carp(W: Wardrobe) {
  const { B, gear: g } = W, c = W.out.carp, coat = W.coat;
  if (!c || !coat) return;
  const s = B.s, M = B.rig.m, w = coat.nu + 1, k = (c.size * s) / 0.26, yc = lerp(beltY(B) + 0.07 * s, M.shY, 0.54), cell = B.q > 0.4 ? 0.0085 : 0.012, soft = cell * 0.4, m0 = g.mark();
  const P = g.pos, N = g.nrm, C = g.col, sk = new Skin(), p = new Vector3(), n = new Vector3();
  for (let i = 0; i < coat.rows - 1; i++) for (let j = 0; j < coat.nu; j++) {
    const q4 = [coat.base + i * w + j, coat.base + i * w + j + 1, coat.base + (i + 1) * w + j + 1, coat.base + (i + 1) * w + j];
    // only the back, and only where the fish can be
    if (q4.some((v) => N[v * 3 + 2] > -0.35) || q4.every((v) => Math.abs(P[v * 3]) > 0.15 * k || Math.abs(P[v * 3 + 1] - yc) > 0.13 * k)) continue;
    const nx = Math.max(1, Math.ceil(Math.abs(P[q4[1] * 3] - P[q4[0] * 3]) / cell)), ny = Math.max(1, Math.ceil(Math.abs(P[q4[3] * 3 + 1] - P[q4[0] * 3 + 1]) / cell));
    const made = new Map<number, number>(), cover = new Float32Array((nx + 1) * (ny + 1));
    const mix = (a: ArrayLike<number>, o: number, size: number, u: number, v: number): number => (a[q4[0] * size + o] * (1 - u) + a[q4[1] * size + o] * u) * (1 - v) + (a[q4[3] * size + o] * (1 - u) + a[q4[2] * size + o] * u) * v;
    for (let b = 0; b <= ny; b++) for (let a = 0; a <= nx; a++) cover[b * (nx + 1) + a] = ss(soft, -soft, fish(-mix(P, 0, 3, a / nx, b / ny) / k, (mix(P, 1, 3, a / nx, b / ny) - yc) / k) * k);
    const vert = (a: number, b: number): number => {
      const key = b * (nx + 1) + a, had = made.get(key);
      if (had !== undefined) return had;
      const u = a / nx, v = b / ny, in0 = cover[key];
      n.set(mix(N, 0, 3, u, v), mix(N, 1, 3, u, v), mix(N, 2, 3, u, v)).normalize();
      p.set(mix(P, 0, 3, u, v), mix(P, 1, 3, u, v), mix(P, 2, 3, u, v)).addScaledVector(n, 0.003 * s + 0.001 * s * in0);
      sk.clear();
      [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v].forEach((wt, e) => { for (let x = 0; x < 4; x++) sk.add(g.si[q4[e] * 4 + x], g.sw[q4[e] * 4 + x] * wt); });
      // scales: rows of them across the body, a little darker
      const scale = 0.84 + 0.16 * Math.sin((p.x * 0.8 + p.y) * 150 / k) * Math.sin((p.x - p.y * 0.8) * 150 / k);
      const id = g.vert(p, sk, p.x, p.y, MAT.cloth, [lerp(mix(C, 0, 4, u, v), c.col[0] * scale, in0), lerp(mix(C, 1, 4, u, v), c.col[1] * scale, in0), lerp(mix(C, 2, 4, u, v), c.col[2] * scale, in0), 1]);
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
  void m0;
}

// ---------------------------------------------------------------- small things worn

/** Cloth wound round the forearms, wrist to below the elbow. */
export function wraps(W: Wardrobe) {
  const { B, gear: g } = W, s = B.s, c = W.out.wraps;
  if (!c) return;
  for (const sd of ['L', 'R'] as const) {
    // (under a long sleeve only what comes out of the cuff: further up it came through the cloth in spots)
    const from = Math.max(1.4, W.out.coat.sleeve - 0.07), m0 = g.mark(), sts = [from, from + 0.02, ...[1.5, 1.6, 1.7, 1.8, 1.88].filter((t) => t > from + 0.04), 1.93, 1.94], last = sts.length - 1;
    const rings = sts.map((t, i) => ({ ...B.limbRing('arm', sd, t, (i === 0 || i === last ? 0.001 : W.out.coat.sleeve < 0.6 ? 0.0125 : 0.0065) * s), s: t }));
    g.tube(rings, Math.max(8, Math.round(16 * B.q)), {
      mat: MAT.cloth, skin: (r, _i, _a, _p, o) => B.limbSkin('arm', sd, r.s!, o),
      // the turns of the cloth, one over the next
      col: (r, _i, a, o) => { const turn = 0.82 + 0.18 * Math.sin(r.s! * 62 + a); o[0] = c[0] * turn; o[1] = c[1] * turn; o[2] = c[2] * turn; },
      disp: (r, i, a) => (i === 0 || i === last ? 0 : 0.0018 * s * Math.sin(r.s! * 62 + a)),
    });
    g.smooth(m0);
  }
}

/** A round flat-topped cap, a band in another colour round its foot. */
export function cap(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.cap, head = B.rig.id.head;
  if (!c) return;
  if (W.out.guard && c.peak) return serviceCap(W);
  const m0 = g.mark(), q = new Quaternion();
  // [height over the head bone, width, depth] in head units: turned in at the foot, flat on top with a soft edge
  const R = [[0.1, 0.079, 0.097], [0.098, 0.0865, 0.105], [0.124, 0.088, 0.1065], [0.128, 0.0865, 0.105], [0.186, 0.086, 0.104], [0.197, 0.08, 0.098], [0.2, 0.066, 0.082]];
  const rings: Ring[] = R.map(([y, rx, rz], i) => ({ c: new Vector3(0, M.headY + y * hk, -0.006 * hk), q, rx: rx * hk, rz: rz * hk, v: y * hk, s: i }));
  g.tube(rings, Math.max(12, Math.round(28 * B.q)), {
    mat: MAT.cloth, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(head),
    col: (r, _i, _a, o) => { const col = r.s! < 2.5 ? c.band : c.col; o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; },
  });
  g.smooth(m0);
  // a button on the crown
  const m1 = g.mark(), top = M.headY + 0.2 * hk;
  g.tube([[0, 0.012], [0.008, 0.013], [0.014, 0.007]].map(([y, r]) => ({ c: new Vector3(0, top + y * hk, -0.006 * hk), q, rx: r * hk, rz: r * hk, v: y })), 8, { mat: MAT.cloth, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(head), col: (_r, _i, _a, o) => { o[0] = c.band[0]; o[1] = c.band[1]; o[2] = c.band[2]; } });
  g.smooth(m1);
}

// ---------------------------------------------------------------- what they carry

const STEEL = [0.56, 0.58, 0.6, 1], BRIGHT = [0.9, 0.91, 0.92, 1], IRON = [0.1, 0.1, 0.11, 1], BRASS = [0.78, 0.56, 0.24, 1];

/** A chopper, in the grip's space: the fist at the origin, the blade up +Y, its edge toward +Z. Wide enough to read as one from across a street. */
export function chopperGeo(s = 1): Geo {
  const g = new Geo(), sk = new Skin().one(0), q = new Quaternion();
  const y0 = 0.07 * s, L = 0.33 * s, th = 0.0032 * s, back = -0.03 * s, from = g.verts;
  // the blade: a slab with a belly, its top corner cut off
  const secs: Vector3[][] = [];
  for (const [t, edge] of [[0, 0.03], [0.05, 0.088], [0.45, 0.108], [0.86, 0.1], [1, 0.046]] as const) {
    const y = y0 + L * t, ze = edge * s;
    secs.push([new Vector3(-th, y, back), new Vector3(th, y, back), new Vector3(th * 0.8, y, lerp(back, ze, 0.78)), new Vector3(0, y, ze), new Vector3(-th * 0.8, y, lerp(back, ze, 0.78))]);
  }
  prism(g, secs, sk, MAT.metal, STEEL);
  // the ground edge is bright; the back keeps the forge's black
  for (let v = from; v < g.verts; v++) { const z = g.pos[v * 3 + 2] / s, c = z > 0.07 ? BRIGHT : z < -0.02 ? IRON : STEEL; for (let i = 0; i < 3; i++) g.col[v * 4 + i] = c[i]; }
  // the handle, bound in cord, a brass collar over it and a ring at its end
  const m0 = g.mark(), grip: Ring[] = [];
  for (let i = 0; i <= 8; i++) { const y = lerp(-0.07, 0.06, i / 8) * s; grip.push({ c: new Vector3(0, y, 0), q, rx: 0.0135 * s, rz: 0.017 * s, v: y }); }
  g.tube(grip, 8, { mat: MAT.wool, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: (_r, _i, _a, o) => { o[0] = CARP.red[0]; o[1] = CARP.red[1]; o[2] = CARP.red[2]; }, disp: (r, _i, a) => 0.0012 * s * Math.sin(r.v * 420 + a * 2), cap0: true });
  g.smooth(m0);
  const m1 = g.mark();
  g.tube([[0.056, 0.017], [0.06, 0.02], [0.072, 0.02], [0.076, 0.012]].map(([y, r]) => ({ c: new Vector3(0, y * s, 0), q, rx: r * s * 0.8, rz: r * s, v: y })), 8, { mat: MAT.metal, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: (_r, _i, _a, o) => { o[0] = BRASS[0]; o[1] = BRASS[1]; o[2] = BRASS[2]; } });
  g.smooth(m1);
  const m2 = g.mark(), ring: Ring[] = [], up = new Vector3(1, 0, 0);
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2, c = new Vector3(0, (-0.088 + 0.018 * Math.cos(a)) * s, 0.018 * Math.sin(a) * s); ring.push({ c, q: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(0, -Math.sin(a), Math.cos(a))), rx: 0.004 * s, rz: 0.004 * s, v: a * 0.018 }); }
  void up;
  g.tube(ring, 5, { mat: MAT.metal, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: (_r, _i, _a, o) => { o[0] = BRASS[0]; o[1] = BRASS[1]; o[2] = BRASS[2]; } });
  g.smooth(m2);
  return g;
}

/**
 * The toll gun, in the grip's space: the right fist round the neck of the stock at the origin, the barrel up +Y, its belly
 * (the side that faces the ground when it is fired) toward +Z. A long, old thing with brass bands and a bell mouth.
 */
export function tollGunGeo(s = 1): Geo {
  const g = new Geo(), q = new Quaternion(), one = (_r: Ring, _i: number, _a: number, _p: Vector3, o: Skin) => { o.add(0, 1); };
  const tint = (c: number[]) => (_r: Ring, _i: number, _a: number, o: number[]) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; };
  const wood = [CARP.deep[0] * 0.8, CARP.deep[1] * 0.8, CARP.deep[2] * 0.8];
  // the stock: narrow at the fist, deep at the shoulder, dropping away from the barrel's line
  const m0 = g.mark();
  g.tube([[-0.4, 0.016, 0.05, 0.052], [-0.39, 0.019, 0.058, 0.052], [-0.3, 0.019, 0.05, 0.04], [-0.14, 0.017, 0.032, 0.02], [-0.04, 0.016, 0.022, 0.008], [0.06, 0.018, 0.024, 0.006], [0.3, 0.018, 0.022, 0.01], [0.52, 0.016, 0.018, 0.01], [0.54, 0.01, 0.01, 0.008]]
    .map(([y, rx, rz, z]) => ({ c: new Vector3(0, y * s, z * s), q, rx: rx * s, rz: rz * s, n: 2.6, v: y * s })), 10, { mat: MAT.leather, skin: one, col: tint(wood), cap0: true, cap1: true });
  g.smooth(m0);
  // the barrel, with a bell at its mouth
  const m1 = g.mark();
  g.tube([[0, 0.014], [0.2, 0.0135], [0.7, 0.012], [0.9, 0.012], [0.95, 0.016], [0.985, 0.026], [0.99, 0.022], [0.96, 0.012]].map(([y, r]) => ({ c: new Vector3(0, y * s, -0.012 * s), q, rx: r * s, rz: r * s, v: y * s })), 10, { mat: MAT.metal, skin: one, col: tint(IRON), cap0: true });
  g.smooth(m1);
  // brass: three bands, the lock by the fist, the guard under it
  for (const [y, r] of [[0.08, 0.021], [0.34, 0.02], [0.56, 0.017], [0.9, 0.0165]]) {
    const m2 = g.mark();
    g.tube([[-0.012, -0.002], [-0.009, 0.003], [0.009, 0.003], [0.012, -0.002]].map(([dy, dr]) => ({ c: new Vector3(0, (y + dy) * s, (y > 0.5 ? -0.012 : -0.002) * s), q, rx: (r + dr) * s, rz: (r + dr + (y > 0.5 ? 0 : 0.006)) * s, v: dy * s })), 10, { mat: MAT.metal, skin: one, col: tint(BRASS) });
    g.smooth(m2);
  }
  const m3 = g.mark(), bq = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(-1, 0, 0));
  g.tube([[0, 0.012], [0.004, 0.02], [0.012, 0.02], [0.016, 0.012]].map(([x, r]) => ({ c: new Vector3((-0.014 - x) * s, 0.07 * s, -0.012 * s), q: bq, rx: r * s, rz: r * 1.6 * s, n: 4, v: x * s })), 8, { mat: MAT.metal, skin: one, col: tint(BRASS), cap1: true });
  g.smooth(m3);
  return g;
}

/** Puts something made in the grip's space into the right hand for good: part of `into`, moving with the hand's bone. */
export function hold(W: Wardrobe, thing: Geo, side: 'L' | 'R' = 'R') {
  const g = W.gear, rig = W.B.rig, hand = rig.id[`hand${side}`], sp = sockets(rig)[`grip${side}`];
  const q = rig.restQ[hand].clone().multiply(sp.q), at = sp.pos.clone().applyQuaternion(rig.restQ[hand]).add(rig.restPos[hand]);
  const base = g.verts, v = new Vector3(), sk = new Skin().one(hand);
  for (let i = 0; i < thing.verts; i++) {
    v.set(thing.pos[i * 3], thing.pos[i * 3 + 1], thing.pos[i * 3 + 2]).applyQuaternion(q).add(at);
    const id = g.vert(v, sk, thing.uv[i * 2], thing.uv[i * 2 + 1], thing.mat[i], [thing.col[i * 4], thing.col[i * 4 + 1], thing.col[i * 4 + 2], thing.col[i * 4 + 3]]);
    g.uv1[2 * id] = -1; // weapon signal, see materials.ts
    g.setNormal(id, v.set(thing.nrm[i * 3], thing.nrm[i * 3 + 1], thing.nrm[i * 3 + 2]).applyQuaternion(q));
  }
  for (const i of thing.idx) g.idx.push(base + i);
}

/** A band of cloth round the head over the brow, knotted behind, its two ends hanging to the nape. */
export function headband(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.band, head = B.rig.id.head;
  if (!c) return;
  const q = new Quaternion(), tint = (_r: Ring, _i: number, _a: number, o: number[]) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }, one = (_r: Ring, _i: number, _a: number, _p: Vector3, o: Skin) => { o.one(head); };
  const m0 = g.mark();
  // The cooks' cuts lie flat under linen. Follow the brow back over the temples,
  // leaving the wider wrap over the runners' loose locks.
  const pressed = !!W.out.hair.cut, hemmed = pressed && !!W.out.apron;
  // Only a cook wears turned hems. The docker's single wrap stays snug
  // and simple under the straps, leaving room for the drum and its buckles.
  const rows = hemmed
    ? [[.076, .086, .106], [.078, .0875, .108], [.080, .088, .1078],
      [.089, .087, .104], [.094, .085, .1015], [.103, .084, .100],
      [.112, .079, .094], [.114, .077, .092]]
    : pressed ? [[.068, .085, .1055], [.074, .089, .108], [.103, .085, .101], [.112, .078, .093]]
    : [[.066, .084, .103], [.073, .0925, .1115], [.108, .0945, .1135], [.115, .086, .105]];
  const rings = rows.map(([y, rx, rz]) => ({ c: new Vector3(0, M.headY + y * hk, -.006 * hk), q, rx: rx * hk, rz: rz * hk, v: y * hk }));
  g.tube(rings, Math.max(hemmed ? 16 : 12, Math.round(24 * B.q)), {
    mat: MAT.cloth, col: hemmed ? (r, i, a, o) => {
      tint(r, i, a, o);
      // The turned hem traps a little grime. Where damp linen is pulled
      // tight across the temples the weave darkens again.
      const height = r.v / hk, sweat = (.5 + .5 * Math.sin(5 * a + .6)) * ss(.106, .077, height);
      const edge = height < .077 || height > .113, under = Math.abs(height - .094) < .001;
      const k = (edge ? .68 : under ? .82 : 1) - .13 * sweat;
      o[0] *= k; o[1] *= k; o[2] *= k;
    } : tint, turns: .59 * hk,
    skin: (r, _i, angle, p, sk) => {
      // Slightly off level where the two ends gather at the back.
      const gather = (.5 - .5 * Math.cos(angle)) ** 3;
      p.y += .002 * hk * Math.sin(angle) + (.092 * hk - r.v) * .36 * gather;
      if (hemmed) {
        const line = ss(.076, .094, r.v / hk) * ss(.114, .094, r.v / hk);
        p.y += hk * (.0016 * Math.sin(2 * angle + .4) + .0029 * line * Math.sin(3 * angle - .6));
        // The polygon runs inside the elliptical arc between samples.
        p.z += .0016 * hk * Math.max(0, Math.cos(angle));
      }
      sk.one(head);
    },
  });
  g.smooth(m0);
  // the knot, and the ends: flat, a little apart, the wind's to keep still
  const back = (-.006 - (pressed ? .101 : .11)) * hk, y0 = M.headY + .092 * hk;
  const m1 = g.mark();
  g.tube([[0, 0.006], [0.008, 0.016], [0.02, 0.016], [0.028, 0.006]].map(([z, r]) => ({ c: new Vector3(0, y0, back - z * hk), q: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(0, 0, -1)), rx: r * hk * 1.3, rz: r * hk, v: z })), 6, { mat: MAT.cloth, skin: one, col: tint, cap1: true });
  g.smooth(m1);
  for (const sx of [-1, 1]) {
    const m2 = g.mark(), rings: Ring[] = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4; rings.push({ c: new Vector3(sx * (0.008 + 0.022 * t) * hk, y0 - 0.2 * t * hk, back - (0.016 + 0.02 * Math.sin(t * 2.2)) * hk), q: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(sx * 0.12, -1, 0).normalize()), rx: lerp(0.012, 0.016, t) * hk, rz: 0.0028 * hk, v: t }); }
    g.tube(rings, 6, { mat: MAT.cloth, skin: one, col: tint, cap1: true });
    g.smooth(m2);
  }
}

/** Over a machine's arm (hero.ts makes the arm itself of metal): a plate on the shoulder, a ring at the elbow and the wrist, and a rib down the forearm. */
export function chromeArm(W: Wardrobe) {
  const { B, gear: g } = W, s = B.s, c = W.out.chrome;
  if (!c) return;
  const nu = Math.max(8, Math.round(14 * B.q)), skin = (r: Ring, _i: number, _a: number, _p: Vector3, o: Skin) => { B.limbSkin('arm', 'R', r.s!, o); };
  const tube = (sts: number[], off: number[], col: RGB) => {
    const m = g.mark();
    g.tube(sts.map((t, i) => ({ ...B.limbRing('arm', 'R', t, off[i] * s), s: t })), nu, { mat: MAT.metal, skin, col: (_r, _i, _a, o) => { o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; } });
    g.smooth(m);
  };
  // the shoulder: three brass lames, each over the next lower one, with a rubbed edge; then the rings
  const dull: RGB = [c.plate[0] * 0.55, c.plate[1] * 0.5, c.plate[2] * 0.45];
  for (const [t, w, h, off] of [[0.52, 0.062, 0.034, -0.002], [0.36, 0.068, 0.036, 0.003], [0.14, 0.078, 0.058, 0.008]])
    pad(g, laid(W).cap('R', t, off), { w: w * s, h: h * s, n: 3.4, thick: 0.008 * s, crown: 0.003 * s, mat: MAT.metal, col: dull, edge: c.plate, scuff: 1.2, skin: (_p, o) => { B.limbSkin('arm', 'R', Math.max(0.2, t), o); }, seg: 18 });
  tube([0.9, 0.92, 0.96, 1.04, 1.08, 1.1], [0.002, 0.014, 0.018, 0.018, 0.014, 0.002], c.plate);
  tube([1.78, 1.8, 1.84, 1.9, 1.92], [0.002, 0.011, 0.013, 0.011, 0.002], c.plate);
  for (const t of [1.22, 1.36, 1.5, 1.64]) tube([t - 0.035, t - 0.025, t + 0.025, t + 0.035], [0.001, 0.006, 0.006, 0.001], [c.col[0] * 0.35, c.col[1] * 0.35, c.col[2] * 0.37]);
}

/** Everything of the gang's that an outfit asks for, over the kit's clothes. */
export const gangPieces = (W: Wardrobe): void => atOnce(gangWork(W));
/** the same piece by piece (hero.ts, creating) */
export function* gangWork(W: Wardrobe, issue?: () => void): Generator<undefined, void> {
  const o = W.out, s = W.B.s;
  livery(W);
  if (o.carp) { yield; carp(W); }
  if (o.wraps) { yield; wraps(W); }
  if (o.cap) { yield; cap(W); }
  if (o.band) { yield; headband(W); }
  if (o.chrome) { yield; chromeArm(W); }
  if (o.held === 'chopper') { yield; hold(W, chopperGeo(s * 1.08)); }
  if (o.held === 'longgun') { yield; hold(W, tollGunGeo(s)); }
  // the Neon Visors' (visors.ts)
  if (o.vest) { yield; vest(W); }
  if (o.neon) { yield; neon(W); }
  if (o.helmet) { yield; helmet(W); }
  if (o.riot) { yield; riot(W); }
  if (o.guard) {
    if (issue) issue();
    else yield* guard(W);
  }
  if (o.visor) { yield; visor(W); }
  if (o.held === 'vibro') { yield; hold(W, vibroGeo(o.visor?.glow ?? NEON.light, s)); }
  if (o.held === 'smg') { yield; hold(W, smgGeo(o.visor?.glow ?? NEON.light, s)); }
  if (o.faceplate) { yield; faceplate(W); }
  if (o.fins) { yield; fins(W); }
  if (o.aerial) { yield; aerial(W); }
  if (o.held === 'beam') { yield; hold(W, beamGeo(o.visor?.glow ?? NEON.frost, s)); }
  // (a sword as long as a leg of 1.75 m, for a man of 1.95: no longer for his height)
  if (o.held === 'sabre') { yield; hold(W, vibroGeo(o.faceplate?.glow ?? NEON.hawk, Math.min(s, 1.06), 0.98, 1.3)); }
  // the jiangshi's (dead.ts)
  if (o.deadCap) { yield; deadCap(W); }
  if (o.pigtail) { yield; pigtail(W); }
  if (o.talisman) { yield; talisman(W); }
  // the Painted Faces' (opera.ts)
  if (o.yoke) { yield; yoke(W); }
  if (o.flags) { yield; flags(W); }
  if (o.coil) { yield; coil(W); }
  if (o.wings) { yield; wings(W); }
  if (o.plumes) { yield; plumes(W); }
  if (o.pompoms) { yield; pompoms(W); }
  if (o.held === 'butterfly') { yield; hold(W, butterflyGeo(o.mask?.paint ?? OPERA.crimson, s)); }
  if (o.held === 'knives') { yield; for (const side of ['R', 'L'] as const) hold(W, knifeGeo(s), side); }
  if (o.held === 'dart') { yield; hold(W, dartGeo(o.mask?.paint ?? OPERA.rose, o.coil ?? OPERA.hemp, s)); }
  if (o.held === 'lantern') { yield; hold(W, lanternGeo(o.mask?.glow ?? OPERA.violet, s)); }
  // (a man of two metres is not given a longer pole for it)
  if (o.held === 'guandao') { yield; hold(W, guandaoGeo(o.mask?.paint ?? OPERA.scarlet, Math.min(s, 1.06))); }
}

// ---------------------------------------------------------------- who they are

export interface GangRole { params: Partial<Omit<BodyParams, 'face'>> & { face?: Partial<FaceParams> }; seed: number; outfit: Outfit }
const HAIR: RGB = [0.014, 0.012, 0.012];

/** A Cleaver Boy's clothes: a short jacket with the sleeves torn off, a sash, loose trousers in boots. */
const cleaver = (coat: RGB, trim: RGB, sash: RGB, legs: RGB, hair: Outfit['hair']['style']): Outfit => ({
  coat: { col: coat, trim, hem: 0.84, flare: 0.07, sleeve: 0.2, sash, belt: null },
  trousers: legs, boots: { col: CARP.ink, top: 1.5, sole: 0.02 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: hair }, carp: { col: CARP.gold, size: 0.33 }, wraps: CARP.cream, held: 'chopper',
});
/** A Toll Shooter's: a coat to the knee, shut with a broad gold sash, and the cap of the men who take the toll. */
const shooter = (coat: RGB, legs: RGB): Outfit => ({
  coat: { col: coat, trim: CARP.gold, hem: 0.5, flare: 0.11, sleeve: 1.72, sash: CARP.gold, belt: null },
  trousers: legs, boots: { col: CARP.ink, top: 1.2, sole: 0.02 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: 'short' }, carp: { col: CARP.gold, size: 0.35 }, cap: { col: coat, band: CARP.gold }, held: 'longgun',
});

/** A Runner's: a boy's short jacket, pale trousers and soft shoes to run in, a band round his head, nothing in his hands. */
const runner = (coat: RGB, band: RGB): Outfit => ({
  coat: { col: coat, trim: CARP.gold, hem: 0.88, flare: 0.05, sleeve: 0.2, sash: CARP.gold, belt: null },
  trousers: CARP.cream, boots: { col: CARP.ink, top: 1.82, sole: 0.015 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: 'short' }, carp: { col: CARP.gold, size: 0.28 }, band, held: null,
});
/** The Red Pole's: a red coat to the shin with the sleeves off, gold at every edge, and the arm they made for him. */
const pole: Outfit = {
  coat: { col: CARP.red, trim: CARP.gold, hem: 0.36, flare: 0.13, sleeve: 0.2, sash: CARP.gold, belt: CARP.ink },
  trousers: CARP.ink, boots: { col: CARP.ink, top: 1.3, sole: 0.03 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: 'bald' }, carp: { col: CARP.gold, size: 0.46 }, chrome: { col: [0.82, 0.84, 0.88], plate: [0.78, 0.56, 0.24] }, held: 'fists',
};

/** A Visor Blade's: a short dark jacket shut to the neck and the wrist, high boots, a band of light for eyes, a long knife. */
const blade = (coat: RGB, legs: RGB, glow: RGB, hair: Outfit['hair']['style']): Outfit => ({
  coat: { col: coat, trim: NEON.pitch, hem: 0.9, flare: 0.02, sleeve: 1.9, sash: null, belt: NEON.pitch },
  trousers: legs, boots: { col: NEON.pitch, top: 1.22, sole: 0.03 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: hair }, visor: { glow, frame: NEON.pitch }, neon: glow, held: 'vibro',
});
/** A Visor Gunner's: a paler coat to the hip under a black ribbed vest, a helmet, the same eyes, a short gun. */
const gunner = (coat: RGB, glow: RGB): Outfit => ({
  coat: { col: coat, trim: NEON.pitch, hem: 0.8, flare: 0.04, sleeve: 1.9, sash: null, belt: NEON.pitch },
  trousers: NEON.slate, boots: { col: NEON.pitch, top: 1.5, sole: 0.03 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: 'bald' }, visor: { glow, frame: NEON.pitch }, helmet: { col: NEON.pitch, glow }, vest: { col: NEON.pitch, rib: NEON.ash, glow }, neon: glow, held: 'smg',
});
/** The Lookout's: a pale coat to the knee with its hood up, the band of light in the hood's shadow, a pack with two masts, a lamp in both hands. */
const lookout: Outfit = {
  coat: { col: NEON.bone, trim: NEON.pitch, hem: 0.52, flare: 0.07, sleeve: 1.9, sash: null, belt: NEON.pitch },
  trousers: NEON.slate, boots: { col: NEON.pitch, top: 1.5, sole: 0.03 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: 'short' }, hood: NEON.bone, visor: { glow: NEON.frost, frame: NEON.pitch }, neon: NEON.frost, aerial: { col: NEON.pitch, glow: NEON.frost }, held: 'beam',
};
/** The Neon Hawk's: black to the calf, a helmet and no face under it, a ribbed vest, a fin behind each shoulder, a sword as long as a leg. */
const hawk: Outfit = {
  coat: { col: NEON.pitch, trim: NEON.steel, hem: 0.34, flare: 0.12, sleeve: 1.9, sash: null, belt: NEON.steel },
  trousers: NEON.pitch, boots: { col: NEON.pitch, top: 1.6, sole: 0.035 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: 'bald' }, helmet: { col: NEON.pitch, glow: NEON.hawk, full: true }, faceplate: { col: [0.046, 0.061, 0.081], glow: NEON.hawk }, vest: { col: NEON.pitch, rib: NEON.steel, glow: NEON.hawk },
  neon: NEON.hawk, fins: { col: NEON.pitch, glow: NEON.hawk }, held: 'sabre',
};
/** A Hopper's: a robe to the ankle the colour of deep water, a cap with its brim turned up, a pigtail, the paper over its face; nothing in its hands, which are held out. */
const hopper = (robe: RGB): Outfit => ({
  coat: { col: robe, trim: DEAD.trim, hem: 0.13, flare: 0.09, sleeve: 1.96, sash: null, belt: DEAD.ink },
  trousers: DEAD.ink, boots: { col: DEAD.ink, top: 1.1, sole: 0.03 }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
  hair: { col: HAIR, style: 'bald' }, deadCap: { col: robe, brim: DEAD.ink, bead: DEAD.bead }, pigtail: { col: DEAD.ink, tie: DEAD.bead }, talisman: { paper: DEAD.paper, mark: DEAD.mark, glow: DEAD.jade }, held: 'claws',
});

/** What every Painted Face wears: black silk shut to the neck and the wrist, a sash, boots on thick white soles. */
const silk = (hem: number, flare: number, sash: RGB, top: number): Pick<Outfit, 'coat' | 'trousers' | 'boots' | 'bracers' | 'scarf' | 'hat' | 'sword' | 'hook'> => ({
  coat: { col: OPERA.silk, trim: OPERA.white, hem, flare, sleeve: 1.9, sash, belt: null },
  trousers: OPERA.silk, boots: { col: OPERA.ink, top, sole: 0.045, soleCol: OPERA.white }, bracers: null, scarf: null, hat: null, sword: false, hook: false,
});
/** eyes that are lamps: warm on a white mask, so that they are not a Visor's */
const LAMP: RGB = [1, 0.62, 0.2];
/** A Painted Knife's: a short jacket, a white mask painted in crimson, two balls of wool over the brow, a butterfly sword. */
const knife = (style: number, hair: Outfit['hair']['style']): Outfit => ({
  ...silk(0.88, 0.03, OPERA.crimson, 1.4), hair: { col: HAIR, style: hair },
  mask: { ground: OPERA.white, paint: OPERA.crimson, style, glow: LAMP }, yoke: { col: OPERA.crimson, edge: OPERA.white }, pompoms: OPERA.crimson, held: 'butterfly',
});
/** A Rope Dart's: a coat to the hip, rose on the mask and the shoulders, a rope at the hip and two long feathers. */
const darter = (style: number): Outfit => ({
  ...silk(0.78, 0.05, OPERA.rose, 1.4), hair: { col: HAIR, style: 'bun' },
  mask: { ground: OPERA.white, paint: OPERA.rose, style, glow: LAMP }, yoke: { col: OPERA.rose, edge: OPERA.white }, plumes: OPERA.rose, coil: OPERA.hemp, held: 'dart',
});
/** The Lantern Smoker's: a robe to the shin, half his face violet, an official's winged cap, and the lantern. */
const smoker: Outfit = {
  ...silk(0.36, 0.1, OPERA.violet, 1.7), hair: { col: HAIR, style: 'bald' },
  mask: { ground: OPERA.white, paint: OPERA.violet, style: 2, glow: OPERA.violet }, yoke: { col: OPERA.violet, edge: OPERA.white }, wings: { col: OPERA.ink, wing: OPERA.violet }, held: 'lantern',
};
/** The Red Mask's: a general's coat to the shin, the whole face scarlet, four flags behind him and the blade on its pole. */
const general: Outfit = {
  ...silk(0.4, 0.14, OPERA.scarlet, 1.3), hair: { col: HAIR, style: 'bun' },
  mask: { ground: OPERA.scarlet, paint: OPERA.scarlet, style: 3, glow: [1, 0.85, 0.4] }, yoke: { col: OPERA.scarlet, edge: OPERA.white }, flags: { col: OPERA.scarlet, edge: OPERA.white }, pompoms: OPERA.white, held: 'guandao',
};

/** where people have their shoulders (params.ts) */
const NECK = 0.012;
/**
 * Those the fight has bodies for, by its own names for them (foes/data.ts): the Golden Carp Boys, the Neon Visors
 * (visors.ts) and the Painted Faces (opera.ts). Several of each, so that two who stand in one yard are two people: their own faces, builds and colours.
 * All men, the Runners boys of seventeen; nobody's likeness.
 */
export const GANG: Record<'cleaver_boy' | 'toll_shooter' | 'runner' | 'red_pole' | 'visor_blade' | 'visor_gunner' | 'lookout' | 'neon_hawk' | 'painted_knife' | 'rope_dart' | 'lantern_smoker' | 'red_mask' | 'hopper', readonly GangRole[]> = {
  cleaver_boy: [
    { seed: 311, params: { neck: NECK, sex: 0, age: 22, height: 1.72, build: 0.5, muscle: 0.9, skin: 0.42, legRatio: -0.1, face: { jawWidth: 0.6, chin: 0.2, brow: 0.5, browTilt: 0.6, fat: 0.1, noseWidth: 0.4 } }, outfit: cleaver(CARP.orange, CARP.gold, CARP.gold, CARP.deep, 'bun') },
    { seed: 322, params: { neck: NECK, sex: 0, age: 19, height: 1.76, build: 0.15, muscle: 0.8, skin: 0.34, legRatio: 0.1, face: { jawWidth: 0.1, chin: 0.5, cheek: 0.5, brow: 0.2, browTilt: 0.7, fat: -0.4, eyeTilt: 0.5 } }, outfit: cleaver(CARP.red, CARP.gold, CARP.orange, CARP.ink, 'short') },
    { seed: 333, params: { neck: NECK, sex: 0, age: 26, height: 1.69, build: 0.8, muscle: 0.7, skin: 0.48, legRatio: -0.3, headScale: 1.03, face: { jawWidth: 0.9, chin: -0.1, brow: 0.7, browTilt: 0.4, fat: 0.5, noseWidth: 0.6, lips: 0.3 } }, outfit: cleaver(CARP.orange, CARP.red, CARP.red, CARP.deep, 'bald') },
    { seed: 344, params: { neck: NECK, sex: 0, age: 21, height: 1.74, build: 0.3, muscle: 1, skin: 0.38, legRatio: 0, face: { jawWidth: 0.4, chin: 0.3, cheek: 0.2, brow: 0.4, browTilt: 0.8, fat: -0.1, eyeSize: -0.3 } }, outfit: cleaver(CARP.red, CARP.orange, CARP.gold, CARP.deep, 'bun') },
  ],
  toll_shooter: [
    { seed: 355, params: { neck: NECK, sex: 0, age: 31, height: 1.84, build: -0.55, muscle: 0.35, skin: 0.36, legRatio: 0.5, headScale: 0.97, face: { jawWidth: -0.2, chin: 0.6, cheek: 0.7, noseLen: 0.5, noseBridge: 0.5, brow: 0.3, browTilt: 0.5, fat: -0.7, eyeSize: -0.4, lips: -0.4 } }, outfit: shooter(CARP.red, CARP.ink) },
    { seed: 366, params: { neck: NECK, sex: 0, age: 27, height: 1.8, build: -0.4, muscle: 0.4, skin: 0.44, legRatio: 0.4, headScale: 0.98, face: { jawWidth: 0, chin: 0.2, cheek: 0.4, noseLen: 0.2, brow: 0.5, browTilt: 0.3, fat: -0.5, eyeTilt: 0.3 } }, outfit: shooter(CARP.orange, CARP.deep) },
  ],
  runner: [
    { seed: 377, params: { neck: NECK, sex: 0, age: 17, height: 1.62, build: -0.6, muscle: 0.35, skin: 0.4, legRatio: 0.5, headScale: 1.04, face: { jawWidth: -0.4, chin: 0.1, cheek: 0.2, brow: -0.2, browTilt: 0.2, fat: 0.1, eyeSize: 0.4, noseLen: -0.3 } }, outfit: runner(CARP.orange, CARP.red) },
    { seed: 388, params: { neck: NECK, sex: 0, age: 17, height: 1.58, build: -0.3, muscle: 0.3, skin: 0.46, legRatio: 0.3, headScale: 1.05, face: { jawWidth: 0, chin: -0.2, cheek: 0.4, brow: 0, browTilt: 0.3, fat: 0.4, eyeSize: 0.2, noseWidth: 0.3 } }, outfit: runner(CARP.red, CARP.gold) },
  ],
  red_pole: [
    { seed: 399, params: { neck: NECK, sex: 0, age: 38, height: 2.0, build: 0.9, muscle: 1, skin: 0.5, legRatio: 0, headScale: 0.95, face: { jawWidth: 1, chin: 0.3, brow: 0.9, browTilt: 0.8, fat: 0.2, noseWidth: 0.6, lips: -0.2 } }, outfit: pole },
  ],
  visor_blade: [
    { seed: 411, params: { neck: NECK, sex: 0, age: 27, height: 1.8, build: -0.35, muscle: 0.6, skin: 0.3, legRatio: 0.4, headScale: 0.98, face: { jawWidth: 0.1, chin: 0.4, cheek: 0.5, brow: 0.2, fat: -0.5, noseLen: 0.3, lips: -0.3 } }, outfit: blade(NEON.slate, NEON.ash, NEON.light, 'short') },
    { seed: 422, params: { neck: NECK, sex: 0, age: 33, height: 1.76, build: -0.1, muscle: 0.7, skin: 0.4, legRatio: 0.3, headScale: 0.98, face: { jawWidth: 0.5, chin: 0.1, cheek: 0.2, brow: 0.5, fat: -0.2, noseWidth: 0.3, lips: -0.1 } }, outfit: blade(NEON.pitch, NEON.slate, NEON.light, 'bald') },
  ],
  visor_gunner: [
    { seed: 433, params: { neck: NECK, sex: 0, age: 35, height: 1.78, build: 0.45, muscle: 0.7, skin: 0.36, legRatio: -0.1, face: { jawWidth: 0.8, chin: 0.2, brow: 0.4, fat: 0.3, noseWidth: 0.4 } }, outfit: gunner(NEON.steel, NEON.pale) },
    { seed: 444, params: { neck: NECK, sex: 0, age: 29, height: 1.82, build: 0.25, muscle: 0.8, skin: 0.44, legRatio: 0, face: { jawWidth: 0.6, chin: 0.4, brow: 0.6, fat: 0, noseLen: 0.2 } }, outfit: gunner(NEON.ash, NEON.pale) },
  ],
  lookout: [
    { seed: 511, params: { neck: NECK, sex: 1, age: 26, height: 1.72, build: -0.5, muscle: 0.3, skin: 0.34, legRatio: 0.3, face: { jawWidth: -0.3, chin: 0.2, cheek: 0.4, fat: -0.3, lips: 0.1 } }, outfit: lookout },
  ],
  neon_hawk: [
    { seed: 522, params: { neck: NECK, sex: 0, age: 34, height: 1.95, build: 0.2, muscle: 1, skin: 0.4, legRatio: 0.4, headScale: 0.95, face: { fat: -0.3 } }, outfit: hawk },
  ],
  // (under a mask nobody's face is seen: their builds, their heights and their masks tell them apart)
  painted_knife: [
    { seed: 455, params: { neck: NECK, sex: 0, age: 24, height: 1.7, build: -0.5, muscle: 0.7, skin: 0.36, legRatio: 0.3, headScale: 0.98, face: { fat: -0.4 } }, outfit: knife(0, 'bun') },
    { seed: 466, params: { neck: NECK, sex: 0, age: 29, height: 1.76, build: -0.2, muscle: 0.8, skin: 0.42, legRatio: 0.2, headScale: 0.98, face: { fat: -0.2 } }, outfit: knife(4, 'short') },
  ],
  rope_dart: [
    { seed: 477, params: { neck: NECK, sex: 0, age: 31, height: 1.82, build: -0.6, muscle: 0.5, skin: 0.38, legRatio: 0.5, headScale: 0.96, face: { fat: -0.5 } }, outfit: darter(1) },
  ],
  lantern_smoker: [
    { seed: 488, params: { neck: NECK, sex: 0, age: 46, height: 1.72, build: 0.35, muscle: 0.3, skin: 0.4, legRatio: -0.2, face: { fat: 0.3 } }, outfit: smoker },
  ],
  red_mask: [
    { seed: 499, params: { neck: NECK, sex: 0, age: 36, height: 2.0, build: 0.5, muscle: 1, skin: 0.44, legRatio: 0.2, headScale: 0.95, face: { jawWidth: 0.4 } }, outfit: general },
  ],
  // (the dead: gaunt, old, and the colour of pond water)
  hopper: [
    { seed: 533, params: { neck: NECK, sex: 0, age: 66, height: 1.84, build: -0.7, muscle: 0.2, skin: 0.3, legRatio: 0.3, pallor: 1, face: { fat: -0.9, cheek: 0.8, jawWidth: -0.2, brow: 0.5 } }, outfit: hopper(DEAD.robe) },
    { seed: 544, params: { neck: NECK, sex: 0, age: 58, height: 1.78, build: -0.4, muscle: 0.3, skin: 0.42, legRatio: 0.1, pallor: 1, face: { fat: -0.7, cheek: 0.5, jawWidth: 0.3, brow: 0.7 } }, outfit: hopper(DEAD.robe2) },
  ],
};
export type GangKind = keyof typeof GANG;
void clamp;
