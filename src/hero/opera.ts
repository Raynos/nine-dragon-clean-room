// The Painted Faces, who drop on you in the Maze: opera players who kill. Made to be nobody's idea of a Golden Carp Boy
// or a Neon Visor at any distance: black silk from neck to ankle on thick white soles, and where a face should be a
// lacquered mask, white or red, painted in one strong colour. That colour again in a yoke over the shoulders and a sash,
// so that it is seen from behind. Each kind has an outline of its own from the stage: the Painted Knife two balls of wool
// over his brow and a short broad sword; the Rope Dart two pheasant's tail feathers as long as his legs; the Lantern
// Smoker an official's cap with its two wings, a robe to the shin and a lit lantern on a stick; the Red Mask a head taller
// than anybody, four flags fanned behind his shoulders and a blade on a pole.
// The masks' eyes are lamps: they shine by day, and flare the moment before a blow (Hero.neon).
// Invented people and invented faces, from numbers: none is the face of a part in any opera.
// What they hold is part of their own mesh (skinned to the hand), so it costs no draw.
import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin, type Ring } from './geo';
import { beltY, coatRing, prism, type RGB, type Wardrobe } from './garments';
import { lerp, spl, ss } from './rng';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
/**
 * Their colours, as the eye sees them in the sun. `crimson`, `rose`, `violet` and `scarlet` are the fight's own colours
 * for the four kinds (foes/data.ts).
 */
export const OPERA = {
  silk: [0.011, 0.011, 0.014] as RGB, ink: [0.008, 0.008, 0.01] as RGB, white: hex(0xf3eee2), crimson: hex(0xc4212c), rose: hex(0xe8457c),
  violet: hex(0x8a4be0), scarlet: hex(0xe83120), jade: hex(0x18a070), hemp: hex(0xb39a6a), wood: hex(0x5a1a14),
};
/** Lacquer: smooth, hard and bright. The kit's shiniest thing that is not a metal is what eyes are made of. */
const LACQUER = MAT.eye;

const UP = new Vector3(0, 1, 0), ID = new Quaternion();
const flat = (c: readonly number[]) => (_r: Ring, _i: number, _a: number, o: number[]) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; };
const G = (x: number, w: number) => Math.exp(-(x * x) / (w * w));

// ---------------------------------------------------------------- the mask

/** A mask's cut, in the head's units over the head bone, chin to crown: [height, half width, how far forward, how far round it goes (rad)]. */
export const CUT: [number, number, number, number][] = [
  [-0.118, 0.03, 0.098, 0.6], [-0.106, 0.045, 0.106, 0.8], [-0.08, 0.062, 0.113, 1.02], [-0.045, 0.074, 0.118, 1.18], [-0.005, 0.08, 0.12, 1.26],
  [0.04, 0.083, 0.12, 1.3], [0.08, 0.083, 0.117, 1.26], [0.115, 0.08, 0.111, 1.14], [0.14, 0.072, 0.102, 0.94], [0.154, 0.06, 0.09, 0.7],
];
export const CZ = -0.006;
/** How far the mask's face stands out of its own egg, at angle a (rad from the front) and height y: a nose, a brow, sockets, lips, a chin. */
function relief(a: number, y: number): number {
  const aa = Math.abs(a);
  const nose = 0.021 * G(a, 0.15 + 0.5 * Math.max(0, 0.02 - y)) * ss(0.082, 0.014, y) * ss(-0.012, 0.006, y);
  const brow = 0.0055 * G(y - 0.08, 0.012) * (1 - 0.6 * G(a, 0.1)) * ss(1.0, 0.6, aa);
  const socket = -0.0065 * G(aa - 0.4, 0.2) * G(y - 0.052, 0.016);
  const cheek = 0.005 * G(aa - 0.55, 0.3) * G(y - 0.008, 0.03);
  const lips = 0.0045 * G(a, 0.32) * G(y + 0.034, 0.011) - 0.002 * G(a, 0.3) * G(y + 0.034, 0.0035);
  const chin = 0.005 * G(a, 0.3) * G(y + 0.082, 0.02);
  return nose + brow + socket + cheek + lips + chin;
}
/**
 * What is painted where on a mask: 0 its ground, 1 its colour, 2 ink, 3 white. Every style has the black eyes that fly up
 * to the temples and a mouth turned down; each has its own brow, cheeks and forehead, bold enough to tell at ten metres.
 * - 0: a blaze up the forehead, a blade of colour under each eye
 * - 1: a band of colour across the eyes from ear to ear, a round spot on each cheek
 * - 2: one half of the face in the colour, the other left bare
 * - 3: the whole face in the colour: white round the eyes, brows like wings, the jaw black
 * - 4: the colour in three bars down the face, over the brow and both cheeks
 */
export function painted(style: number, a: number, y: number): 0 | 1 | 2 | 3 {
  const aa = Math.abs(a);
  // the eyes: an almond, its outer corner drawn out and up
  const ex = aa - 0.38, wing = ex > 0 ? 0.56 : 0.2, ey = y - 0.052 - 0.05 * Math.max(0, ex), eye = (ex / wing) * (ex / wing) + (ey / (0.0185 - 0.008 * ss(0, 0.5, ex))) * (ey / (0.0185 - 0.008 * ss(0, 0.5, ex)));
  if (eye < 1) return 2;
  if (style === 3 && eye < 2.1 && ex < 0.34) return 3;
  // the brows: thick over the nose, flying up and thinning
  const by = y - (0.083 + 0.055 * Math.max(0, aa - 0.14) + (style === 3 ? 0.012 * ss(0.2, 0.9, aa) : 0)), bt = lerp(style === 3 ? 0.015 : 0.0115, 0.005, ss(0.1, 0.95, aa));
  if (aa > 0.07 && aa < 1.0 && Math.abs(by) < bt) return 2;
  // the mouth, and the nose's wings
  if (aa < 0.4 && Math.abs(y + 0.036 + 0.05 * a * a) < 0.0055) return 2;
  if (aa > 0.13 && aa < 0.23 && y > -0.004 && y < 0.012) return 2;
  switch (style) {
    case 0:
      if (y > 0.094 && aa < 0.34 * ss(0.165, 0.094, y) + 0.02) return 1;
      if (aa > 0.3 && y < 0.03 - 0.02 * (aa - 0.3) && y > -0.012 - 0.07 * (aa - 0.3)) return 1;
      return y < -0.092 ? 2 : 0;
    case 1:
      if (y > 0.022 && y < 0.076 + 0.03 * aa) return 1;
      if ((aa - 0.58) * (aa - 0.58) / 0.04 + (y + 0.022) * (y + 0.022) / 0.00028 < 1) return 1;
      return y > 0.13 ? 2 : 0;
    case 2:
      return a < 0 ? 1 : aa < 0.045 && y > 0.09 ? 2 : 0;
    case 3:
      if (y < -0.062 - 0.03 * aa) return 2;
      if (aa < 0.06 && y > 0.098 && y < 0.146) return 3;
      if (aa > 0.42 && aa < 0.52 + 0.3 * ss(0.01, -0.05, y) && y < 0.02 && y > -0.06) return 2;
      return 1;
    default:
      if (aa < 0.1 && y > 0.094) return 1;
      if (aa > 0.5 && aa < 0.74 && y < 0.03) return 1;
      return 0;
  }
}

/**
 * The mask: a shell of lacquer a finger's breadth off the face, brow to under the chin and round to before the ears,
 * its edge turned in. Painted by the corner: each corner takes the mix of what is painted round it, so a line's edge is
 * soft, as a brush leaves it, and not a stair. Its two eyes are small lamps, each a piece of its own.
 */
export function mask(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.mask, head = B.rig.id.head;
  if (!c) return;
  const sk = new Skin().one(head), m0 = g.mark(), p = new Vector3();
  const na = Math.max(22, Math.round(46 * B.q)) & ~1, ny = Math.max(24, Math.round(50 * B.q));
  const cols = [c.ground, c.paint, OPERA.ink, OPERA.white];
  const col = (k: number) => CUT.map((r) => [r[0], r[k]] as const), kw = col(1), kf = col(2), kh = col(3), y0 = CUT[0][0], y1 = CUT[CUT.length - 1][0];
  /** a point of the shell: i 0..na across, j 0..ny up; `inn` pulls it toward the head (the edge) */
  const at = (i: number, j: number, inn: number, out: Vector3): [number, number] => {
    const y = lerp(y0, y1, j / ny), half = spl(kh, y), a = lerp(-half, half, i / na);
    const r = relief(a, y) - inn, rx = spl(kw, y) + r, rz = spl(kf, y) + r;
    out.set(rx * Math.sin(a) * hk, M.headY + y * hk, (CZ + rz * Math.cos(a)) * hk);
    return [a, y];
  };
  // the face of it, with a ring of edge all round turned in toward the skin
  const w = na + 3, base = g.verts, far = (u: number, v: number) => Math.abs(g.col[u * 4] - g.col[v * 4]) + Math.abs(g.col[u * 4 + 1] - g.col[v * 4 + 1]) + Math.abs(g.col[u * 4 + 2] - g.col[v * 4 + 2]);
  g.grid(na + 2, ny + 2, (j, i) => {
    const ii = Math.min(na, Math.max(0, i - 1)), jj = Math.min(ny, Math.max(0, j - 1)), edge = i === 0 || i === na + 2 || j === 0 || j === ny + 2;
    const [a, y] = at(ii, jj, edge ? 0.013 : 0, p), k = [0, 0, 0];
    if (edge) k.splice(0, 3, ...OPERA.ink);
    else {
      const da = (2 * spl(kh, y)) / na, dy = (y1 - y0) / ny;
      for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const s = cols[painted(c.style, a + u * da * 0.25, y + v * dy * 0.25)]; k[0] += s[0] / 25; k[1] += s[1] / 25; k[2] += s[2] / 25; }
    }
    return g.vert(p, sk, a * 0.1, y, LACQUER, [k[0], k[1], k[2], 1]);
    // (each square is cut along the corners that are more alike: a slanting line is then a slant, and not a row of teeth)
  }, false, (i, j) => { const a = base + i * w + j; return far(a, a + w + 1) > far(a + 1, a + w); });
  g.smooth(m0);
  // the lamps in its eyes
  const n = new Vector3(), side = new Vector3(), q = new Quaternion(), mtx = new Matrix4(), e = 0.0005;
  for (const sx of [1, -1]) {
    const a = sx * 0.4, y = 0.0525, half = spl(kh, y), pt = (da: number, dy: number, out: Vector3) => {
      const r = relief(a + da, y + dy) + 0.0012;
      return out.set((spl(kw, y + dy) + r) * Math.sin(a + da) * hk, M.headY + (y + dy) * hk, (CZ + (spl(kf, y + dy) + r) * Math.cos(a + da)) * hk);
    };
    void half;
    const o = pt(0, 0, new Vector3());
    side.copy(pt(e * 40, 0, new Vector3())).sub(pt(-e * 40, 0, new Vector3())).normalize();
    n.crossVectors(side, pt(0, e * 4, new Vector3()).sub(pt(0, -e * 4, new Vector3())).normalize()).normalize();
    if (n.z < 0) n.negate();
    q.setFromRotationMatrix(mtx.makeBasis(side, n, new Vector3().crossVectors(side, n)));
    const m1 = g.mark();
    g.tube([[-0.002, 0.0125, 0.0058], [0.0006, 0.0125, 0.0058], [0.0016, 0.008, 0.0034]].map(([h, rx, rz]) => ({ c: o.clone().addScaledVector(n, h * hk), q: q.clone(), rx: rx * hk, rz: rz * hk, v: h })), 8, { mat: MAT.glow, skin: (_r, _i, _a, _p, s2) => s2.one(head), col: flat(c.glow), cap1: true });
    g.smooth(m1);
  }
}

// ---------------------------------------------------------------- worn

/** A yoke over the shoulders, neck to a hand below them, front and back, in the kind's colour with a white edge. */
export function yoke(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, c = W.out.yoke;
  if (!c) return;
  const sh = M.shY + 0.03 * s, neck = M.neckY + 0.03 * s, m0 = g.mark();
  // [height, how far off the coat, 0 the edge .. 1 the colour]
  const rows: [number, number, number][] = [[sh - 0.086 * s, 0.006, 0], [sh - 0.082 * s, 0.016, 0], [sh - 0.07 * s, 0.017, 0], [sh - 0.066 * s, 0.017, 1], [sh - 0.03 * s, 0.016, 1], [sh, 0.014, 1], [lerp(sh, neck, 0.55), 0.012, 1], [neck - 0.004 * s, 0.011, 0], [neck + 0.004 * s, 0.004, 0]];
  g.tube(rows.map(([y, ex, k]) => ({ ...coatRing(B, y, ex * s), s: k })), Math.round(34 * B.q), {
    mat: MAT.cloth, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o),
    col: (r, _i, _a, o) => { const k = r.s! > 0.5 ? c.col : c.edge; o[0] = k[0]; o[1] = k[1]; o[2] = k[2]; },
  });
  g.smooth(m0);
}

/** a ball, as a tube through rings */
function ball(g: Geo, at: Vector3, r: number, mat: number, col: readonly number[], bone: number, n = 6) {
  const m = g.mark(), rings: Ring[] = [];
  for (let i = 0; i <= 4; i++) { const t = (i / 4) * Math.PI, k = Math.max(0.12, Math.sin(t)); rings.push({ c: new Vector3(at.x, at.y - r * Math.cos(t), at.z), q: ID, rx: r * k, rz: r * k, v: i * r }); }
  g.tube(rings, n, { mat, skin: (_r, _i, _a, _p, o) => o.one(bone), col: flat(col), cap0: true, cap1: true });
  g.smooth(m);
}

/** Two balls of wool on short wires over the brow, the way a player's headdress has them. */
export function pompoms(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.pompoms, head = B.rig.id.head;
  if (!c) return;
  for (const sx of [1, -1]) {
    const foot = new Vector3(sx * 0.04 * hk, M.headY + 0.15 * hk, 0.07 * hk), top = new Vector3(sx * 0.068 * hk, M.headY + 0.215 * hk, 0.082 * hk), m = g.mark();
    g.tube([foot, top].map((v, i) => ({ c: v, q: new Quaternion().setFromUnitVectors(UP, top.clone().sub(foot).normalize()), rx: 0.0035 * hk, rz: 0.0035 * hk, v: i * 0.07 })), 5, { mat: MAT.metal, skin: (_r, _i, _a, _p, o) => o.one(head), col: flat([0.5, 0.4, 0.2]) });
    g.smooth(m);
    ball(g, top, 0.03 * hk, MAT.wool, c, head, Math.max(6, Math.round(10 * B.q)));
  }
}

/** Two pheasant's tail feathers from the crown, out, up and back in a long bow: barred, and as long as a leg. */
export function plumes(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, s = B.s, c = W.out.plumes, head = B.rig.id.head;
  if (!c) return;
  const n = Math.max(7, Math.round(12 * B.q)), L = 1.05 * s;
  for (const sx of [1, -1]) {
    const m = g.mark(), pts: Vector3[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new Vector3(sx * (0.04 * hk + 0.58 * L * Math.pow(t, 1.2)), M.headY + 0.15 * hk + L * 0.6 * Math.sin(t * 2.15), -0.03 * hk - 0.5 * L * t * t)); }
    const rings: Ring[] = pts.map((pt, i) => {
      const t = i / n, d = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      return { c: pt, q: new Quaternion().setFromUnitVectors(UP, d), rx: lerp(0.012, 0.026, Math.pow(Math.sin(t * Math.PI), 0.6)) * s * (t > 0.92 ? 0.35 : 1), rz: 0.004 * s, v: t * L, s: t };
    });
    g.tube(rings, 6, { mat: MAT.cloth, skin: (_r, _i, _a, _p, o) => o.one(head), cap1: true, col: (r, _i, _a, o) => { const k = Math.sin(r.s! * 34) > 0.25 ? c : OPERA.ink; o[0] = k[0]; o[1] = k[1]; o[2] = k[2]; } });
    g.smooth(m);
  }
  // what they stand in: a boss on the crown
  ball(g, new Vector3(0, M.headY + 0.17 * hk, -0.02 * hk), 0.032 * hk, MAT.wool, c, head, Math.max(6, Math.round(10 * B.q)));
}

/** An official's cap: black, in two steps, with a thin wing standing out to each side from behind the ears. */
export function wings(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.wings, head = B.rig.id.head;
  if (!c) return;
  const m0 = g.mark(), one = (_r: Ring, _i: number, _a: number, _p: Vector3, o: Skin) => { o.one(head); };
  // [height over the head bone, half width, half depth, how far back its middle is]: the low front step, then the tall back one
  const R = [[0.088, 0.082, 0.1, 0], [0.09, 0.089, 0.108, 0], [0.165, 0.088, 0.106, 0], [0.19, 0.08, 0.094, -0.008], [0.2, 0.072, 0.07, -0.028], [0.255, 0.07, 0.062, -0.034], [0.266, 0.058, 0.05, -0.034]];
  g.tube(R.map(([y, rx, rz, z], i) => ({ c: new Vector3(0, M.headY + y * hk, (-0.006 + z) * hk), q: ID, rx: rx * hk, rz: rz * hk, v: y * hk, s: i })), Math.max(12, Math.round(26 * B.q)), { mat: MAT.cloth, cap1: true, skin: one, col: flat(c.col) });
  g.smooth(m0);
  for (const sx of [1, -1]) {
    const m1 = g.mark(), q = new Quaternion().setFromUnitVectors(UP, new Vector3(sx, 0.06, -0.05).normalize());
    // [how far out from the head's middle, half height]: a stalk, then a long leaf
    g.tube([[0.07, 0.006], [0.12, 0.007], [0.16, 0.024], [0.25, 0.034], [0.34, 0.03], [0.39, 0.012]].map(([x, h]) => ({ c: new Vector3(sx * x * hk, M.headY + (0.13 + 0.06 * (x - 0.07)) * hk, (-0.085 - 0.05 * (x - 0.07)) * hk), q, rx: h * hk, rz: 0.004 * hk, v: x * hk })), 6, { mat: MAT.cloth, cap1: true, skin: one, col: flat(c.wing) });
    g.smooth(m1);
  }
}

/** Four flags on poles behind the shoulders, fanned: a player general's. Each a pole and a long three-cornered flag on its outer side. */
export function flags(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, c = W.out.flags;
  if (!c) return;
  const sh = M.shY, back = B.torso(sh - 0.08 * s), zb = back.cz - back.b - 0.03 * s, foot = new Vector3(), sk = new Skin();
  for (const [sx, lean, len] of [[1, 0.26, 0.74], [-1, 0.26, 0.74], [1, 0.72, 0.66], [-1, 0.72, 0.66]] as const) {
    foot.set(sx * (lean > 0.5 ? 0.095 : 0.045) * s, sh - 0.1 * s, zb);
    sk.clear(); B.torsoSkin(foot, sk);
    const dir = new Vector3(sx * Math.sin(lean), Math.cos(lean), -0.16).normalize(), out = new Vector3(sx * Math.cos(lean), -Math.sin(lean), -0.05).normalize(), nrm = new Vector3().crossVectors(dir, out).normalize();
    const tip = foot.clone().addScaledVector(dir, len * s), m = g.mark(), q = new Quaternion().setFromUnitVectors(UP, dir);
    g.tube([foot, tip].map((v, i) => ({ c: v.clone(), q, rx: 0.0065 * s, rz: 0.0065 * s, v: i * len })), 5, { mat: MAT.leather, skin: (_r, _i, _a, _p, o) => { o.clear(); for (let k = 0; k < 4; k++) if (sk.w[k] > 0) o.add(sk.b[k], sk.w[k]); }, col: flat(OPERA.wood), cap1: true });
    g.smooth(m);
    // the flag: along the pole from a third of the way up to its tip, its point out and a little down; an edge in white
    const secs: Vector3[][] = [], edge: Vector3[][] = [], th = 0.0022 * s;
    for (const u of [0, 0.25, 0.5, 0.75, 1]) {
      const at = foot.clone().addScaledVector(dir, lerp(0.36, 0.99, u) * len * s), w = Math.max(0.004, 0.3 * (1 - u) * (0.35 + 0.65 * ss(0, 0.2, u))) * s, far = at.clone().addScaledVector(out, w).addScaledVector(dir, -0.1 * w), mid = at.clone().lerp(far, 0.82);
      secs.push([at.clone().addScaledVector(nrm, th), mid.clone().addScaledVector(nrm, th), mid.clone().addScaledVector(nrm, -th), at.clone().addScaledVector(nrm, -th)]);
      edge.push([mid.clone().addScaledVector(nrm, th), far.clone().addScaledVector(nrm, th * 0.5), far.clone().addScaledVector(nrm, -th * 0.5), mid.clone().addScaledVector(nrm, -th)]);
    }
    prism(g, secs, sk, MAT.cloth, [c.col[0], c.col[1], c.col[2], 1]);
    prism(g, edge, sk, MAT.cloth, [c.edge[0], c.edge[1], c.edge[2], 1]);
  }
}

/** A rope in three turns at the left hip, hung from the sash. */
export function coil(W: Wardrobe) {
  const { B, gear: g } = W, s = B.s, c = W.out.coil, hips = B.rig.id.hips;
  if (!c) return;
  const t = B.torso(beltY(B) - 0.06 * s), n = Math.max(8, Math.round(16 * B.q));
  for (let k = 0; k < 3; k++) {
    const m = g.mark(), rings: Ring[] = [], R = (0.078 - 0.006 * k) * s, mid = new Vector3((t.w + 0.022 * s + 0.011 * s * k), beltY(B) - 0.1 * s - 0.012 * s * k, t.cz + 0.01 * s);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2 + k;
      rings.push({ c: new Vector3(mid.x + 0.01 * s * Math.sin(a * 2 + k), mid.y + R * Math.cos(a), mid.z + R * 0.92 * Math.sin(a)), q: new Quaternion().setFromUnitVectors(UP, new Vector3(0, -Math.sin(a), 0.92 * Math.cos(a)).normalize()), rx: 0.0095 * s, rz: 0.0095 * s, v: a * R });
    }
    g.tube(rings, 5, { mat: MAT.wool, skin: (_r, _i, _a, _p, o) => o.one(hips), col: flat(c), disp: (r, _i, a) => 0.0012 * s * Math.sin(r.v * 380 + a * 2) });
    g.smooth(m);
  }
}

// ---------------------------------------------------------------- carried

const STEEL = [0.56, 0.58, 0.6, 1], BRIGHT = [0.9, 0.91, 0.92, 1], IRON = [0.1, 0.1, 0.11, 1], BRASS = [0.78, 0.56, 0.24, 1];
const one = (_r: Ring, _i: number, _a: number, _p: Vector3, o: Skin) => { o.add(0, 1); };

/**
 * A short curved knife, in the grip's space: the fist at the origin, the blade up +Y, bent towards its edge at +Z. As wide as
 * two fingers and pointed; a thin collar and no guard, a grip wound in dark cord, a small iron ring behind it. The same in either hand.
 */
export function knifeGeo(s = 1): Geo {
  const g = new Geo(), sk = new Skin().one(0), from = g.verts, y0 = 0.052 * s, L = 0.235 * s, th = 0.0026 * s, secs: Vector3[][] = [], CORD: RGB = [0.022, 0.02, 0.02], IRON: RGB = [0.09, 0.095, 0.1];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, a = t * 0.75, y = y0 + (L * Math.sin(a)) / 0.75, mid = (L * (1 - Math.cos(a))) / 0.75, w = (t < 0.65 ? lerp(0.0115, 0.0145, t / 0.65) : lerp(0.0145, 0.0006, ((t - 0.65) / 0.35) ** 1.5)) * s, up = Math.sin(a), out = Math.cos(a), p = (x: number, e: number): Vector3 => new Vector3(x, y - up * e, mid + out * e);
    secs.push([p(-th, -w), p(th, -w), p(th * 0.8, w * 0.35), p(0, w), p(-th * 0.8, w * 0.35)]);
  }
  prism(g, secs, sk, MAT.metal, STEEL);
  // (ground bright along the edge)
  for (let v = from; v < g.verts; v++) { const y = g.pos[v * 3 + 1], a = Math.asin(Math.min(1, Math.max(0, ((y - y0) * 0.75) / L))), k = g.pos[v * 3 + 2] - (L * (1 - Math.cos(a))) / 0.75 > 0.003 * s ? BRIGHT : STEEL; for (let i = 0; i < 3; i++) g.col[v * 4 + i] = k[i]; }
  const m = g.mark();
  g.tube([[0.046, 0.009, 0.013], [0.048, 0.0115, 0.0165], [0.055, 0.0115, 0.0165], [0.057, 0.006, 0.013]].map(([y, rx, rz]) => ({ c: new Vector3(0, y * s, 0), q: ID, rx: rx * s, rz: rz * s, v: y })), 8, { mat: MAT.metal, skin: one, col: flat(IRON), cap0: true, cap1: true });
  const grip: Ring[] = []; for (let i = 0; i <= 6; i++) { const y = lerp(-0.062, 0.047, i / 6) * s; grip.push({ c: new Vector3(0, y, 0), q: ID, rx: 0.0105 * s, rz: 0.0135 * s, v: y }); }
  g.tube(grip, 8, { mat: MAT.wool, skin: one, col: flat(CORD), disp: (r, _i, a) => 0.001 * s * Math.sin(r.v * 480 + a * 2), cap0: true });
  const ring: Ring[] = []; for (let i = 0; i <= 9; i++) { const a = (i / 9) * Math.PI * 2; ring.push({ c: new Vector3(0, (-0.076 + 0.0115 * Math.cos(a)) * s, 0.0115 * Math.sin(a) * s), q: new Quaternion().setFromUnitVectors(UP, new Vector3(0, -Math.sin(a), Math.cos(a))), rx: 0.0026 * s, rz: 0.0026 * s, v: a }); }
  g.tube(ring, 5, { mat: MAT.metal, skin: one, col: flat(IRON) }); g.smooth(m);
  return g;
}

/**
 * A butterfly sword, in the grip's space: the fist at the origin, the blade up +Y, its edge toward +Z. Short and broad,
 * one edge, a hook at the back of the guard and a brass bow over the knuckles.
 */
export function butterflyGeo(cord: readonly number[], s = 1): Geo {
  const g = new Geo(), sk = new Skin().one(0), from = g.verts;
  const y0 = 0.066 * s, L = 0.36 * s, th = 0.003 * s, back = -0.02 * s, secs: Vector3[][] = [];
  for (const [t, edge] of [[0, 0.03], [0.06, 0.056], [0.6, 0.064], [0.86, 0.05], [1, 0.004]] as const) {
    const y = y0 + L * t, ze = edge * s;
    secs.push([new Vector3(-th, y, back), new Vector3(th, y, back), new Vector3(th * 0.8, y, lerp(back, ze, 0.72)), new Vector3(0, y, ze), new Vector3(-th * 0.8, y, lerp(back, ze, 0.72))]);
  }
  prism(g, secs, sk, MAT.metal, STEEL);
  for (let v = from; v < g.verts; v++) { const z = g.pos[v * 3 + 2] / s, k = z > 0.04 ? BRIGHT : STEEL; for (let i = 0; i < 3; i++) g.col[v * 4 + i] = k[i]; }
  // the guard, with its hook up the back of the blade; the bow over the knuckles; the grip in cord
  const m0 = g.mark();
  g.tube([[0.052, 0.012, 0.02], [0.056, 0.016, 0.034], [0.064, 0.016, 0.034], [0.068, 0.012, 0.02]].map(([y, rx, rz]) => ({ c: new Vector3(0, y * s, 0.006 * s), q: ID, rx: rx * s, rz: rz * s, n: 4, v: y })), 8, { mat: MAT.metal, skin: one, col: flat(BRASS) });
  g.smooth(m0);
  const m1 = g.mark(), hook: Ring[] = [], bow: Ring[] = [];
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * 2.4, at = new Vector3(0, (0.062 + 0.045 * Math.sin(a)) * s, (-0.03 - 0.03 * (1 - Math.cos(a))) * s); hook.push({ c: at, q: new Quaternion().setFromUnitVectors(UP, new Vector3(0, Math.cos(a), -Math.sin(a)).normalize()), rx: 0.0045 * s, rz: 0.0045 * s, v: a * 0.03 }); }
  g.tube(hook, 5, { mat: MAT.metal, skin: one, col: flat(BRASS), cap1: true });
  for (let i = 0; i <= 7; i++) { const a = (i / 7) * Math.PI, at = new Vector3(0, (-0.014 + 0.07 * Math.cos(a)) * s, (0.02 + 0.036 * Math.sin(a)) * s); bow.push({ c: at, q: new Quaternion().setFromUnitVectors(UP, new Vector3(0, -Math.sin(a), Math.cos(a)).normalize()), rx: 0.006 * s, rz: 0.003 * s, v: a * 0.05 }); }
  g.tube(bow, 5, { mat: MAT.metal, skin: one, col: flat(BRASS) });
  g.smooth(m1);
  const m2 = g.mark(), grip: Ring[] = [];
  for (let i = 0; i <= 6; i++) { const y = lerp(-0.075, 0.054, i / 6) * s; grip.push({ c: new Vector3(0, y, 0), q: ID, rx: 0.0125 * s, rz: 0.016 * s, v: y }); }
  g.tube(grip, 8, { mat: MAT.wool, skin: one, col: flat(cord), disp: (r, _i, a) => 0.001 * s * Math.sin(r.v * 480 + a * 2), cap0: true });
  g.smooth(m2);
  return g;
}

/**
 * The rope dart, in the grip's space as a knife is: a long steel spike out of the top of the fist, rings under its head, a
 * tuft of the kind's colour, and the rope out of the bottom of the fist in a loop back up to the wrist.
 */
export function dartGeo(tuft: readonly number[], rope: readonly number[], s = 1): Geo {
  const g = new Geo(), sk = new Skin().one(0), secs: Vector3[][] = [];
  for (const [y, r] of [[0.05, 0.007], [0.075, 0.016], [0.12, 0.013], [0.3, 0.002]] as const) secs.push([new Vector3(-r * s, y * s, 0), new Vector3(0, y * s, -r * s), new Vector3(r * s, y * s, 0), new Vector3(0, y * s, r * s)]);
  prism(g, secs, sk, MAT.metal, BRIGHT);
  for (const y of [0.052, 0.062]) {
    const m = g.mark();
    g.tube([[-0.004, 0.009], [-0.002, 0.0125], [0.002, 0.0125], [0.004, 0.009]].map(([dy, r]) => ({ c: new Vector3(0, (y + dy) * s, 0), q: ID, rx: r * s, rz: r * s, v: dy })), 6, { mat: MAT.metal, skin: one, col: flat(BRASS) });
    g.smooth(m);
  }
  // the tuft, hanging from under the head to the fist's side
  const m1 = g.mark();
  g.tube([[0.048, 0.006, 0.014], [0.02, 0.016, 0.028], [-0.05, 0.02, 0.034], [-0.11, 0.012, 0.038], [-0.14, 0.003, 0.04]].map(([y, r, z]) => ({ c: new Vector3(0, y * s, z * s), q: ID, rx: r * s, rz: r * s, v: y })), 6, { mat: MAT.wool, skin: one, col: flat(tuft), cap1: true, disp: (r, _i, a) => 0.002 * s * Math.sin(a * 5 + r.v * 90) });
  g.smooth(m1);
  // the rope: through the fist, and a loop of it hanging below
  const m2 = g.mark(), loop: Ring[] = [];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 1.7, at = new Vector3(0, (-0.05 - 0.085 * Math.sin(a * 0.59) - 0.05 * (1 - Math.cos(a))) * s, (-0.07 * Math.sin(a)) * s); loop.push({ c: at, q: new Quaternion().setFromUnitVectors(UP, new Vector3(0, -Math.cos(a) - 0.2, -Math.cos(a * 0.8)).normalize()), rx: 0.0075 * s, rz: 0.0075 * s, v: i * 0.03 }); }
  g.tube([{ c: new Vector3(0, 0.05 * s, 0), q: ID, rx: 0.0075 * s, rz: 0.0075 * s, v: -0.1 }, { c: new Vector3(0, -0.05 * s, 0), q: ID, rx: 0.0075 * s, rz: 0.0075 * s, v: 0 }], 5, { mat: MAT.wool, skin: one, col: flat(rope) });
  g.tube(loop, 5, { mat: MAT.wool, skin: one, col: flat(rope), cap1: true, disp: (r, _i, a) => 0.001 * s * Math.sin(r.v * 380 + a * 2) });
  g.smooth(m2);
  return g;
}

/**
 * The smoke lantern, in the grip's space: the fist at the origin round a stick that stands up +Y, a crook at its top
 * toward +Z, and from the crook a paper lantern that is all light, ribbed, with a dark cap and foot and a tuft under it.
 */
export function lanternGeo(glow: readonly number[], s = 1): Geo {
  const g = new Geo(), top = 0.66, arm = 0.13;
  const m0 = g.mark(), stick: Ring[] = [[-0.14, 0], [0.1, 0], [top - 0.04, 0], [top, 0.02], [top + 0.015, 0.06], [top + 0.012, arm]].map(([y, z], i, l) => {
    const nx = l[Math.min(l.length - 1, i + 1)], pv = l[Math.max(0, i - 1)];
    return { c: new Vector3(0, y * s, z * s), q: new Quaternion().setFromUnitVectors(UP, new Vector3(0, nx[0] - pv[0], nx[1] - pv[1]).normalize()), rx: 0.0085 * s, rz: 0.0085 * s, v: y };
  });
  g.tube(stick, 6, { mat: MAT.leather, skin: one, col: flat(OPERA.wood), cap0: true, cap1: true });
  g.smooth(m0);
  // the cord it hangs by, the cap, the foot, the tuft
  const y1 = top - 0.03, yc = y1 - 0.135, dark = (rows: number[][], mat: number, col: readonly number[]) => { const m = g.mark(); g.tube(rows.map(([y, r]) => ({ c: new Vector3(0, y * s, arm * s), q: ID, rx: r * s, rz: r * s, v: y })), 8, { mat, skin: one, col: flat(col), cap0: true, cap1: true }); g.smooth(m); };
  dark([[y1 - 0.004, 0.003], [top + 0.012, 0.003]], MAT.leather, IRON);
  dark([[y1 - 0.03, 0.05], [y1 - 0.012, 0.042], [y1 - 0.004, 0.02]], MAT.leather, IRON);
  dark([[yc - 0.112, 0.02], [yc - 0.104, 0.04], [yc - 0.092, 0.048]], MAT.leather, IRON);
  dark([[yc - 0.25, 0.004], [yc - 0.17, 0.016], [yc - 0.112, 0.008]], MAT.wool, glow);
  // the paper: a round body, pinched at each rib
  const m1 = g.mark(), rows: Ring[] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10, y = lerp(yc - 0.094, y1 - 0.028, t), r = 0.05 + 0.058 * Math.pow(Math.sin(t * Math.PI), 0.7); rows.push({ c: new Vector3(0, y * s, arm * s), q: ID, rx: r * s, rz: r * s, v: y, s: t }); }
  g.tube(rows, 10, { mat: MAT.glow, skin: one, col: flat(glow), disp: (r) => -0.004 * s * Math.pow(Math.abs(Math.cos(r.s! * Math.PI * 5)), 6) });
  g.smooth(m1);
  return g;
}

/**
 * The Red Mask's blade on a pole, in the grip's space as a long gun is (gang.ts): the right fist at the origin, the pole
 * up +Y, the edge toward +Z. The left hand's place is 0.46 m up the pole. A lacquered shaft, a brass collar and a tuft
 * of red under a broad curved blade with a tooth on its back; a spike at the foot.
 */
export function guandaoGeo(tuft: readonly number[], s = 1): Geo {
  const g = new Geo(), sk = new Skin().one(0), foot = -0.8, neck = 0.98, L = 0.62;
  const m0 = g.mark();
  g.tube([[foot, 0.017], [-0.2, 0.0165], [0.5, 0.0165], [neck, 0.0165]].map(([y, r]) => ({ c: new Vector3(0, y * s, 0), q: ID, rx: r * s, rz: r * s, v: y })), 7, { mat: LACQUER, skin: one, col: flat(OPERA.wood) });
  g.tube([[foot - 0.15, 0.002], [foot - 0.03, 0.014], [foot, 0.02], [foot + 0.02, 0.02], [foot + 0.025, 0.016]].map(([y, r]) => ({ c: new Vector3(0, y * s, 0), q: ID, rx: r * s, rz: r * s, v: y })), 6, { mat: MAT.metal, skin: one, col: flat(STEEL), cap0: true });
  g.tube([[neck - 0.05, 0.016], [neck - 0.045, 0.024], [neck - 0.005, 0.026], [neck, 0.036], [neck + 0.012, 0.036], [neck + 0.016, 0.02]].map(([y, r]) => ({ c: new Vector3(0, y * s, 0), q: ID, rx: r * s, rz: r * s, v: y })), 8, { mat: MAT.metal, skin: one, col: flat(BRASS) });
  g.smooth(m0);
  const m1 = g.mark();
  g.tube([[neck - 0.05, 0.026], [neck - 0.09, 0.05], [neck - 0.17, 0.056], [neck - 0.27, 0.03], [neck - 0.3, 0.006]].map(([y, r]) => ({ c: new Vector3(0, y * s, 0), q: ID, rx: r * s, rz: r * s, v: y })), 8, { mat: MAT.wool, skin: one, col: flat(tuft), cap1: true, disp: (r, _i, a) => 0.004 * s * Math.sin(a * 5 + r.v * 60) });
  g.smooth(m1);
  // the blade: narrow out of the collar, broadest two thirds up, its point swept back; a tooth on the back
  const from = g.verts, th = 0.0042 * s, secs: Vector3[][] = [];
  for (const [t, edge, back] of [[0, 0.026, -0.022], [0.1, 0.07, -0.03], [0.42, 0.105, -0.034], [0.7, 0.118, -0.03], [0.88, 0.085, 0.0], [1, 0.012, 0.004]] as const) {
    const y = (neck + 0.016 + L * t) * s, ze = edge * s, zb = back * s;
    secs.push([new Vector3(-th, y, zb), new Vector3(th, y, zb), new Vector3(th * 0.8, y, lerp(zb, ze, 0.75)), new Vector3(0, y, ze), new Vector3(-th * 0.8, y, lerp(zb, ze, 0.75))]);
  }
  prism(g, secs, sk, MAT.metal, STEEL);
  for (let v = from; v < g.verts; v++) { const z = g.pos[v * 3 + 2] / s, k = z > 0.07 ? BRIGHT : STEEL; for (let i = 0; i < 3; i++) g.col[v * 4 + i] = k[i]; }
  const y2 = (neck + 0.016 + L * 0.5) * s;
  prism(g, [[new Vector3(-th, y2 - 0.05 * s, -0.03 * s), new Vector3(th, y2 - 0.05 * s, -0.03 * s), new Vector3(0, y2 + 0.03 * s, -0.03 * s)], [new Vector3(-th * 0.3, y2 + 0.02 * s, -0.085 * s), new Vector3(th * 0.3, y2 + 0.02 * s, -0.085 * s), new Vector3(0, y2 + 0.03 * s, -0.086 * s)]], sk, MAT.metal, STEEL);
  return g;
}
