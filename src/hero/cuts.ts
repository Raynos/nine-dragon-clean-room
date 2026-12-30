// The hair of the people in the street: eleven cuts, each a mass that stands off the skull, combed one way, with locks laid over it that break its
// surface and its edge, and a few hairs that have come loose. (The hero's and the named people's hair is head.ts's own, or a finished head's.)
// Everything is said in the head's own space (m), round its middle: an angle (0 the brow, PI the nape) and a height, which above the ears goes on over the crown.
import { Quaternion, Vector3 } from 'three';
import { Geo, MAT, type Ring, type Skin } from './geo';
import { clamp, fbm, lerp, rng, ss } from './rng';

export type CutName = 'bob' | 'fringe' | 'knot' | 'tail' | 'plait' | 'perm' | 'side' | 'back' | 'crop' | 'thin' | 'bowl';
type RGB = readonly [number, number, number];
const YC = 0.08, ZC = -0.004, CAP = 0.1, TOP = YC + CAP * Math.PI / 2, G = (d: number, s: number): number => Math.exp(-(d * d) / (s * s));

interface Cut {
  /** how low it grows or hangs, `a` round the head */ low(a: number, th: number): number;
  /** how far it stands off the skull (m): `up` 0 at the ears' tops .. 1 on the crown */ thick(a: number, up: number, th: number): number;
  /** away from a parting, back to a point, or down from the crown */ comb: 'part' | 'back' | 'crown'; at: readonly [number, number, number];
  /** below the ears' tops it hangs straight, so far out from the skull there (m) */ hang?: number;
  /** locks laid over it, how long and how wide (m); how much they lift at their ends */ locks: number; long: number; wide: number; lift: number;
  /** how deep the furrows between its strands are, 1 is combed hair, and how wide one strand is (rad) */ rough: number; strand: number;
  /** short hairs along its edge, and loose ones at nape and temples */ edge: number; loose: number;
  tied?: 'knot' | 'tail' | 'plait'; curls?: boolean;
}
/** the brow's edge of hair: a little lower in the middle, a corner at each temple, down before the ear and round behind it to the nape. `brow`: how much higher */
const line = (a: number, th: number, brow: number, temple: number, ear: number, nape: number): number => {
  const front = 0.129 + brow + 0.007 * ss(0.12, 0.6, a) + 0.0022 * Math.sin(th * 6.1 + 0.8) + 0.0014 * Math.sin(th * 13 + 2), side = lerp(front - temple * ss(0.62, 1.0, a), ear, ss(0.92, 1.2, a));
  return lerp(lerp(side, 0.07, ss(1.26, 1.44, a)), nape, ss(1.72, 2.2, a));
};
/** hair that covers the ear: from the temple straight down to `hem` */
const curtain = (a: number, th: number, brow: number, from: number, hem: number): number => lerp(0.129 + brow + 0.002 * Math.sin(th * 7), hem + 0.004 * Math.sin(th * 9 + 1), ss(from, from + 0.2, a));

export const CUTS: Readonly<Record<CutName, Cut>> = {
  // ---- women
  bob: { low: (a, th) => curtain(a, th, 0.004, 0.86, -0.052 - 0.008 * ss(2.6, 1.4, a)), thick: (a, up) => 0.013 + 0.007 * up - 0.004 * ss(0.9, 0.2, a) * (1 - up), comb: 'part', at: [0.026, 0.17, 0], hang: 0.017, locks: 30, long: 0.17, wide: 0.021, lift: 0.004, rough: 1, strand: 0.3, edge: 12, loose: 0 },
  fringe: { low: (a, th) => curtain(a, th, -0.046 + 0.004 * Math.sin(th * 11), 0.8, -0.034 - 0.012 * ss(2.6, 1.4, a)), thick: (a, up) => 0.012 + 0.008 * up, comb: 'crown', at: [0.006, 0.182, -0.03], hang: 0.016, locks: 30, long: 0.13, wide: 0.02, lift: 0.004, rough: 0.9, strand: 0.28, edge: 18, loose: 0 },
  knot: { low: (a, th) => line(a, th, 0.002, 0.03, 0.055, -0.014), thick: (a, up) => 0.0055 + 0.005 * up + 0.003 * G(a - 1.5, 0.4), comb: 'back', at: [0, 0.045, -0.108], locks: 18, long: 0.11, wide: 0.015, lift: 0.0015, rough: 0.55, strand: 0.2, edge: 20, loose: 12, tied: 'knot' },
  tail: { low: (a, th) => line(a, th, 0, 0.026, 0.05, -0.016), thick: (a, up) => 0.006 + 0.007 * up + 0.003 * G(a - 1.5, 0.4), comb: 'back', at: [0, 0.075, -0.112], locks: 20, long: 0.12, wide: 0.016, lift: 0.002, rough: 0.7, strand: 0.22, edge: 20, loose: 14, tied: 'tail' },
  plait: { low: (a, th) => line(a, th, 0, 0.026, 0.05, -0.016), thick: (a, up) => 0.006 + 0.005 * up + 0.003 * G(a - 1.5, 0.4), comb: 'back', at: [0, 0.02, -0.1], locks: 18, long: 0.12, wide: 0.015, lift: 0.0015, rough: 0.6, strand: 0.2, edge: 18, loose: 10, tied: 'plait' },
  perm: { low: (a, th) => line(a, th, 0.002, 0.016, 0.036, -0.022), thick: (a, up) => 0.021 + 0.009 * up - 0.006 * ss(0.9, 0.2, a) * (1 - up), comb: 'crown', at: [0, 0.18, -0.03], locks: 46, long: 0.036, wide: 0.02, lift: 0.009, rough: 1, strand: 0.3, edge: 14, loose: 4, curls: true },
  // ---- men
  side: { low: (a, th) => line(a, th, 0.003, 0.034, 0.05, -0.016), thick: (a, up, th) => 0.005 + 0.012 * up + 0.009 * G(th + 0.35, 0.8) * up, comb: 'part', at: [0.042, 0.17, 0], locks: 34, long: 0.082, wide: 0.018, lift: 0.005, rough: 1, strand: 0.26, edge: 22, loose: 4 },
  back: { low: (a, th) => line(a, th, 0.007, 0.034, 0.052, -0.014), thick: (a, up) => 0.005 + 0.011 * up + 0.004 * ss(0.9, 0, a) * up, comb: 'back', at: [0, 0.0, -0.1], locks: 30, long: 0.09, wide: 0.017, lift: 0.004, rough: 1, strand: 0.2, edge: 20, loose: 4 },
  crop: { low: (a, th) => line(a, th, 0.002, 0.028, 0.054, -0.008), thick: (a, up) => 0.0035 + 0.011 * up, comb: 'crown', at: [0.012, 0.18, -0.045], locks: 58, long: 0.034, wide: 0.014, lift: 0.009, rough: 0.8, strand: 0.36, edge: 26, loose: 0 },
  thin: { low: (a, th) => line(a, th, 0.03 * ss(0.95, 0.3, a), 0.03, 0.05, -0.014), thick: (a, up) => 0.0045 + 0.001 * up, comb: 'back', at: [0, 0.03, -0.1], locks: 26, long: 0.075, wide: 0.012, lift: 0.003, rough: 0.7, strand: 0.16, edge: 22, loose: 6 },
  // ---- children
  bowl: { low: (a, th) => lerp(lerp(0.09 + 0.003 * Math.sin(th * 12), 0.044, ss(0.75, 1.05, a)), 0.012, ss(1.6, 2.5, a)), thick: (a, up) => 0.011 + 0.008 * up, comb: 'crown', at: [0.01, 0.182, -0.035], hang: 0.007, locks: 34, long: 0.1, wide: 0.02, lift: 0.004, rough: 0.9, strand: 0.28, edge: 22, loose: 0 },
};
const BLACK: RGB = [0.017, 0.014, 0.013], WHITE: RGB = [0.3, 0.295, 0.29];
/** hair of a cut, for an outfit: what it all comes to is what the scalp, the brows and a figure far off are painted in. `brown`: how much lighter than black */
export const hairOf = (cut: CutName, grey = 0, brown = 0): { col: [number, number, number]; style: 'short' | 'long' | 'bun'; cut: CutName; grey: number } => ({
  col: [0, 1, 2].map((i) => lerp(BLACK[i] * (1 + brown * [1.4, 0.9, 0.5][i]), WHITE[i], grey * 0.9)) as [number, number, number], style: CUTS[cut].tied === 'knot' ? 'bun' : cut === 'bob' || cut === 'fringe' || cut === 'tail' ? 'long' : 'short', cut, grey });
/** somebody's hair as it lies under what they wear on it */
export const hairUnder = <H extends object>(o: { hair: H; hat?: unknown; cap?: unknown; hood?: unknown; band?: unknown }): H & { under: boolean; openTop: boolean } => {
  const covered = !!(o.hat || o.cap || o.hood);
  return { ...o.hair, under: covered || !!o.band, openTop: !covered && !!o.band };
};
export const isCut = (c: string | undefined): c is CutName => !!c && c in CUTS;
/** where the scalp's painted roots begin (facetex.ts): a little above the lowest hair, and never on a cheek or an ear that hair hangs over */
export const rootsOf = (name: CutName, theta: number): number => { const a = Math.abs(theta), c = CUTS[name]; return c.hang ? line(a, theta, 0, 0.026, 0.056, -0.016) : c.low(a, theta); };

export interface Grow {
  g: Geo; sk: Skin; name: CutName; col: RGB; hk: number; origin: Vector3; head: number; neck: number; q: number; seed: number;
  /** The street mesh cut keeps only a single quad across a lock. */ street?: boolean;
  /** Linen tied around the brow leaves the crown uncovered. */ openTop?: boolean;
  /** On close residents the sparse roots show some of the scalp. */ skin?: RGB;
  /** grey among the black, 0 to 1 */ grey: number; /** pressed flat by what is worn over it */ under: boolean;
  /** the skull's skin at an angle and a height */ cast(theta: number, Y: number, out: Vector3): void; /** the first free number for a lock */ card: number;
}

/** Broad flat roots show as teeth across the brow. Start in a few fibres,
 * then open and taper along the comb. The undercoat fills the gaps. */
export const streetLock = (t: number): number => (.064 + .89 * ss(.08, .54, t)) * (1 - .985 * ss(.45, 1, t));

export function growHair(o: Grow): void {
  const { g, sk, col, hk, origin, q } = o, C = CUTS[o.name], r = rng(o.seed), AT = new Vector3(...C.at), P = new Vector3(), N = new Vector3(), D = new Vector3(), S = new Vector3(), MID = new Vector3(0, YC, ZC);
  const few = q < 0.45 ? 0.6 : 1, n_ = (n: number, least = 0): number => Math.max(least, Math.round(n * few)); let card = o.card;
  // ---- the skull once, so that hair can be laid without asking the sculpt again
  const NA = 48, NY = 34, Y0 = -0.09, skull = new Float32Array((NA + 1) * (NY + 1));
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) { const Y = lerp(Y0, TOP, j / NY); o.cast(-Math.PI + (i / NA) * Math.PI * 2, Y, P); skull[j * (NA + 1) + i] = Math.hypot(P.x, P.y - (Y < YC ? Y : YC), P.z - ZC); }
  const bone = (th: number, Y: number): number => {
    const x = clamp((th + Math.PI) / (Math.PI * 2), 0, 1) * NA, y = clamp((Y - Y0) / (TOP - Y0), 0, 1) * NY, i = Math.min(NA - 1, Math.floor(x)), j = Math.min(NY - 1, Math.floor(y)), u = x - i, v = y - j, k = (a: number, b: number): number => skull[b * (NA + 1) + a];
    return (k(i, j) * (1 - u) + k(i + 1, j) * u) * (1 - v) + (k(i, j + 1) * (1 - u) + k(i + 1, j + 1) * u) * v;
  };
  // ---- the mass
  const low = (th: number): number => C.low(Math.abs(th), th), hung = (th: number): number => bone(th, 0.062) + (C.hang ?? 0) + 0.006 * G(Math.abs(th) - 1.5, 0.35);
  /** round which way a place is combed: strands that lie side by side have numbers side by side */
  const across = (p: Vector3): number => {
    if (C.comb === 'part') return Math.sign(p.x - AT.x) * Math.atan2(Math.abs(p.x - AT.x) + 0.03, p.z - ZC);
    D.subVectors(AT, MID).normalize(); S.set(1, 0, 0); N.crossVectors(D, S); const v = P2.subVectors(p, MID); return Math.atan2(v.dot(S), v.dot(N));
  };
  const P2 = new Vector3(), Q = new Vector3();
  // Y follows a meridian over the skull. Release the pressure of a
  // headband a few millimetres above its upper hem.
  const freeAt = (Y: number) => o.openTop ? ss(.127, .175, Y) : 0;
  const off = (th: number, Y: number): number => {
    const a = Math.abs(th), lo = low(th), up = clamp((Y - 0.06) / 0.13, 0, 1), rise = C.hang && lo < 0.03 ? 1 : ss(-0.002, 0.034, Y - lo);
    let t = C.thick(a, up, th) * (0.22 + 0.78 * rise);
    // (a hat or a cap lies on it)
    if (o.under) {
      const compressed = Math.min(t, o.openTop ? .0024 : .0035);
      t = lerp(t, compressed, ss(.055, .085, Y) * (1 - freeAt(Y)));
    }
    return t;
  };
  /** a place on the mass: `lift` off it (m) */
  const on = (th: number, Y: number, lift: number, out: Vector3): Vector3 => {
    const over = Y > YC, e = over ? (Y - YC) / CAP : 0; let R = bone(th, Y) + off(th, Y);
    if (C.hang && !over) { const from = hung(th), k = clamp((YC - Y) / 0.14, 0, 1); R = Math.max(R, from) - 0.026 * ss(0.5, 1, k) ** 2 * ss(1.0, 1.4, Math.abs(th)); R = lerp(bone(th, YC) + off(th, YC), R, ss(YC, 0.045, Y)); }
    R += o.openTop && Y > .073 ? lift * freeAt(Y) : lift; return out.set(Math.sin(th) * Math.cos(e) * R, (over ? YC : Y) + Math.sin(e) * R, ZC + Math.cos(th) * Math.cos(e) * R);
  };
  const turns = Math.round((Math.PI * 2) / C.strand), furrow = (u: number, Y: number): number => Math.sin(u * turns + 4 * fbm(2 * Math.cos(u), 2 * Math.sin(u) + Y * 9, 5, 2, 23) + 1.3);
  const curl = (th: number, Y: number): number => Math.sin(th * 11 + 2.1 * Math.sin(Y * 60)) * Math.sin(Y * 105 + 1.7 * Math.sin(th * 7));
  /** a strand's own shade; on dark hair a soft gleam lies round the head where it turns up to the sky */
  const tone = (u: number, th: number, Y: number): number => {
    const f = C.curls ? curl(th, Y) : furrow(u, Y), gleam = G(Y - 0.158 + 0.006 * f, 0.02) * (0.55 + 0.45 * Math.sin(u * 23 + f));
    return (0.8 + 0.24 * f * C.rough + 0.55 * Math.max(0, gleam) * (1 - o.grey)) * (0.62 + 0.38 * ss(-0.004, 0.03, Y - low(th)));
  };
  /** grey comes strand by strand, first at the temples */
  const dye = (u: number, th: number, k: number): [number, number, number] => {
    const w = clamp(o.grey * 1.5 - 0.5 + 0.75 * (C.curls ? 0.5 + 0.2 * Math.sin(u * 9) : 0.5 + 0.5 * Math.sin(u * 37 + 3 * Math.sin(u * 11))) * Math.min(1, o.grey * 3) + 0.4 * o.grey * G(Math.abs(th) - 1.15, 0.4), 0, 1);
    return o.grey ? [lerp(BLACK[0], WHITE[0], w) * k, lerp(BLACK[1], WHITE[1], w) * k, lerp(BLACK[2], WHITE[2], w) * k] : [col[0] * k, col[1] * k, col[2] * k];
  };
  const place = (p: Vector3): Vector3 => p.multiplyScalar(hk).add(origin);
  {
    const scalp = C.hang ? undefined : o.skin;
    const m = g.mark(), nu = n_(C.curls ? 40 : 34, 22), nv = n_(C.hang ? 13 : 11, 8);
    // (closer together where the edge drops from the temple)
    const at: number[] = []; { const w = (th: number): number => 1 + 1.6 * G(Math.abs(th) - 1.04, 0.2) + (Math.abs(th) > 2.2 ? -0.3 : 0), n = 240, sum = [0]; for (let i = 0; i < n; i++) sum.push(sum[i] + w(-Math.PI + ((i + 0.5) / n) * Math.PI * 2)); for (let i = 0, k = 0; i <= nu; i++) { const want = (i / nu) * sum[n]; while (k < n && sum[k + 1] < want) k++; at.push(-Math.PI + (Math.min(n, k + (want - sum[k]) / ((sum[k + 1] ?? sum[k] + 1) - sum[k])) / n) * Math.PI * 2); } at[nu] = Math.PI; }
    sk.one(o.head);
    g.grid(nu, nv, (i, j) => {
      const th = at[j], s = i / nv, lo = low(th);
      const Y = lerp(lo, TOP, s ** (scalp ? 1.07 : .9));
      on(th, Y, 0, P);
      const u = across(P), f = C.curls ? curl(th, Y) : furrow(u, Y), deep = (C.curls ? 0.005 : 0.0026 * C.rough) * (o.under && Y > 0.07 ? 0.2 : 1) * ss(0, 0.2, s) * (i === nv ? 0 : 1);
      on(th, Y, deep * f, P);
      // (hair lies over to either side of its parting)
      if (C.comb === 'part' && Y > YC) P.y -= 0.0045 * G(P.x - AT.x, 0.007) * ss(0.02, 0.05, Y - lo);
      const k = tone(u, th, Y), c = dye(u, th, k);
      let depth = C.hang && lo < .03 ? .004 + (Y - lo) * .7 : Y - lo;
      if (scalp && depth < .02) {
        // The gaps between the first fibres show the skin beneath.
        // Broader and less regular on the temples than over the brow.
        const side = G(Math.abs(th) - 1.16, .34);
        const part = .5 + .5 * Math.sin(19 * th + o.seed * .068 + Math.cos(7 * th));
        const pale = ss(.011 + .006 * side, 0, depth) * (.16 + .04 * side + .10 * part);
        for (let channel = 0; channel < 3; channel++) c[channel] = lerp(c[channel], scalp[channel] * .79, pale);
        depth *= 1 - .21 * ss(.02, 0, depth) * (.51 + part);
      }
      return g.vert(place(P), sk, u * .085 * hk, Y * hk, MAT.hair, [...c, .92], -1, depth);
    }, false);
    g.smooth(m);
    // (the two ends of every row are one place)
    for (let i = 0; i <= nv; i++) { const a = m.v + i * (nu + 1), b = a + nu; N.set(g.nrm[a * 3] + g.nrm[b * 3], g.nrm[a * 3 + 1] + g.nrm[b * 3 + 1], g.nrm[a * 3 + 2] + g.nrm[b * 3 + 2]).normalize(); g.setNormal(a, N); g.setNormal(b, N); }
  }
  // ---- locks: strips that follow the combing over the mass
  const way = (p: Vector3, out: Vector3, t: number): void => {
    const hi = ss(0.1, 0.17, p.y);
    if (C.comb === 'part') { const s = p.x > AT.x ? 1 : -1; out.set(s * (0.25 + hi), -1 + 0.75 * hi, C.hang ? -0.1 * hi : (0.25 - 1.1 * t) * hi - 0.35 * (1 - hi)); /* (it goes round the forehead, not over the eyes) */ const a = Math.atan2(p.x, p.z - ZC), f = C.hang ? ss(1.15, 0.95, Math.abs(a)) * ss(0.03, 0.012, p.y - low(a)) : 0; if (f > 0) { const e = p.x > 0 ? 1 : -1; out.lerp(Q.set(e, 0.1, -0.3), f); } }
    else if (C.comb === 'back') { /* (from the brow up and over, not through the head) */ const f = ss(-0.03, 0.05, p.z); out.subVectors(AT, p).normalize().multiplyScalar(1 - f); out.x -= p.x * 3 * f; out.y += 0.9 * f; out.z -= 0.8 * f; }
    else { out.subVectors(p, AT); out.y -= 0.05; if (!C.hang) out.z += 0.03 * hi; }
  };
  const angle = (p: Vector3): number => Math.atan2(p.x, p.z - ZC), height = (p: Vector3): number => (p.y > YC ? YC + CAP * Math.atan2(p.y - YC, Math.hypot(p.x, p.z - ZC)) : p.y);
  interface Lock { long: number; wide: number; n: number; rise: number; lift: number; k: number; body: number; go?: (p: Vector3, d: Vector3, t: number) => void; /** 0 lies on the mass, 1 falls by itself */ free?: number; bend?: number }
  const lock = (th: number, Y: number, l: Lock): void => {
    const pts: Vector3[] = [], nrm: Vector3[] = [], p = on(th, Y, C.curls && l.lift > 0 && l.free === undefined ? -0.004 : l.rise, new Vector3()), go = l.go ?? way, bend = l.bend ?? 0;
    for (let i = 0; i <= l.n; i++) {
      const a = angle(p), h = height(p), e = h > YC ? (h - YC) / CAP : 0; N.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); pts.push(p.clone()); nrm.push(N.clone()); if (i === l.n) break;
      const t = (i + 1) / l.n; go(p, D, t); D.addScaledVector(N, -D.dot(N)).normalize(); if (bend) { S.crossVectors(N, D); D.addScaledVector(S, bend * Math.sin(t * 5 + th * 9)).normalize(); }
      p.addScaledVector(D, l.long / l.n); const free = (l.free ?? 0) * ss(0.35, 1, t), ta = angle(p), tY = Math.max(height(p), Y0); /* (a curl arches and goes back in: an end that stands off shows its dark underside against the sky) */ on(ta, tY, C.curls && l.lift > 0 && l.free === undefined ? (t === 1 ? -0.005 : 0.005 * curl(ta, tY) + 0.0012 + 0.0015 * (l.lift / C.lift)) : l.rise + l.lift * t * t, Q); p.lerp(Q, 1 - free);
    }
    const one = card++, b = g.verts, u0 = across(pts[1]);
    for (let i = 0; i <= l.n; i++) {
      const t = i / l.n; D.subVectors(pts[Math.min(l.n, i + 1)], pts[Math.max(0, i - 1)]).normalize(); S.crossVectors(D, nrm[i]).normalize();
      const h = height(pts[i]), c = dye(u0, th, l.k * tone(u0, th, h) * lerp(0.62, 1.12, ss(0, 0.5, t)));
      // A short lock crossing onto bare skin ends in a much finer fringe
      // than the same lock halfway up the crown.
      const depth = o.street && !C.hang ? ss(-.004, .018, h - low(angle(pts[i]))) : 1;
      const w = l.wide * (o.street ? streetLock(t) * (.14 + .86 * depth) : (0.55 + 0.45 * ss(0, 0.3, t)) * (1 - 0.72 * ss(0.5, 1, t)));
      const full = l.body * (o.street ? ss(0, .47, t) * (.36 + .64 * depth) : 1);
      for (const x of [-0.5, 0.5]) { P.copy(pts[i]).addScaledVector(S, x * w); Q.copy(nrm[i]).addScaledVector(S, x * 0.9).normalize(); const v = g.vert(place(P), sk, one * 0.37 + x * w, t * l.long, MAT.hair, [...c, full], one + 0.03 + 0.94 * (x + 0.5), t); g.setNormal(v, Q); }
    }
    for (let i = 0; i < l.n; i++) { const v = b + i * 2; g.quad(v, v + 1, v + 3, v + 2); }
  };
  sk.one(o.head);
  const flat = o.openTop ? .69 : o.under ? .25 : 1;
  const over = (Y: number): boolean => o.under && Y > .075 && freeAt(Y) < .22;
  for (let i = 0, n = n_(C.locks); i < n; i++) {
    const k = (i + 0.5) / n, wide = C.wide * (0.75 + 0.5 * r()), k1 = 0.86 + 0.32 * r(), l: Lock = { long: C.long * (0.8 + 0.35 * r()), wide, n: C.long > 0.07 ? 5 : 3, rise: 0.0012, lift: C.lift * (0.5 + r()) * flat, k: C.curls ? 0.95 + 0.12 * r() : k1, body: 0.97 };
    if (C.comb === 'part') { // from the parting to either side; the last third from halfway down, past the hem
      const s = i % 2 ? 1 : -1, late = i % 3 === 2, z = lerp(0.085, -0.075, (Math.floor(i / 2) + r()) / (n / 2)), y = Math.sqrt(Math.max(0.0004, 0.0095 - z * z * 0.85)), th = Math.atan2(AT.x + s * 0.007, z), Y = YC + CAP * Math.atan2(y, Math.hypot(AT.x, z));
      if (late) { const a = s * lerp(1.15, 2.95, r()), h = lerp(low(a), 0.1, 0.35 + 0.4 * r()); if (!over(h)) lock(a, h, { ...l, long: h - low(a) + (C.hang ? 0.008 + 0.016 * r() : 0.004) }); } else if (!over(Y)) lock(th, Math.max(Y, low(th) + 0.004), l);
    } else if (C.comb === 'back') { const th = -2.5 + 5 * ((k * 1.618 * 7) % 1), Y = lerp(low(th) + 0.003, 0.2, (k + 0.15 * r()) ** 1.3 * 0.75); if (!over(Y)) lock(th, Y, l); }
    else { const th = -Math.PI + Math.PI * 2 * ((i * 0.618) % 1), Y = lerp(low(th) + 0.01, TOP - 0.02, C.hang ? 0.35 + 0.5 * k : 0.04 + 0.92 * k); if (over(Y)) continue; if (C.hang) l.long = Math.min(l.long, (Y - low(th)) * 1.02 + 0.006); lock(th, Y, { ...l, ...(C.curls && { bend: 1.5 * (i % 2 ? 1 : -1), go: (p, d) => { d.set(Math.sin(i * 2.4), Math.cos(i * 1.7) - 0.4, Math.cos(i * 2.4)); } }) }); }
  }
  // ---- its edge: fine locks that leave the mass over the skin before it, or on swept hair rise from the skin into it, so that nowhere it begins like a cap
  for (let i = 0, n = n_(C.edge); i < n; i++) {
    const s = i % 2 ? 1 : -1, a = C.hang ? 0.03 + 0.82 * ((i + r()) / n) : 0.02 + 1.2 * ((i + r()) / n), th = s * a, swept = C.comb === 'back';
    const Y = low(th) + (swept ? (o.street ? -.001 : -.005) + .004 * r() : .012 + .006 * r()); if (over(Y)) continue;
    lock(th, Y, swept ? { long: 0.03 + 0.014 * r(), wide: 0.006 + 0.005 * r(), n: 3, rise: -0.0012, lift: 0.0045, k: 0.9 + 0.2 * r(), body: 0.8 }
      : { long: 0.02 + (C.hang ? 0.006 : 0.013) * r(), wide: 0.007 + 0.006 * r(), n: 3, rise: 0.0006, lift: -0.001, k: 0.95 + 0.2 * r(), body: 0.85, go: (p, d) => { if (C.comb === 'part' && !C.hang) d.set((p.x > AT.x ? 1 : -1) * 0.9, -0.75, 0.2); else d.set(s * 0.1 + 0.5 * (r() - 0.5) * (C.hang ? 0.4 : 1.6), -1, 0.25); } });
  }
  for (let i = 0, n = n_(C.loose); i < n; i++) {
    const s = i % 2 ? 1 : -1, nape = i % 5 > 1, th = s * (nape ? lerp(2.1, 3.05, r()) : lerp(1.0, 1.2, r())), Y = low(th) + 0.006 * r();
    lock(th, Y, { long: (nape ? 0.017 : 0.032) * (0.6 + 0.7 * r()), wide: 0.0022 + 0.0016 * r(), n: 3, rise: 0.001, lift: 0.005, k: 1.1, body: 0.6, free: 0.8, go: (_p, d) => { d.set(0.12 * s, -1, nape ? -0.12 : 0.14); } });
  }
  // ---- a line of scalp where it is parted
  if (C.comb === 'part' && !o.under) {
    const m = g.mark(), n = 7; g.grid(1, n, (i, j) => { const z = lerp(0.082, -0.03, i / n), y = Math.sqrt(Math.max(0.0004, 0.0102 - z * z * 0.9)), x = AT.x + (j - 0.5) * 0.0042 * (i === n ? 0.2 : 1), th = Math.atan2(x, z), Y = YC + CAP * Math.atan2(y, Math.hypot(x, z)); on(th, Y, 0.0004, P); P.x = x; P.y -= 0.003; const c = dye(0, 0, 1); return g.vert(place(P), sk, j, z, MAT.skin, [0.16 + c[0] * 0.2, 0.09 + c[1] * 0.2, 0.065 + c[2] * 0.2, 0.7]); }, true); g.smooth(m);
  }
  if (C.tied) tied(C.tied);

  /** what it is gathered in: a knot low on the head, a tail, or a plait down to the collar */
  function tied(what: 'knot' | 'tail' | 'plait'): void {
    const at = angle(AT), h = height(AT); on(at, h, 0, Q); const root = Q.clone(), m = g.mark();
    if (what === 'knot') {
      const nu = n_(12, 8), nv = n_(7, 5);
      g.grid(nu, nv, (i, j) => { const a = (j / nu) * Math.PI * 2, b = -Math.PI / 2 + (i / nv) * Math.PI, turn = Math.sin(3 * a + 5 * b), R = 1 + 0.07 * turn; P.set(Math.cos(b) * Math.sin(a) * 0.033 * R, Math.cos(b) * Math.cos(a) * 0.029 * R, -Math.sin(b) * 0.019 * R).add(root); P.z -= 0.009; const c = dye(a * 2 + b, 3, (0.72 + 0.3 * turn) * (0.8 + 0.3 * Math.cos(a))); sk.one(o.head); return g.vert(place(P), sk, (a + b) * 0.03, b * 0.03, MAT.hair, [...c, 0.9], -1, 0.03); }); g.smooth(m);
      return;
    }
    const plait = what === 'plait', long = plait ? 0.2 : 0.15, n = n_(plait ? 13 : 9, 6), rings: Ring[] = [], hangs = (t: number, out: Vector3): Vector3 => out.set(root.x + (plait ? 0.004 * Math.sin(t * 9) : 0.006 * t), root.y + (plait ? 0 : 0.012 * Math.sin(Math.min(1, t * 5) * Math.PI)) - long * Math.max(0, t - (plait ? 0 : 0.08)), root.z - (plait ? -0.004 + 0.014 * Math.sin(t * 2.4) : -0.006 + 0.03 * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5) - 0.012 * t));
    for (let i = 0; i <= n; i++) { const t = i / n, beat = plait ? 0.82 + 0.26 * Math.abs(Math.sin(t * n * 0.5 * Math.PI)) : 1, w = (plait ? 0.0145 * (1 - 0.35 * t) : 0.0125 + 0.009 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62)) * beat * (i === n ? 0.45 : 1); hangs(t, P); rings.push({ c: P.clone().multiplyScalar(hk).add(origin), q: new Quaternion(), rx: w * hk * 1.1, rz: w * hk * 0.8, v: t * long, s: t }); }
    const bones = (t: number, out: Skin): void => { out.clear().add(o.head, 1 - 0.7 * ss(0.1, 0.9, t)); out.add(o.neck, 0.7 * ss(0.1, 0.9, t)); };
    g.tube(rings.reverse(), n_(8, 6), { mat: MAT.hair, cap0: true, skin: (r_, _i, _a, _p, out) => bones(r_.s!, out), uv1: (_p, out) => { out[0] = -1; out[1] = 0.03; }, col: (r_, _i, a, out) => { const band = r_.s! > 0.9 && plait, c = dye(a, 3, (0.62 + 0.34 * Math.sin(a * 3 + (plait ? r_.s! * n * Math.PI : 0))) * (0.75 + 0.25 * Math.cos(a))); out[0] = band ? 0.2 : c[0]; out[1] = band ? 0.02 : c[1]; out[2] = band ? 0.02 : c[2]; out[3] = 0.9; } });
    g.smooth(m);
    if (!plait) for (let i = 0; i < n_(7); i++) { // (its end opens)
      const x = (r() - 0.5) * 0.022, pts = [0.5, 0.75, 1, 1.18 + 0.12 * r()], one = card++, b = g.verts, c = dye(i, 3, 0.8 + 0.4 * r());
      for (const [k, t] of pts.entries()) { hangs(t, P); P.x += x * (0.6 + 0.6 * t); P.z -= 0.012 * (1 - 0.4 * t) * (i % 2 ? 1 : -0.6); for (const e of [-0.5, 0.5]) { Q.copy(P); Q.x += e * 0.013; bones(Math.min(1, t), sk); const v = g.vert(place(Q), sk, one + e * 0.01, t * long, MAT.hair, [...c, 0.95], one + 0.03 + 0.94 * (e + 0.5), k / 3); g.setNormal(v, N.set(e * 0.8, 0.1, i % 2 ? -1 : 1).normalize()); } }
      for (let k = 0; k < 3; k++) { const v = b + k * 2; g.quad(v, v + 1, v + 3, v + 2); }
    }
    sk.one(o.head);
  }
}
