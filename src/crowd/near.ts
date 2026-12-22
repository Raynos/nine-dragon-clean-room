// What people wear up in the sun, as docs/look/noon/c-from-the-roof-walk.jpg paints them: shirts that fall straight from the shoulder over the hip, with short
// wide sleeves; blouses with a print; singlets; wide trousers with pleats. The old man's shirt hangs open over a white vest and a dark belt, and
// the cook has an apron tied behind and her sleeves rolled up. (The hero kit's coat is nipped at the waist: a street full of them looks like dolls.) Cut once, in the worker (cut.ts), on the hero kit's own body; everything rides on the bones.
import { Quaternion, Vector3 } from 'three';
import { BODY_TINT, buildLimb, buildTorso } from '../hero/body';
import { MAT, Skin, type Ring } from '../hero/geo';
import { beltY, dressRing, neckLine, type Wardrobe } from '../hero/garments';
import { strip } from './her';

type RGB = readonly [number, number, number];
const ss = (a: number, b: number, v: number): number => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const ID = new Quaternion(), UP = new Vector3(0, 1, 0), VEST: RGB = [0.62, 0.6, 0.56], BELT: RGB = [0.045, 0.024, 0.014], BRASS: RGB = [0.42, 0.27, 0.09], APRON: RGB = [0.6, 0.57, 0.5];

export interface Plain { cut: 'open' | 'shirt' | 'blouse' | 'singlet'; /** how far down the arm, 1 the elbow, 2 the wrist */ sleeve?: number; /** what is printed on it: small flowers, or a check */ print?: 'flowers' | 'check' | 'stripes'; /** how far under the belt it ends, of 1.7 m */ hem?: number; /** where the trousers end, 1 at the knee: shorts; 0.3 and a long hem: a dress over bare legs */ legs?: number }
const PRINT = { flowers: 1, check: 2, stripes: 3 } as const;
/** in the spare uv of every sheet's inner side: whoever is past ten metres does without it (thinned out it comes through the cloth in dark specks) */
export const INNER = -9;

/** a sheet with two sides (`within`: how much of its inside anybody sees), from ring to ring upwards: `at` gives the place, so far off its cut; the inside is dark, and its edges are closed */
function sheet(W: Wardrobe, cols: number, rows: number, at: (u: number, v: number, out: number, p: Vector3) => void, col: (u: number, v: number) => RGB, thick = 0.004, print = 0, within: 'all' | 'hem' | 'none' = 'all'): void {
  const { B, gear: g } = W, p = new Vector3(), sk = new Skin();
  for (const inside of within === 'none' ? [false] : [false, true]) {
    const m = g.mark(), high = inside && within === 'hem' ? Math.ceil(rows * 0.11) : rows;
    g.grid(cols, high, (i, j) => {
      const u = j / cols, v = i / rows, edge = i === 0 || i === rows || (within === 'all' && (j === 0 || j === cols)), k = inside ? 0.42 : 1, c = col(u, v);
      at(u, v, inside && !edge ? -thick * B.s : 0, p); sk.clear(); B.torsoSkin(p, sk);
      return g.vert(p, sk, u * 0.96 * B.s, v * 0.66 * B.s, MAT.cloth, [c[0] * k, c[1] * k, c[2] * k, 1], inside ? INNER : 0, inside ? 0 : print);
    }, inside);
    g.smooth(m);
  }
}

/** all that somebody wears but their shoes */
export function plainClothes(W: Wardrobe, seed: number, o: Plain): void {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, yb = beltY(B), shirt = W.out.coat.col, legs = (o.legs ?? 2) < 0.6 ? shirt : W.out.trousers, top = neckLine(W), sh = M.shY + 0.03 * s, hem = yb - (o.hem ?? 0.2) * s, print = o.print ? PRINT[o.print] : 0, bare = o.cut === 'singlet', opened = o.cut === 'open', own = seed * 0.7;
  const skin: RGB = [B.skinTone[0] * BODY_TINT, B.skinTone[1] * BODY_TINT, B.skinTone[2] * BODY_TINT];
  if (opened || bare) buildTorso(g, B, MAT.skin, [...skin]);
  else {
    // (of a closed shirt, only what the collar shows)
    const m = g.mark(), rows = [0, 1, 2, 3, 4, 5].map((i): Ring => { const y = mix(M.shY - 0.07 * s, M.neckY + 0.01 * s, i / 5), t = B.torso(y); return { c: new Vector3(0, y, t.cz), q: ID, rx: t.w, rz: t.f, rzb: t.b, n: t.n, v: y }; });
    g.tube(rows, 18, { mat: MAT.skin, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: (_r, _i, _a, o) => { o[0] = skin[0]; o[1] = skin[1]; o[2] = skin[2]; } }); g.smooth(m);
  }

  // trousers: wide from the hip, two pleats on either side in front, gathered under the belt
  // (some women's end above the ankle)
  const end = o.legs ?? (o.cut === 'blouse' ? 1.74 : 1.92);
  straightLegs(W, own, end, legs); if (end < 1.8) for (const side of ['L', 'R'] as const) buildLimb(g, B, 'leg', side, end - 0.12, 1.96);
  // (under a dress all of it has the dress's colour: nothing dark comes through)
  const seat: Ring[] = [];
  for (let i = 0; i <= 8; i++) { const y = mix(B.crotchY - 0.02 * s, yb + 0.012 * s, i / 8), t = B.torso(Math.max(y, B.crotchY)), off = mix(0.018, 0.013, i / 8) * s; seat.push({ c: new Vector3(0, y, t.cz), q: ID, rx: t.w + off, rz: t.f + off, rzb: t.b + off, n: t.n, v: y, s: i / 8 }); }
  let m = g.mark();
  g.tube(seat, 32, {
    mat: MAT.cloth, cap0: true, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: (_r, _i, _a, o) => { o[0] = legs[0]; o[1] = legs[1]; o[2] = legs[2]; },
    disp: (r, _i, a) => s * (0.007 * Math.max(0, Math.cos(a)) * Math.sin(Math.abs(Math.sin(a)) * 15) * (1 - r.s! * 0.5) + 0.003 * Math.sin(a * 9 + 1) * r.s!),
  });
  g.smooth(m);

  const round = (y: number, off: number): Ring => { const t = B.torso(y); return { c: new Vector3(0, y, t.cz), q: ID, rx: t.w + off * s, rz: t.f + off * s, rzb: t.b + off * s, n: t.n, v: y }; };
  const X = new Vector3(1, 0, 0), bones = (p: Vector3, _t: number, o: Skin): void => B.torsoSkin(p, o);
  // the belt, and its buckle
  if (opened) {
  m = g.mark();
  g.tube([[-0.02, 0.012], [-0.018, 0.02], [0, 0.0215], [0.018, 0.02], [0.02, 0.012]].map(([y, off]) => round(yb + y * s, off)), 30, { mat: MAT.leather, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: (_r, _i, _a, o) => { o[0] = BELT[0]; o[1] = BELT[1]; o[2] = BELT[2]; } });
  g.smooth(m);
  const at = g.ringPoint(round(yb, 0.026), 0.04, 0, new Vector3());
  for (const y of [-0.019, 0.019]) strip(W, [at.clone().add(new Vector3(-0.025 * s, y * s, 0)), at.clone().add(new Vector3(0.025 * s, y * s, 0))], UP, () => 0.005 * s, 0.004 * s, MAT.metal, [...BRASS], bones);
  for (const x of [-0.023, 0.023]) strip(W, [at.clone().add(new Vector3(x * s, -0.022 * s, 0)), at.clone().add(new Vector3(x * s, 0.022 * s, 0))], X, () => 0.005 * s, 0.004 * s, MAT.metal, [...BRASS], bones);

  // the vest under it: cut low in front; it blouses a little over the belt
  const wide = 1.15, vestTop = (a: number): number => mix(M.shY - 0.085 * s, M.shY + 0.012 * s, ss(0.3, 0.95, Math.abs(a)));
  sheet(W, 16, 14, (u, v, out, p) => {
    const a = (u * 2 - 1) * wide, y = mix(yb + 0.004 * s, vestTop(a), v), low = Math.exp(-(((y - yb - 0.05 * s) / (0.05 * s)) ** 2));
    g.ringPoint(round(y, 0.009), a, out + s * (0.013 * low + 0.004 * low * Math.sin(a * 11) + 0.0025 * Math.sin(a * 5 + y * 30)), p);
  }, () => VEST, 0.003, 0, 'none');
  }
  if (bare) return singlet(W, round, hem, seed);

  // The shirt. Down to the chest it lies on him; from there it falls straight, and stands off his waist. It is open by a hand's width, and wider at the collar.
  const cut = (y: number): Ring => shirtRing(W, hem, y);

  const open = (y: number, side: number): number => !opened ? mix(-0.07, 0.42, ss(M.shY + 0.012 * s, top, y)) : mix(mix(0.46, 0.4 + 0.05 * side, ss(yb, B.chestY, y)) + 0.08 * ss(yb, hem, y), 1.0, ss(M.shY - 0.03 * s, top, y));
  // (folds: long ones that hang from chest and shoulder blades and open towards the hem, a pull from each shoulder to the arm's pit, and a slack roll over the hip)
  const folds = (y: number, a: number): number => {
    const hang = ss(B.chestY + 0.05 * s, hem, y), pull = Math.exp(-(((y - M.shY + 0.09 * s) / (0.06 * s)) ** 2)), slack = Math.exp(-(((y - yb - 0.02 * s) / (0.06 * s)) ** 2)), side = Math.abs(Math.sin(a));
    return s * (hang * (0.0065 * Math.sin(a * 5 + own + 0.5 * Math.sin(y * 4 + own)) + 0.002 * Math.sin(a * 9 + 2 + own + y * 2)) + 0.004 * pull * Math.sin((y / s) * 62 + side * 5 + own) * side + 0.0025 * slack * (1 - ss(0.4, 0.5, (B.chestY - hem) / s)) * (0.35 + 0.65 * side) * Math.sin((y / s) * 48 + a * 2));
  };
  const on = (y: number, a: number, off: number, p: Vector3): Vector3 => g.ringPoint(cut(y), a, folds(y, a) * ss(top, top - 0.05 * s, y) + off, p);
  sheet(W, 48, 24, (u, v, out, p) => {
    const y = v < 0.72 ? mix(hem, sh, v / 0.72) : mix(sh, top, (v - 0.72) / 0.28), from = open(y, 1), to = Math.PI * 2 - open(y, -1), a = mix(from, to, u), edge = Math.exp(-((Math.min(u, 1 - u) / 0.035) ** 2));
    // (the two front edges swing out from the vest, one a little more; the hem is not quite level)
    on(y, a, out + s * edge * (opened ? 0.006 + (u < 0.5 ? 0.016 : 0.009) * ss(B.chestY, hem, y) : u < 0.5 ? 0.006 : -0.004), p); p.y += s * (0.008 * Math.sin(a + 0.6 + own) + 0.003 * Math.sin(a * 3 + own * 2)) * ss(yb, hem, y);
  }, (u, v) => { const seam = Math.min(u, 1 - u) < 0.03 || v < 0.05 ? 0.86 : 1; return [shirt[0] * seam, shirt[1] * seam, shirt[2] * seam]; }, 0.004, print, opened ? 'all' : 'hem');
  // buttons down the front of whatever is closed
  if (!opened) for (let i = 0; i < 6; i++) { const q = on(mix(hem + 0.05 * s, M.shY - 0.02 * s, i / 5), 0.0, 0.0125 * s, new Vector3()); strip(W, [q.clone().add(new Vector3(0, -0.0055 * s, 0)), q.clone().add(new Vector3(0, 0.0055 * s, 0))], X, () => 0.0055 * s, 0.002 * s, MAT.cloth, [0.3, 0.28, 0.25], bones); }

  // the collar lies open on it: up from the neck, over, and down to two points in front
  const fromA = open(top, 1) - 0.12, blouse = o.cut === 'blouse';
  sheet(W, 26, 5, (u, v, out, p) => {
    const a = mix(fromA, Math.PI * 2 - fromA, u), front = ss(0.2, 0.02, Math.min(u, 1 - u)), long = (blouse ? 0.026 + 0.01 * front : mix(0.03, 0.06, front)) * s;
    // (v 1 is at the neck, inside; 0 its outer edge)
    if (v > 0.7) { g.ringPoint(cut(top), a, out - 0.004 * s, p); p.y += mix(0.012, 0.022, (v - 0.7) / 0.3) * s * (1 - 0.6 * front); } else { const k = 1 - v / 0.7; on(top - long * k, a - Math.sign(0.5 - u) * front * 0.22 * k, (0.014 - 0.006 * k) * s, p); p.y += out + 0.014 * s * (1 - k) * (1 - 0.5 * front); }
  }, (_u, v) => { const k = v < 0.1 ? 0.88 : 1.03; return [shirt[0] * k, shirt[1] * k, shirt[2] * k]; }, 0.003, print, opened ? 'all' : 'none');
  // a pocket on his left
  if (!blouse) sheet(W, 5, 5, (u, v, out, p) => { on(mix(M.shY - 0.2 * s, M.shY - 0.095 * s, v), mix(0.62, 1.02, u), out + 0.006 * s, p); }, (u, v) => { const k = v > 0.78 || u < 0.15 || u > 0.85 || v < 0.15 ? 0.82 : 0.97; return [shirt[0] * k, shirt[1] * k, shirt[2] * k]; }, 0.002, print, 'none');
  sleeve(W, o.sleeve ?? 0.66, (o.sleeve ?? 0) > 1 ? 0.016 : 0.034, print, own);
}

/** a singlet, straight from the armpits to over the hip, low at neck and back, with a strap over either shoulder */
function singlet(W: Wardrobe, round: (y: number, off: number) => Ring, hem: number, own: number): void {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, yb = beltY(B), c = W.out.coat.col, chest = round(M.shY - 0.16 * s, 0.012);
  const top = (a: number): number => { const side = Math.abs(Math.sin(a)), front = Math.cos(a) > 0 ? 0.1 : 0.05; return M.shY + s * (side < 0.6 ? mix(-front, 0.012, ss(0.25, 0.55, side)) : mix(0.012, -0.115, ss(0.66, 0.92, side))); };
  const on = (y: number, a: number, out: number, p: Vector3): Vector3 => {
    const r = round(y, 0.012), k = ss(M.shY - 0.16 * s, hem, y), t = B.torso(Math.max(y, B.crotchY)), seat = 0.031 * s * ss(yb + 0.06 * s, yb - 0.04 * s, y), low = Math.exp(-(((y - yb - 0.02 * s) / (0.06 * s)) ** 2));
    return g.ringPoint({ ...r, rx: Math.max(r.rx, chest.rx * (1 - 0.08 * Math.sin(Math.PI * Math.min(1, k * 1.1)) - 0.04 * k), t.w + seat), rz: Math.max(r.rz, chest.rz * (1 - 0.05 * k), t.f + seat), rzb: Math.max(r.rzb!, chest.rzb! * (1 - 0.08 * k), t.b + seat) }, a, out + s * (k * (0.006 * Math.sin(a * 5 + own + 0.5 * Math.sin(y * 4)) + 0.002 * Math.sin(a * 9 + own)) + low * (0.007 + 0.002 * Math.sin((y / s) * 50 + a * 3))), p);
  };
  const skin: RGB = [B.skinTone[0] * BODY_TINT, B.skinTone[1] * BODY_TINT, B.skinTone[2] * BODY_TINT];
  for (const side of ['L', 'R'] as const) {
    const m = g.mark();
    g.tube([[-0.32, -0.03], [-0.24, -0.012], [-0.12, -0.002], [0, 0.003], [0.1, 0.006], [0.25, 0.004], [0.4, 0.0005]].map(([t, grow]) => ({ ...B.limbRing('arm', side, t, grow * s), s: t })), 16, { mat: MAT.skin, cap0: true, skin: (r, _i, _a, _p, o) => B.limbSkin('arm', side, Math.max(0, r.s!), o), col: (_r, _i, _a, o) => { o[0] = skin[0]; o[1] = skin[1]; o[2] = skin[2]; } });
    g.smooth(m);
  }
  sheet(W, 48, 18, (u, v, out, p) => { const a = u * Math.PI * 2; on(mix(hem, top(a), v), a, out, p); p.y += s * (0.008 * Math.sin(a + own) + 0.003 * Math.sin(a * 3 + own)) * (1 - v) ** 3; }, (_u, v) => { const k = v < 0.04 || v > 0.96 ? 0.85 : 1; return [c[0] * k, c[1] * k, c[2] * k]; }, 0.007, 0, 'hem');
  for (const side of [-1, 1]) {
    const f = on(M.shY + 0.004 * s, side * 0.6, 0.002 * s, new Vector3()), b = on(M.shY + 0.004 * s, Math.PI - side * 0.6, 0.002 * s, new Vector3()), path = [0, 1, 2, 3, 4, 5, 6].map((i) => { const t = i / 6; return f.clone().lerp(b, t).add(new Vector3(0, Math.sin(t * Math.PI) * 0.055 * s, 0)); });
    strip(W, path, new Vector3(1, 0, 0), () => 0.02 * s, 0.003 * s, MAT.cloth, [c[0], c[1], c[2]], (p, _t, o) => B.torsoSkin(p, o));
  }
}

/** the shirt's cut at height y, which ends at `hem`: on him down to the chest, then in a little at the waist and down (a dress, which is longer, opens towards its hem), and always a finger outside the trousers' seat */
export function shirtRing(W: Wardrobe, hem: number, y: number): Ring {
  const { B } = W, s = B.s, chest = dressRing(W, B.chestY, 0.008 * s);
  if (y >= B.chestY) return dressRing(W, y, 0.008 * s);
  const r = dressRing(W, y, 0.012 * s), k = Math.min(1, (B.chestY - y) / (B.chestY - hem)), long = ss(0.4, 0.5, (B.chestY - hem) / s), less = 1 + 0.16 * long * k - mix(0.07, 0.05, long) * Math.sin(Math.PI * Math.min(1, k * 1.15)), t = B.torso(Math.max(y, B.crotchY)), seat = 0.042 * s * ss(0.15, 0.75, k), z = mix(r.c.z, chest.c.z, 0.6);
  return { ...r, rx: Math.max(r.rx, chest.rx * less + 0.012 * s * k, t.w + seat), rz: Math.max(r.rz, chest.rz * (less - 0.03) + 0.01 * s * k, t.f + seat + t.cz - z), rzb: Math.max(r.rzb!, chest.rzb! * less + 0.004 * s * k, t.b + seat - t.cz + z), n: mix(r.n ?? 2, 2.2, k), c: new Vector3(0, y, z) };
}

/** a straight leg with a crease ironed in, creased at the crotch and behind the knee, that breaks once over the shoe; `end`: 2 is the ankle */
function straightLegs(W: Wardrobe, own: number, end: number, cloth: RGB): void {
  const { B, gear: g } = W, s = B.s, c = cloth;
  for (const side of ['L', 'R'] as const) {
    const m = g.mark(), rings: Ring[] = [], n = 20, odd = own + (side === 'L' ? 0 : 2.4);
    for (let i = 0; i <= n; i++) { const t = mix(0.06, end, i / n), limb = B.limbRing('leg', side, t, 0.014 * s), wide = mix(0.082, 0.076, ss(0.9, 1.9, t)) * (end < 1.2 ? 1.06 : 1) * s; rings.push({ ...limb, rx: Math.max(limb.rx, wide), rz: Math.max(limb.rz, wide * 1.06), s: t }); }
    rings.push({ ...rings[n], rx: rings[n].rx * 0.9, rz: rings[n].rz * 0.9, s: end });
    g.tube(rings, 18, {
      mat: MAT.cloth, skin: (r, _i, _a, _p, o) => B.limbSkin('leg', side, r.s!, o),
      col: (_r, i, _a, o) => { const k = i > n ? 0.3 : 1; o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; },
      disp: (r, i, a) => {
        if (i > n) return 0;
        const t = r.s!, iron = Math.cos(a) ** 8 * ss(0.2, 0.6, t), near = (at: number, wide: number): number => Math.exp(-(((t - at) / wide) ** 2));
        return s * (0.006 * iron + 0.004 * Math.sin(a * 3 + odd + t * 2) * ss(0.1, 0.5, t) + near(1.04, 0.14) * 0.007 * (0.4 + 0.6 * Math.max(0, -Math.cos(a))) * Math.sin(t * 36 + Math.sin(a + odd)) + near(0.16, 0.14) * 0.006 * Math.max(0, Math.cos(a)) * Math.sin(t * 34 - Math.abs(a) * 2) + near(end - 0.12, 0.08) * 0.007 * Math.max(0, Math.cos(a)) * Math.sin(t * 40 + odd));
      },
    });
    g.smooth(m);
  }
}

/** a short, wide sleeve down to `end` (1 is the elbow), creased where the arm bends away from the side; its mouth is dark */
function sleeve(W: Wardrobe, end: number, wide: number, print: number, own: number): void {
  const { B, gear: g } = W, s = B.s, c = W.out.coat.col;
  for (const side of ['L', 'R'] as const) {
    const m = g.mark(), rings: Ring[] = [[-0.1, -0.036], [-0.07, -0.014], [-0.03, 0.003]].map(([t, grow]) => ({ ...B.limbRing('arm', side, t, grow * s), s: t }));
    const rows = end > 1 ? 20 : 12;
    for (let i = 1; i <= rows; i++) { const t = mix(-0.03, end, i / rows); rings.push({ ...B.limbRing('arm', side, t, mix(0.005, wide, ss(-0.05, Math.min(end, 0.8), t)) * s), s: t }); }
    rings.push({ ...B.limbRing('arm', side, end - 0.004, (wide - 0.006) * s), s: end }, { ...B.limbRing('arm', side, end - 0.12, (wide - 0.014) * s), s: end - 0.12 });
    const last = rings.length - 1;
    g.tube(rings, 22, {
      mat: MAT.cloth, cap0: true, skin: (r, _i, _a, _p, o) => B.limbSkin('arm', side, Math.max(0, r.s!), o),
      uv1: (_p, out, r) => { out[0] = 0; out[1] = r.s! < end - 0.001 ? print : 0; },
      col: (r, i, _a, o) => { const k = i === last ? 0.25 : i === last - 1 ? 0.5 : Math.abs(r.s! - end + 0.07) < 0.02 ? 0.84 : 1;  o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; },
      disp: (r, i, a) => i >= last - 1 || r.s! < 0 ? 0 : s * ss(0, 0.2, r.s!) * (0.004 * Math.sin(a * 4 + own + r.s! * 6 + (side === 'L' ? 0 : 2)) + 0.003 * Math.sin(r.s! * 34 + 2 * Math.sin(a)) * (0.5 + 0.5 * Math.cos(a - 1))),
    });
    g.smooth(m);
  }
}

/** the cook's apron: a bib and a skirt that reaches round to her sides, a string round the waist and its bow behind; and three turns of sleeve above the elbow */
export function tiedApron(W: Wardrobe, hem = 0.2): void {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, yb = beltY(B) + 0.015 * s, low = yb - 0.52 * s, own = W.out.coat.col, end = W.out.coat.sleeve, hip = M.hipY, under = beltY(B) - hem * s;
  const ring = (y: number, off: number): Ring => { const r = shirtRing(W, under, Math.max(y, under, hip - 0.2 * s)); r.c.y = y; r.rx += off * s; r.rz += off * s; r.rzb! += off * s; return r; };
  sheet(W, 22, 12, (u, v, out, p) => {
    const a = (u * 2 - 1) * 1.75, y = mix(low, yb, v), k = 1 - v;
    g.ringPoint(ring(y, 0.022 + 0.004 * k), a, out + s * (0.003 + 0.01 * k * k) * Math.sin(a * 6 + 0.8 * Math.sin(k * 4)), p);
  }, (_u, v) => (v < 0.05 ? [APRON[0] * 0.8, APRON[1] * 0.8, APRON[2] * 0.8] : APRON));
  sheet(W, 10, 9, (u, v, out, p) => { const a = (u * 2 - 1) * mix(0.95, 0.5, v), y = mix(yb, M.shY - 0.05 * s, v); g.ringPoint(ring(y, 0.02), a, out + 0.003 * s * Math.sin(a * 9 + v * 5), p); }, (_u, v) => (v > 0.92 ? [APRON[0] * 0.8, APRON[1] * 0.8, APRON[2] * 0.8] : APRON), 0.003, 0, 'none');
  const m = g.mark(), string: RGB = [APRON[0] * 0.95, APRON[1] * 0.95, APRON[2] * 0.95];
  g.tube([[-0.011, 0.018], [-0.009, 0.028], [0.009, 0.028], [0.011, 0.018]].map(([y, off]) => ring(yb + y * s, off)), 30, { mat: MAT.cloth, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: (_r, _i, _a, o) => { o[0] = string[0]; o[1] = string[1]; o[2] = string[2]; } });
  g.smooth(m);
  // the bow: two loops and two ends, a hand to the lens's side of her spine
  const knot = g.ringPoint(ring(yb, 0.034), Math.PI, 0, new Vector3()), bones = (p: Vector3, _t: number, o: Skin): void => B.torsoSkin(p, o), n = (x: number, y: number, z: number): Vector3 => new Vector3(knot.x + x * s, knot.y + y * s, knot.z - z * s);
  for (const k of [-1, 1]) {
    strip(W, [n(0, 0, 0), n(0.04 * k, 0.03, 0.02), n(0.085 * k, 0.026, 0.024), n(0.1 * k, -0.004, 0.018), n(0.07 * k, -0.022, 0.016), n(0.03 * k, -0.012, 0.01), n(0, 0, 0.004)], UP, (t) => (0.009 + 0.007 * Math.sin(t * Math.PI)) * s, 0.003 * s, MAT.cloth, [...string], bones);
    strip(W, [n(0, 0, 0.004), n(0.025 * k, -0.05, 0.018), n(0.04 * k, -0.12, 0.022), n(0.045 * k + 0.012, -0.2, 0.026 + 0.004 * k), n(0.055 * k, -0.27 - 0.03 * k, 0.03)], new Vector3(1, 0, 0), () => 0.013 * s, 0.003 * s, MAT.cloth, [...string], bones);
  }
  strip(W, [n(-0.016, 0, 0.006), n(0.016, 0, 0.006)], UP, () => 0.014 * s, 0.012 * s, MAT.cloth, [...string], bones);
  for (const side of ['L', 'R'] as const) {
    const e = g.mark();
    for (const [from, to, off, tone] of [[-0.13, -0.075, 0.024, 0.95], [-0.075, -0.03, 0.03, 1], [-0.03, 0.02, 0.027, 0.9]] as const) {
      const rows: Ring[] = [0, 1, 2, 3, 4].map((k) => { const t = end + mix(from, to, k / 4); return { ...B.limbRing('arm', side, t, (off - (k === 0 || k === 4 ? 0.01 : 0)) * s), s: t }; });
      g.tube(rows, 16, { mat: MAT.cloth, col: (_r, _i, _a, o) => { o[0] = own[0] * tone; o[1] = own[1] * tone; o[2] = own[2] * tone; }, skin: (r, _i, _a, _p, o) => B.limbSkin('arm', side, r.s!, o), disp: (_r, i, a) => 0.002 * s * Math.sin(a * 3 + i + from * 40) });
    }
    g.smooth(e);
  }
}
