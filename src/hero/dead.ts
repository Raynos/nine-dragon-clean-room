// The jiangshi, who hop: the Maze's dead, stood up again by a strip of paper. Made to be nobody's idea of a living man
// at any distance: grey-green skin, a robe to the ankle the colour of deep water, a round cap with its brim turned up and
// a red bead on its crown, a pigtail down the back, and over the face a strip of yellow paper from the cap's brim to the
// chin, with red strokes on it and a seal that shines. Both arms are held straight out in front (anim/animator.ts,
// carry 'claws'), and the body does not bend.
// Invented, from numbers: the strokes on the paper are strokes and no writing.
import { Quaternion, Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin, type Ring } from './geo';
import { prism, type RGB, type Wardrobe } from './garments';
import { lerp, ss } from './rng';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
/**
 * Their colours, as the eye sees them in the sun. `jade` is the light of a talisman that can be torn off (combat/view.ts,
 * JADE); `skin` is what `pallor` 1 makes of anybody's skin (body.ts).
 */
export const DEAD = {
  robe: [0.012, 0.03, 0.048] as RGB, robe2: [0.03, 0.022, 0.045] as RGB, trim: hex(0x6a8f86), ink: [0.008, 0.008, 0.01] as RGB, paper: hex(0xe9dfae), mark: hex(0xb3261e), bead: hex(0xc4212c),
  jade: hex(0x9cf5d6), skin: [0.3, 0.4, 0.36] as RGB,
};

const flat = (c: readonly number[]) => (_r: Ring, _i: number, _a: number, o: number[]) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; };
const ID = new Quaternion(), UP = new Vector3(0, 1, 0);

/** how far in front of the head bone the cap's brim comes, and so where the paper hangs from (head units) */
const BRIM_Z = 0.124;
/** The paper's middle line, top to foot (v 0..1), in head units from the head bone: out from under the brim, then straight down clear of the nose, its foot curled out. */
export function paperAt(v: number, out: Vector3): Vector3 {
  return out.set(0, lerp(0.128, -0.105, v), BRIM_Z + 0.03 * ss(0, 0.3, v) + 0.012 * ss(0.8, 1, v) ** 2);
}
/** half the paper's width (head units) */
export const PAPER_HALF = 0.03;

/** A round cap: a brim turned up all round, wider at its top than its foot, a low crown inside it and a bead on the crown. */
export function deadCap(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.deadCap, head = B.rig.id.head;
  if (!c) return;
  const one = (_r: Ring, _i: number, _a: number, _p: Vector3, o: Skin) => { o.one(head); }, nu = Math.max(12, Math.round(26 * B.q)), cz = -0.006;
  // [height over the head bone, half width, half depth, 0 the brim .. 1 the crown]
  const R = [[0.096, 0.08, 0.098, 0], [0.094, 0.088, 0.106, 0], [0.12, 0.098, 0.117, 0], [0.152, 0.108, 0.13, 0], [0.157, 0.104, 0.126, 0], [0.15, 0.093, 0.113, 0], [0.146, 0.089, 0.108, 1], [0.19, 0.08, 0.097, 1], [0.215, 0.058, 0.07, 1], [0.228, 0.03, 0.036, 1], [0.232, 0.012, 0.014, 1]];
  const m0 = g.mark();
  g.tube(R.map(([y, rx, rz, k], i) => ({ c: new Vector3(0, M.headY + y * hk, cz * hk), q: ID, rx: rx * hk, rz: rz * hk, v: i * 0.01, s: k })), nu, {
    mat: MAT.cloth, cap1: true, skin: one, col: (r, _i, _a, o) => { const col = r.s! > 0.5 ? c.col : c.brim; o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; },
  });
  g.smooth(m0);
  const m1 = g.mark(), top = M.headY + 0.23 * hk;
  g.tube([[0, 0.008], [0.006, 0.017], [0.02, 0.02], [0.034, 0.015], [0.04, 0.006]].map(([y, r]) => ({ c: new Vector3(0, top + y * hk, cz * hk), q: ID, rx: r * hk, rz: r * hk, v: y })), 8, { mat: MAT.cloth, cap1: true, skin: one, col: flat(c.bead) });
  g.smooth(m1);
}

/**
 * The paper that keeps it standing: a strip from under the cap's brim to the chin, hung clear of the face. Red strokes
 * down it, and at its middle a seal that is a light: it shines when the paper can be torn off (Hero.neon).
 */
export function talisman(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, c = W.out.talisman, head = B.rig.id.head;
  if (!c) return;
  const sk = new Skin().one(head), th = 0.0009, at = new Vector3(), a = new Vector3(), b = new Vector3(), n = new Vector3(), X = new Vector3(1, 0, 0);
  /** a point of the paper: u -1..1 across, v 0..1 down, `off` in front of it (head units), in the body's space */
  const P = (u: number, v: number, off: number, out: Vector3): Vector3 => {
    paperAt(v, at); paperAt(Math.min(1, v + 0.02), a); paperAt(Math.max(0, v - 0.02), b);
    n.crossVectors(X, a.sub(b).normalize()).normalize();
    if (n.z < 0) n.negate();
    return out.set((u * PAPER_HALF + n.x * off) * hk, M.headY + (at.y + n.y * off) * hk, (at.z + n.z * off) * hk);
  };
  const rows = Math.max(6, Math.round(10 * B.q)), secs: Vector3[][] = [];
  for (let i = 0; i <= rows; i++) { const v = i / rows; secs.push([P(-1, v, th, new Vector3()), P(1, v, th, new Vector3()), P(1, v, -th, new Vector3()), P(-1, v, -th, new Vector3())]); }
  prism(g, secs, sk, MAT.cloth, [c.paper[0], c.paper[1], c.paper[2], 1]);
  // the strokes, as [u, v] to [u, v] and half a width: a bar, a long downstroke through the seal, two ticks, a hook at the foot
  const strokes: [number, number, number, number, number][] = [
    [-0.7, 0.09, 0.7, 0.09, 0.16], [0, 0.05, 0, 0.3, 0.14], [-0.62, 0.2, -0.2, 0.27, 0.11], [0.62, 0.2, 0.2, 0.27, 0.11],
    [0, 0.6, 0, 0.9, 0.14], [-0.66, 0.68, 0.66, 0.68, 0.12], [-0.6, 0.8, -0.25, 0.92, 0.11], [0.6, 0.8, 0.25, 0.92, 0.11],
  ];
  for (const [u0, v0, u1, v1, w] of strokes) {
    // (in the paper's own flat: across is u, down is v; v is about 4.5 times as long as u is wide)
    const du = (u1 - u0), dv = (v1 - v0) * 4.5, l = Math.hypot(du, dv), px = (-dv / l) * w, pv = ((du / l) * w) / 4.5, ss2: Vector3[][] = [];
    for (const t of [0, 0.5, 1]) { const u = lerp(u0, u1, t), v = lerp(v0, v1, t); ss2.push([P(u + px, v + pv, th + 0.0001, new Vector3()), P(u - px, v - pv, th + 0.0001, new Vector3()), P(u - px, v - pv, th + 0.0011, new Vector3()), P(u + px, v + pv, th + 0.0011, new Vector3())]); }
    prism(g, ss2, sk, MAT.cloth, [c.mark[0], c.mark[1], c.mark[2], 1]);
  }
  // the seal: a round of light on the paper's middle
  const o = P(0, 0.45, th + 0.0004, new Vector3()), nn = P(0, 0.45, th + 0.01, new Vector3()).sub(o).normalize(), q = new Quaternion().setFromUnitVectors(UP, nn), m = g.mark();
  g.tube([[0, 0.017], [0.0012, 0.017], [0.002, 0.01]].map(([h, r]) => ({ c: o.clone().addScaledVector(nn, h * hk), q, rx: r * hk, rz: r * hk, v: h })), 10, { mat: MAT.glow, skin: (_r, _i, _a, _p, s2) => s2.one(head), col: flat(c.glow), cap1: true });
  g.smooth(m);
}

/** A pigtail: from under the cap at the nape straight down the back to the belt, thick as a thumb, bound at its end. */
export function pigtail(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, s = B.s, c = W.out.pigtail, head = B.rig.id.head;
  if (!c) return;
  const top = M.headY + 0.07 * hk, foot = M.shY - 0.36 * s, n = 8, rings: Ring[] = [], m = g.mark(), p = new Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = lerp(top, foot, t), back = B.torso(Math.min(y, M.shY - 0.02 * s)), z = t < 0.25 ? lerp(-0.1 * hk, back.cz - back.b - 0.016 * s, ss(0, 0.25, t)) : back.cz - back.b - 0.016 * s;
    rings.push({ c: new Vector3(0, y, z), q: ID, rx: (i === n ? 0.006 : i === n - 1 ? 0.014 : 0.012) * s, rz: (i === n ? 0.006 : 0.011) * s, v: t, s: t });
  }
  g.tube(rings, 7, {
    mat: MAT.hair, cap1: true, col: (r, _i, _a, o) => { const k = r.s! > 0.8 && r.s! < 0.95 ? c.tie : c.col; o[0] = k[0]; o[1] = k[1]; o[2] = k[2]; },
    // the plait: a twist of bumps down it
    disp: (r, _i, a) => 0.0025 * s * Math.sin(r.s! * 60 + a * 2),
    skin: (r, _i, _a, _p, o) => { o.clear(); if (r.s! < 0.12) o.one(head); else B.torsoSkin(p.copy(r.c), o); },
  });
  g.smooth(m);
}
