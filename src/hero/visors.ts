// The Neon Visors, who roam: what they wear over the kit's own clothes and what they carry. Made to be nobody's idea of a
// Golden Carp Boy at any distance: where those are orange, bare-armed and loose, these are slate and buttoned to the wrist,
// and they are lit. A band of light across the eyes, rings of it round the arms and thighs; it shines by day, and flares
// the moment before a blow (Hero.neon). The Blade is bare-headed and narrow, with a knife as long as his forearm and hand
// together, its edge alight. The Gunner is thick in a ribbed vest and a helmet, with a short square gun in both hands.
// The Lookout is the pale one: a coat to the knee with its hood up, a pack with two masts over her head, and in both hands
// a lamp with a lens a hand and a half across. The Neon Hawk is a head taller than any of them and has no face: black
// glass from brow to chin drawn out to a beak, two lines of light frowning across it, a fin behind each shoulder, a coat
// to the calf and a sword as long as his leg.
// Invented people, from numbers. What they hold is part of their own mesh (skinned to the hand), so it costs no draw.
import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin, type Ring } from './geo';
import { beltY, coatRing, prism, type RGB, type Wardrobe } from './garments';
import { CUT, CZ } from './opera';
import { spl, ss } from './rng';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
/** their colours, as the eye sees them in the sun; `light` is the fight's own colour for them (foes/data.ts) */
export const NEON = { light: hex(0x3fb6c9), pale: hex(0x62d8e8), frost: hex(0xa6f0f7), hawk: hex(0x2af0ff), bone: [0.5, 0.55, 0.58] as RGB, slate: [0.045, 0.055, 0.075] as RGB, steel: [0.11, 0.125, 0.15] as RGB, ash: [0.075, 0.08, 0.09] as RGB, pitch: [0.022, 0.024, 0.03] as RGB };

const UP = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0);
const G = (x: number, w: number) => Math.exp(-(x * x) / (w * w));
const same = (sk: Skin) => (_r: Ring, _i: number, _a: number, _p: Vector3, o: Skin) => { o.clear(); for (let k = 0; k < 4; k++) if (sk.w[k] > 0) o.add(sk.b[k], sk.w[k]); };
const flat = (c: readonly number[]) => (_r: Ring, _i: number, _a: number, o: number[]) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; };
// (A light is always a piece of its own, every corner of it `glow`: a triangle with one corner of another material would
// be drawn as every material between the two.)
/** a flat cord of light laid along a line of points, `out` being the way it faces at each */
function cord(g: Geo, pts: Vector3[], out: Vector3[], wide: number, thick: number, c: readonly number[], sk: Skin) {
  const m = g.mark(), t = new Vector3(), side = new Vector3(), q = new Quaternion(), mtx = new Matrix4();
  const rings: Ring[] = pts.map((p, i) => {
    t.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
    side.crossVectors(t, out[i]).normalize();
    // the ring's own X is across the cord, its Y along it, its Z out of the surface
    q.setFromRotationMatrix(mtx.makeBasis(side, t, new Vector3().crossVectors(side, t)));
    return { c: p.clone(), q: q.clone(), rx: wide, rz: thick, v: i * wide };
  });
  g.tube(rings, 6, { mat: MAT.glow, skin: (_r, _i, _a, _p, o) => { o.clear(); for (let k = 0; k < 4; k++) if (sk.w[k] > 0) o.add(sk.b[k], sk.w[k]); }, col: flat(c), cap0: true, cap1: true });
  g.smooth(m);
}

// ---------------------------------------------------------------- worn

/** The band across the eyes: light from temple to temple, a dark strap round the back, a dark rim over and under. */
export function visor(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.visor, head = B.rig.id.head;
  if (!c) return;
  const m0 = g.mark(), q = new Quaternion(), y0 = M.headY + 0.053 * hk, cz = -0.006 * hk, nu = Math.max(16, Math.round(32 * B.q));
  // [height from the eyes' line, how far it stands off the strap's own line]: a rim, the glass bowed out, a rim
  const R = [[-0.023, -0.006], [-0.021, 0], [-0.011, 0.003], [0, 0.004], [0.011, 0.003], [0.021, 0], [0.023, -0.006]];
  const rings: Ring[] = R.map(([y, out], i) => ({ c: new Vector3(0, y0 + y * hk, cz), q, rx: (0.0815 + out) * hk, rz: (0.107 + out) * hk, rzb: (0.104 + out) * hk, n: 2.6, v: y * hk, s: i }));
  g.tube(rings, nu, { mat: MAT.leather, skin: (_r, _i, _a, _p, o) => o.one(head), col: flat(c.frame) });
  g.smooth(m0);
  // the glass: a hair's breadth outside it, between the rims, from temple to temple
  const m1 = g.mark(), sk = new Skin().one(head), p = new Vector3(), half = 1.32, na = Math.max(10, Math.round(20 * B.q)), col = [c.glow[0], c.glow[1], c.glow[2], 1];
  g.grid(na, 4, (i, j) => {
    const a = lerp(-half, half, j / na);
    g.ringPoint(rings[i + 1], a, 0.0012 * hk, p);
    // Narrow slit in smoked glass, slightly higher over the two pupils.
    // The unbroken stripe keeps the colour of its gang at full flare.
    p.y = y0 + (p.y-y0) * (.17 + .19 * G(Math.abs(a)-.39, .16));
    return g.vert(p, sk, a * 0.1, rings[i + 1].v, MAT.glow, col);
  });
  g.smooth(m1);
}

/**
 * A helmet: a shell that sits low at the nape and over the ears and high over the brow, a line of light from front to back
 * over its crown. `full`, it comes down over the ears and the jaw's corner to the nape, and only a face is left open.
 */
export function helmet(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.helmet, head = B.rig.id.head;
  if (!c) return;
  const m0 = g.mark(), cz = -0.008 * hk, nu = Math.max(16, Math.round(28 * B.q));
  // [height of its middle over the head bone, half width, half depth, how far it tips up at the front (rad)]
  const rim = c.full ? [[-0.056, 0.081, 0.1, 0.3], [-0.052, 0.09, 0.11, 0.3], [0.0, 0.0935, 0.1125, 0.4], [0.06, 0.0935, 0.1125, 0.5]] : [[0.058, 0.083, 0.102, 0.5], [0.06, 0.0915, 0.1105, 0.5]];
  const R = [...rim, [0.092, 0.094, 0.113, 0.36], [0.14, 0.0925, 0.111, 0.18], [0.186, 0.08, 0.097, 0.07], [0.214, 0.052, 0.064, 0], [0.222, 0.02, 0.026, 0]], k0 = R.length - 7;
  const rings: Ring[] = R.map(([y, rx, rz, tip], i) => ({ c: new Vector3(0, M.headY + y * hk, cz), q: new Quaternion().setFromAxisAngle(X, -tip), rx: rx * hk, rz: rz * hk, v: y * hk, s: i }));
  g.tube(rings, nu, { mat: MAT.leather, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(head), col: flat(c.col) });
  g.smooth(m0);
  // the line over the crown: up the front, over, and down the back
  const pts: Vector3[] = [], out: Vector3[] = [], mid = new Vector3(0, M.headY + 0.1 * hk, cz);
  for (const [k, a] of [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [5, Math.PI], [4, Math.PI], [3, Math.PI], [2, Math.PI], [1, Math.PI]] as const) { const p = g.ringPoint(rings[k0 + k], a, 0.001 * hk, new Vector3()); pts.push(p); out.push(p.clone().sub(mid).normalize()); }
  cord(g, pts, out, 0.0075 * hk, 0.003 * hk, c.glow, new Skin().one(head));
}

/**
 * A padded vest over the coat, belt to shoulder: ribs across it up to the armpit, plain over the shoulders, where the
 * sleeves come out of it; a line of light round its foot.
 */
export function vest(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, c = W.out.vest;
  if (!c) return;
  const yb = beltY(B) + 0.035 * s, pit = M.hipsY + 0.88 * (M.shY - M.hipsY), sh = M.shY + 0.03 * s, neck = lerp(sh, M.neckY + 0.03 * s, 0.4), m0 = g.mark(), n = Math.round(12 * B.q) + 2, ribs = 6;
  // [height, how far it stands off the coat's cut, how far up the ribs it is (over 1: above them)]
  const rows: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; rows.push([lerp(yb, pit, t), i === 0 ? 0.008 : 0.021, t]); }
  rows.push([lerp(pit, sh, 0.28), 0.032, 2], [lerp(pit, sh, 0.7), 0.029, 2], [sh, 0.025, 2], [lerp(sh, neck, 0.6), 0.018, 2], [neck, 0.013, 2], [neck + 0.002 * s, 0.004, 2]);
  g.tube(rows.map(([y, ex, t]) => ({ ...coatRing(B, y, ex * s), s: t })), Math.round(34 * B.q), {
    mat: MAT.leather, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o),
    col: (r, _i, _a, o) => { const k = r.s! > 1 ? 0 : 0.5 + 0.5 * Math.cos(r.s! * ribs * 2 * Math.PI), col = k > 0.8 ? c.rib : c.col; o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; },
    // each rib a soft roll, a seam between
    disp: (r, i) => (i === 0 || r.s! > 1 ? 0 : 0.005 * s * Math.abs(Math.sin(r.s! * ribs * Math.PI))),
  });
  g.smooth(m0);
  const m1 = g.mark(), y1 = yb + 0.02 * s;
  g.tube([[-0.007, 0.02], [-0.005, 0.0275], [0.005, 0.0275], [0.007, 0.02]].map(([dy, ex]) => ({ ...coatRing(B, y1 + dy * s, ex * s), s: dy })), Math.round(34 * B.q), { mat: MAT.glow, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: flat(c.glow) });
  g.smooth(m1);
}

/** Rings of light round both upper arms and both thighs, outside the cloth. */
export function neon(W: Wardrobe) {
  const { B, gear: g } = W, s = B.s, c = W.out.neon;
  if (!c) return;
  const nu = Math.max(8, Math.round(14 * B.q));
  for (const sd of ['L', 'R'] as const) for (const [kind, t, off, wide] of [['arm', 0.52, 0.03, 0.04], ['leg', 0.76, 0.027, 0.028]] as const) {
    const m = g.mark();
    g.tube([[-1, 0.4], [-0.8, 1], [0.8, 1], [1, 0.4]].map(([d, k]) => ({ ...B.limbRing(kind, sd, t + d * wide, off * k * s), s: t + d * wide })), nu, { mat: MAT.glow, skin: (r, _i, _a, _p, o) => B.limbSkin(kind, sd, r.s!, o), col: flat(c) });
    g.smooth(m);
  }
}

/**
 * How far the Hawk's face stands off a mask's own egg (opera.ts, CUT) at angle a from the front and height y, head units:
 * clear of the skin everywhere, and drawn forward along the middle to a keel that is furthest out where a nose ends.
 */
export function keel(a: number, y: number): number {
  return 0.007 + 0.03 * G(a, 0.36) * ss(0.105, 0.02, y) * ss(-0.112, -0.03, y) - 0.03 * ss(0.088, 0.122, y);
}
/** how high over the head bone the Hawk's face ends, under the helmet's brow (head units) */
export const PLATE_TOP = 0.122;

/**
 * The Hawk's face: black glass from under the chin to the helmet's brow, a keel down its middle like a beak. Two lines of
 * light slant down across it from the temples and meet over the nose: a bird's frown, seen from across a street.
 */
export function faceplate(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.faceplate, head = B.rig.id.head;
  if (!c) return;
  const sk = new Skin().one(head), p = new Vector3(), m0 = g.mark();
  const na = Math.max(12, Math.round(26 * B.q)) & ~1, ny = Math.max(10, Math.round(22 * B.q));
  const col = (k: number) => CUT.map((r) => [r[0], r[k]] as const), kw = col(1), kf = col(2), kh = col(3), y0 = CUT[0][0], y1 = PLATE_TOP;
  const at = (a: number, y: number, off: number, out: Vector3) => { const r = keel(a, y) + off; return out.set((spl(kw, y) + r) * Math.sin(a) * hk, M.headY + y * hk, (CZ + (spl(kf, y) + r) * Math.cos(a)) * hk); };
  // the glass, with a ring of edge all round turned in toward the skin
  g.grid(na + 2, ny + 2, (j, i) => {
    const ii = Math.min(na, Math.max(0, i - 1)), jj = Math.min(ny, Math.max(0, j - 1)), edge = i === 0 || i === na + 2 || j === 0 || j === ny + 2;
    const y = lerp(y0, y1, jj / ny), half = spl(kh, y), a = lerp(-half, half, ii / na);
    at(a, y, edge ? -0.012 : 0, p);
    return g.vert(p, sk, a * 0.1, y, MAT.metal, [c.col[0], c.col[1], c.col[2], 1]);
  }, false);
  g.smooth(m0);
  // the frown: from each temple down to the middle, a finger over the glass
  for (const sx of [1, -1]) {
    const pts: Vector3[] = [], out: Vector3[] = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6, a = sx * lerp(1.02, 0.07, t), y = lerp(0.086, 0.034, t * t * (3 - 2 * t)); pts.push(at(a, y, 0.0016, new Vector3())); out.push(new Vector3(Math.sin(a), 0.1, Math.cos(a)).normalize()); }
    cord(g, pts, out, lerp(0.0085, 0.006, 0.5) * hk, 0.0028 * hk, c.glow, sk);
  }
}

/** A fin behind each shoulder, swept up, out and back as a stooping bird holds its wings; light along each one's upper edge. */
export function fins(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, c = W.out.fins;
  if (!c) return;
  const sh = M.shY, back = B.torso(sh - 0.08 * s), zb = back.cz - back.b - 0.012 * s, foot = new Vector3(), sk = new Skin(), th = 0.006 * s, len = 0.56 * s;
  for (const sx of [1, -1]) {
    foot.set(sx * 0.1 * s, sh - 0.03 * s, zb);
    sk.clear(); B.torsoSkin(foot, sk);
    const dir = new Vector3(sx * 0.66, 0.6, -0.45).normalize(), drop = new Vector3(sx * -0.25, -0.93, 0.1).normalize(), nrm = new Vector3().crossVectors(dir, drop).normalize();
    const secs: Vector3[][] = [], top: Vector3[] = [], out: Vector3[] = [];
    for (const u of [0, 0.2, 0.45, 0.7, 0.9, 1]) {
      // its upper edge runs straight to the point; its lower edge bellies and comes up to meet it
      const a = foot.clone().addScaledVector(dir, u * len), w = Math.max(0.006, 0.2 * (1 - u) ** 0.75 * (0.55 + 0.45 * ss(0, 0.25, u))) * s, b = a.clone().addScaledVector(drop, w), k = u === 1 ? 0.25 : 1;
      secs.push([a.clone().addScaledVector(nrm, th * k), b.clone().addScaledVector(nrm, th * 0.3 * k), b.clone().addScaledVector(nrm, -th * 0.3 * k), a.clone().addScaledVector(nrm, -th * k)]);
      top.push(a.clone().addScaledVector(drop, -0.004 * s)); out.push(nrm.clone());
    }
    prism(g, secs, sk, MAT.leather, [c.col[0], c.col[1], c.col[2], 1]);
    cord(g, top, out, 0.0075 * s, 0.0075 * s, c.glow, sk);
  }
}

/** The Lookout's pack: a box between the shoulder blades and two masts out of its top, the taller with a light at its tip, well over her head. */
export function aerial(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, c = W.out.aerial;
  if (!c) return;
  const y = M.shY - 0.13 * s, back = B.torso(y), at = new Vector3(0, y, back.cz - back.b - 0.05 * s), sk = new Skin(), q = new Quaternion();
  B.torsoSkin(at, sk);
  const m0 = g.mark();
  g.tube([[-0.125, 0.07, 0.03], [-0.115, 0.082, 0.042], [0.1, 0.082, 0.042], [0.11, 0.07, 0.03]].map(([dy, rx, rz]) => ({ c: new Vector3(0, at.y + dy * s, at.z), q, rx: rx * s, rz: rz * s, n: 5, v: dy * s })), 8, { mat: MAT.leather, skin: same(sk), col: flat(c.col), cap0: true, cap1: true });
  g.smooth(m0);
  // a bar of light across the pack, as on everything of theirs
  const m1 = g.mark();
  g.tube([[-0.06, 0.003], [-0.055, 0.006], [0.055, 0.006], [0.06, 0.003]].map(([x, r]) => ({ c: new Vector3(x * s, at.y + 0.04 * s, at.z - 0.044 * s), q: new Quaternion().setFromUnitVectors(UP, X), rx: r * s, rz: r * s, v: x * s })), 6, { mat: MAT.glow, skin: same(sk), col: flat(c.glow), cap0: true, cap1: true });
  g.smooth(m1);
  for (const [x, top, lit] of [[0.05, M.H + 0.36 * s, 1], [-0.05, M.H + 0.1 * s, 0]] as const) {
    const foot = new Vector3(x * s, at.y + 0.1 * s, at.z), tip = new Vector3(x * 1.7 * s, top, at.z - 0.07 * s), dir = tip.clone().sub(foot).normalize(), qm = new Quaternion().setFromUnitVectors(UP, dir), m = g.mark();
    g.tube([foot, tip].map((v, i) => ({ c: v.clone(), q: qm, rx: (i ? 0.004 : 0.0065) * s, rz: (i ? 0.004 : 0.0065) * s, v: i })), 5, { mat: MAT.metal, skin: same(sk), col: flat(BARE), cap1: true });
    g.smooth(m);
    if (!lit) continue;
    const m2 = g.mark();
    g.tube([[-0.016, 0.004], [-0.011, 0.013], [0.011, 0.013], [0.016, 0.004]].map(([d, r]) => ({ c: tip.clone().addScaledVector(dir, d * s), q: qm, rx: r * s, rz: r * s, v: d * s })), 8, { mat: MAT.glow, skin: same(sk), col: flat(c.glow), cap0: true, cap1: true });
    g.smooth(m2);
  }
}

// ---------------------------------------------------------------- carried

const DARK = [0.03, 0.032, 0.038, 1], GUN = [0.085, 0.09, 0.1, 1], BARE = [0.5, 0.52, 0.55, 1];

/**
 * The Blade's knife, in the grip's space: the fist at the origin, the blade up +Y, its edge toward +Z. Straight, narrow
 * and long, the point cut back; all of its edge is light. The Hawk's sword is the same thing made `long` and `broad`.
 */
export function vibroGeo(glow: readonly number[], s = 1, long = 0.6, broad = 1): Geo {
  const g = new Geo(), sk = new Skin().one(0), q = new Quaternion();
  const y0 = 0.075 * s, L = long * s, th = 0.0035 * s, back = -0.014 * s, lit: Vector3[][] = [];
  const secs: Vector3[][] = [];
  for (const [t, edge, spine] of [[0, 0.026, 1], [0.04, 0.034, 1], [0.8, 0.032, 1], [0.93, 0.024, 0.3], [1, 0.008, -0.5]] as const) {
    const y = y0 + L * t, ze = edge * broad * s, zb = back * spine;
    secs.push([new Vector3(-th, y, zb), new Vector3(th, y, zb), new Vector3(th * 0.8, y, lerp(zb, ze, 0.6)), new Vector3(0, y, ze), new Vector3(-th * 0.8, y, lerp(zb, ze, 0.6))]);
    // the edge: a wedge of light over the last third of the blade's width, a little proud of the steel
    const in0 = lerp(zb, ze, 0.55);
    lit.push([new Vector3(-th * 1.1, y, in0), new Vector3(th * 1.1, y, in0), new Vector3(0, y, ze + 0.0015 * s)]);
  }
  prism(g, secs, sk, MAT.metal, DARK);
  prism(g, lit, sk, MAT.glow, [glow[0], glow[1], glow[2], 1]);
  // a square guard, and a grip for two hands bound in black
  const m0 = g.mark();
  g.tube([[0.056, 0.012, 0.02], [0.06, 0.02, 0.034], [0.07, 0.02, 0.034], [0.074, 0.012, 0.02]].map(([y, rx, rz]) => ({ c: new Vector3(0, y * s, 0.004 * s), q, rx: rx * s, rz: rz * s, n: 4, v: y })), 8, { mat: MAT.metal, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: flat(BARE) });
  g.smooth(m0);
  const m1 = g.mark(), grip: Ring[] = [];
  for (let i = 0; i <= 8; i++) { const y = lerp(-0.13, 0.058, i / 8) * s; grip.push({ c: new Vector3(0, y, 0), q, rx: 0.013 * s, rz: 0.0165 * s, v: y }); }
  g.tube(grip, 8, { mat: MAT.wool, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: flat(DARK), disp: (r, _i, a) => 0.001 * s * Math.sin(r.v * 500 + a * 2), cap0: true });
  g.smooth(m1);
  return g;
}

/**
 * The Gunner's gun, in the grip's space as the toll gun is (gang.ts): the right fist at the origin, the barrel up +Y, its
 * belly toward +Z. Short and square where that one is long and round: a box, a fat barrel, a long magazine, a wire stock;
 * a bar of light along its top to aim by. The left hand's place is 0.46 m up the barrel, under the fore-end.
 */
export function smgGeo(glow: readonly number[], s = 1): Geo {
  const g = new Geo(), q = new Quaternion(), one = (_r: Ring, _i: number, _a: number, _p: Vector3, o: Skin) => { o.add(0, 1); };
  const box = (rows: number[][], mat: number, col: number[], n = 5, cap = true) => {
    const m = g.mark();
    g.tube(rows.map(([y, rx, rz, z]) => ({ c: new Vector3(0, y * s, z * s), q, rx: rx * s, rz: rz * s, n, v: y * s })), 8, { mat, skin: one, col: flat(col), cap0: cap, cap1: cap });
    g.smooth(m);
  };
  // the box, the fore-end with a hand's width of grooves, the barrel in its fat sleeve
  box([[-0.06, 0.021, 0.038, -0.02], [-0.055, 0.024, 0.045, -0.02], [0.3, 0.024, 0.045, -0.02], [0.305, 0.021, 0.038, -0.02]], MAT.leather, GUN);
  box([[0.305, 0.017, 0.026, -0.012], [0.36, 0.019, 0.029, -0.01], [0.38, 0.0175, 0.027, -0.01], [0.4, 0.019, 0.029, -0.01], [0.42, 0.0175, 0.027, -0.01], [0.44, 0.019, 0.029, -0.01], [0.46, 0.0175, 0.027, -0.01], [0.5, 0.019, 0.029, -0.01], [0.52, 0.015, 0.022, -0.012]], MAT.leather, DARK, 4);
  box([[0.52, 0.012, 0.012, -0.016], [0.56, 0.012, 0.012, -0.016], [0.562, 0.02, 0.02, -0.016], [0.7, 0.02, 0.02, -0.016], [0.705, 0.014, 0.014, -0.016]], MAT.metal, DARK, 2);
  // the stock: a wire to a plate at the shoulder
  box([[-0.3, 0.006, 0.006, -0.03], [-0.06, 0.006, 0.006, -0.03]], MAT.metal, BARE, 2);
  box([[-0.32, 0.013, 0.045, -0.006], [-0.3, 0.014, 0.05, -0.006]], MAT.leather, DARK, 4);
  // the magazine: long, out of the belly ahead of the fist, bent a little forward
  const m1 = g.mark(), down = new Quaternion().setFromUnitVectors(UP, new Vector3(0, 0, 1));
  g.tube([[0.015, 0.17], [0.07, 0.172], [0.14, 0.182], [0.2, 0.198], [0.205, 0.2]].map(([z, y], i) => ({ c: new Vector3(0, y * s, z * s), q: down, rx: (i === 4 ? 0.008 : 0.0115) * s, rz: (i === 4 ? 0.018 : 0.024) * s, n: 5, v: z * s })), 8, { mat: MAT.metal, skin: one, col: flat(BARE), cap1: true });
  g.smooth(m1);
  // the bar of light along the top
  const m2 = g.mark();
  g.tube([[0.04, 0.003], [0.045, 0.0055], [0.275, 0.0055], [0.28, 0.003]].map(([y, r]) => ({ c: new Vector3(0, y * s, -0.067 * s), q, rx: r * s, rz: r * s, v: y * s })), 6, { mat: MAT.glow, skin: one, col: flat(glow), cap0: true, cap1: true });
  g.smooth(m2);
  return g;
}

/**
 * The Lookout's lamp, in the grip's space as the guns are: the right fist at the origin, the lamp's throat up +Y, its
 * belly toward +Z. A round can over the fist, a grooved throat for the other hand 0.46 m up, and a bell that opens to a
 * lens a hand and a half across: all of the lens is light. A wire stock to the shoulder, as the Gunner's has.
 */
export function beamGeo(glow: readonly number[], s = 1): Geo {
  const g = new Geo(), q = new Quaternion(), one = (_r: Ring, _i: number, _a: number, _p: Vector3, o: Skin) => { o.add(0, 1); }, z = -0.03;
  const round = (rows: number[][], mat: number, col: readonly number[], nu = 10, cap0 = true, cap1 = true) => {
    const m = g.mark();
    g.tube(rows.map(([y, r]) => ({ c: new Vector3(0, y * s, z * s), q, rx: r * s, rz: r * s, v: y * s })), nu, { mat, skin: one, col: flat(col), cap0, cap1 });
    g.smooth(m);
  };
  round([[-0.06, 0.022], [-0.05, 0.036], [0.3, 0.036], [0.31, 0.026]], MAT.leather, GUN);
  round([[0.31, 0.024], [0.36, 0.027], [0.38, 0.0245], [0.4, 0.027], [0.42, 0.0245], [0.44, 0.027], [0.46, 0.0245], [0.5, 0.027], [0.52, 0.026]], MAT.leather, DARK, 8, false, false);
  round([[0.52, 0.028], [0.55, 0.04], [0.6, 0.068], [0.65, 0.084], [0.675, 0.087], [0.68, 0.082]], MAT.metal, GUN, 14, false, false);
  round([[0.664, 0.03], [0.672, 0.079], [0.676, 0.079]], MAT.glow, glow, 14, true, true);
  // the stock: a wire to a plate at the shoulder
  const m0 = g.mark();
  g.tube([[-0.3, 0.006], [-0.06, 0.006]].map(([y, r]) => ({ c: new Vector3(0, y * s, z * s), q, rx: r * s, rz: r * s, v: y * s })), 5, { mat: MAT.metal, skin: one, col: flat(BARE) });
  g.tube([[-0.32, 0.013, 0.045], [-0.3, 0.014, 0.05]].map(([y, rx, rz]) => ({ c: new Vector3(0, y * s, -0.006 * s), q, rx: rx * s, rz: rz * s, n: 4, v: y * s })), 8, { mat: MAT.leather, skin: one, col: flat(DARK), cap0: true, cap1: true });
  g.smooth(m0);
  return g;
}

function lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }
