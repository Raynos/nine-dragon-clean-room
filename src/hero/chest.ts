// A man without a coat: trunk and shoulders in skin, with what lies under it (breast, belly, shoulder blades, spine), and what
// such a man wears instead: a singlet, a cloth over one shoulder. The coat's own cut (garments.ts), drawn in until it lies on him.
import { Vector3 } from 'three/webgpu';
import { bareArm, wristLight } from './bare';
import { BODY_TINT, type Body } from './body';
import { MAT, Skin, type Geo, type Ring } from './geo';
import { beltY, coatRing, overlap, type RGB, type Wardrobe } from './garments';
import { clamp, gauss, lerp, spl, ss } from './rng';
import { basis, type Side } from './skeleton';

/** how much a coat stands off him, from the hip up: taken away again. `extra`: what he wears instead */
export function trunkRing(B: Body, y: number, extra = 0): Ring {
  const s = B.s, yb = beltY(B), sh = B.rig.m.shY + 0.03 * s;
  return coatRing(B, y, extra - spl([[yb - 0.05 * s, 0.008], [yb, 0.009], [yb + 0.08 * s, 0.03], [B.chestY, 0.022], [sh, 0.017], [B.rig.m.neckY + 0.03 * s, 0.024]], y) * s, 1);
}

/** what stands out under his skin at x to his left and y up (m): `cut` 0 on a soft man, 1 on one with nothing over the muscle */
function relief(B: Body, x: number, y: number, front: boolean, cut: number): number {
  const s = B.s, ax = Math.abs(x) / s, h = (y - B.chestY) / s, strong = clamp(0.35 + 0.75 * B.p.muscle, 0, 1.1);
  if (front) {
    // the breast: full, with an edge below it that runs up towards the arm. Under it the belly in its three rows
    const low = -0.045 + 0.1 * Math.max(0, ax - 0.07), breast = gauss(ax, 0.082, 0.052) * ss(low - 0.012, low + 0.022, h) * ss(0.13, 0.03, h);
    const rows = gauss(ax, 0.036, 0.024) * ss(-0.25, -0.2, h) * ss(-0.05, -0.075, h) * (0.45 + 0.55 * Math.abs(Math.sin((h + 0.062) * Math.PI / 0.056)));
    const ribs = gauss(ax, 0.125, 0.03) * ss(-0.17, -0.12, h) * ss(-0.03, -0.06, h) * Math.max(0, Math.sin((h + ax * 0.5) * 150));
    const line = gauss(ax, 0, 0.011) * ss(-0.25, -0.2, h) * ss(0.12, 0.07, h), bone = gauss(h - 0.12 + ax * 0.1, 0.0, 0.011) * ss(0.012, 0.03, ax) * ss(0.16, 0.12, ax);
    return s * strong * ((0.0125 + 0.007 * cut) * breast + cut * (0.011 * rows + 0.0045 * ribs) - (0.003 + 0.007 * cut) * line + 0.006 * bone);
  }
  const blade = gauss(ax, 0.082, 0.04) * gauss(h, 0.045, 0.06), spine = gauss(ax, 0, 0.014) * ss(-0.24, -0.16, h) * ss(0.14, 0.08, h), side = gauss(ax, 0.045, 0.024) * ss(-0.26, -0.2, h) * ss(0, -0.07, h);
  return s * strong * ((0.0085 + 0.004 * cut) * blade - 0.009 * spine + 0.006 * side);
}

/** corners round his trunk, and the rows between which an arm comes out of it */
const COLS = 32, HOLE = [14, 20] as const;
/** his trunk from the belt to the neck, and both arms out of it */
export function bareChest(g: Geo, B: Body, hard: { L: number; R: number } | null = null): void {
  const M = B.rig.m, s = B.s, tone = B.skinTone.map((v) => v * BODY_TINT) as RGB, cut = clamp(B.p.muscle - 0.7 * Math.max(0, B.p.build) - 0.012 * Math.max(0, B.p.age - 40), 0, 1);
  const low = beltY(B) - 0.04 * s, sh = M.shY + 0.03 * s, top = M.neckY + 0.034 * s, m0 = g.mark(), rings: Ring[] = [];
  // (the rows of the arm holes lie at the armpit and over the joint; HOLE[1] - HOLE[0] rows and 4 columns make a rim of ROUND corners)
  const pit = M.shY - 0.105 * s, over = M.shY + 0.05 * s, rows: number[] = [];
  for (let i = 0; i < HOLE[0]; i++) rows.push(lerp(low, pit, i / HOLE[0])); for (let i = HOLE[0]; i < HOLE[1]; i++) rows.push(lerp(pit, over, (i - HOLE[0]) / (HOLE[1] - HOLE[0]))); for (let i = 0; i <= 4; i++) rows.push(lerp(over, top, i / 4));
  // (the top closes into the neck: ended beside it, it stood round it like a collar)
  for (const y of rows) {
    const r = trunkRing(B, y), k = ss(M.neckY - 0.012 * s, top, y); if (!k) { rings.push(r); continue; }
    const front = lerp(r.c.z + r.rz, 0.015 * s, k), back = lerp(r.c.z - (r.rzb ?? r.rz), -0.035 * s, k), mid = lerp(r.c.z, (front + back) / 2, k);
    rings.push({ ...r, c: new Vector3(r.c.x, y, mid), rx: lerp(r.rx, 0.04 * s, k), rz: front - mid, rzb: mid - back, wing: (r.wing ?? 0) * (1 - k) });
  }
  const at = (r: Ring, a: number): number => relief(B, r.rx * Math.sin(a), r.s!, Math.cos(a) > 0, cut) * ss(0.05, 0.3, Math.abs(Math.cos(a))) * ss(top, sh, r.s!);
  // (hard skin on top of the shoulder, where a pole has lain for years)
  const pole = (r: Ring, a: number): number => { if (!hard) return 0; const x = ((r.rx + (r.wing ?? 0)) * Math.sin(a)) / s; return (x > 0 ? hard.L : hard.R) * gauss(Math.abs(x), 0.135, 0.028) * gauss((r.s! - M.shY) / s, 0.066, 0.022) * ss(1, 0.4, Math.abs(Math.cos(a))); };
  const base = g.tube(rings, COLS, {
    mat: MAT.skin, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), disp: (r, _i, a) => at(r, a) + 0.017 * s * pole(r, a),
    col: (r, _i, a, o) => {
      const d = at(r, a) / s, x = r.rx * Math.sin(a) / s, h = (r.s! - B.chestY) / s, k = 1 + clamp(d * 16, -0.22, 0.06) - 0.16 * cut * (Math.cos(a) > 0 ? gauss(h, -0.052 + 0.1 * Math.max(0, Math.abs(x) - 0.07), 0.012) * gauss(Math.abs(x), 0.08, 0.05) : 0), navel = Math.cos(a) > 0 ? gauss(x, 0, 0.012) * gauss(h, -0.205, 0.012) : 0;
      const h2 = pole(r, a); for (let i = 0; i < 3; i++) o[i] = tone[i] * k * (1 - 0.55 * navel) * (1 + [0.06, -0.05, -0.1][i] * h2); o[3] = clamp(1 + 60 * Math.min(0, d), 0.35, 1);
    },
  });
  // the arm holes: their faces go, their rim is where the arm starts
  const w = COLS + 1, [lo, hi] = HOLE, ends: [Side, number][] = [];
  const inside = (i: number, j: number): boolean => i >= lo && i < hi && ((j >= COLS / 4 - 2 && j < COLS / 4 + 2) || (j >= (COLS * 3) / 4 - 2 && j < (COLS * 3) / 4 + 2));
  const kept: number[] = []; for (let k = m0.i, i = 0; i < rings.length - 1; i++) for (let j = 0; j < COLS; j++, k += 6) if (!inside(i, j)) for (let h = 0; h < 6; h++) kept.push(g.idx[k + h]);
  g.idx.length = m0.i; for (const i of kept) g.idx.push(i);
  for (const sd of ['L', 'R'] as const) {
    // (columns run from the front over his left side to the back, and up again over his right)
    const mid = sd === 'L' ? COLS / 4 : (COLS * 3) / 4, f = sd === 'L' ? -1 : 1, rim: [number, number, number, number][] = [];
    rim.push([hi, mid, 1, 0], [hi, mid + f, 1, 0], [hi, mid + 2 * f, 0.7, f * 0.7]); for (let i = hi - 1; i > lo; i--) rim.push([i, mid + 2 * f, 0, f]);
    rim.push([lo, mid + 2 * f, -0.4, f * 0.9], [lo, mid + f, -1, 0], [lo, mid, -1, 0], [lo, mid - f, -1, 0], [lo, mid - 2 * f, -0.4, -f * 0.9]); for (let i = lo + 1; i < hi; i++) rim.push([i, mid - 2 * f, 0, -f]); rim.push([hi, mid - 2 * f, 0.7, -f * 0.7], [hi, mid - f, 1, 0]);
    const point = (i: number, j: number): Vector3 => new Vector3().fromArray(g.pos, (base + i * w + ((j + COLS) % COLS)) * 3), side = new Vector3(sd === 'L' ? 1 : -1, 0, 0);
    const spot = rim.map(([i, j]) => point(i, j)), way = rim.map(([i, j, up, along], k) => {
      const here = spot[k], out = new Vector3(); if (up) out.addScaledVector(here.clone().sub(point(i + Math.sign(up), j)).normalize(), Math.abs(up)); if (along) out.addScaledVector(here.clone().sub(point(i, j + Math.sign(along))).normalize(), Math.abs(along));
      // (in the armpit it turns outwards at once)
      return up < 0 ? out.normalize().lerp(side, 0.75 * Math.min(1, -up * 1.6)).normalize() : out.normalize();
    });
    bareArm(g, B, sd, tone, { at: spot, way, col: rim.map(([i, j]) => { const v = (base + i * w + j) * 4; return g.col.slice(v, v + 4); }), skin: (p, o) => B.torsoSkin(p, o) }); ends.push([sd, g.verts]);
  }
  g.smooth(m0); for (const [sd, end] of ends) wristLight(g, B, sd, end);
}

/** a line over one shoulder, x to his left (m, for somebody of 1.75 m), from `from` in front to `to` behind, both heights over the belt; `lift` off his skin */
export function overShoulder(B: Body, x: number, from: number, to: number, lift: number, n: number): Vector3[] {
  const s = B.s, M = B.rig.m, yb = beltY(B), g = new Vector3(), pts: Vector3[] = [], x0 = x * s; let top = M.shY;
  for (let y = M.shY - 0.02 * s; y < M.neckY + 0.03 * s; y += 0.002 * s) { const r = trunkRing(B, y); if (r.rx + (r.wing ?? 0) > Math.abs(x0) * 1.03) top = y; }
  const at = (y: number, back: boolean): Vector3 => {
    const r = trunkRing(B, y, lift * s), a = overlap(r, 0, 0, x0), c = Math.cos(a), k = 2 / (r.n ?? 2), z = r.c.z + (back ? -(r.rzb ?? r.rz) : r.rz) * Math.pow(Math.abs(c), k);
    return g.set(x0, y, z).clone();
  };
  for (let i = 0; i < n; i++) pts.push(at(lerp(yb + from * s, top, (i / n) ** 0.7), false));
  const a = at(top, false), b = at(top, true); pts.push(a, a.clone().lerp(b, 0.5).add(new Vector3(0, lift * s * 0.7, 0)), b);
  for (let i = n - 1; i >= 0; i--) pts.push(at(lerp(yb + to * s, top, (i / n) ** 0.7), true));
  return pts;
}

/** a flat band along such a line */
export function band(g: Geo, B: Body, pts: readonly Vector3[], wide: number, thick: number, seg: number, skin: (p: Vector3, o: Skin) => void, col: (v: number, a: number) => RGB): void {
  const t = new Vector3(), out = new Vector3(), m = g.mark(), mid = pts.length / 2 - 0.5, middle = pts[0].clone().lerp(pts[pts.length - 1], 0.5), all = pts.reduce((n, p, i) => n + (i ? p.distanceTo(pts[i - 1]) : 0), 0); let v = 0;
  g.tube(pts.map((p, i): Ring => {
    t.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); if (i) v += p.distanceTo(pts[i - 1]);
    out.set(0, ss(2.2, 0, Math.abs(i - mid)), Math.sign(p.z - middle.z) * ss(0, 1.6, Math.abs(i - mid))).normalize();
    return { c: p, q: basis(t, out), rx: wide * B.s, rz: thick * B.s, n: 5, v, s: v / all };
  }), seg, { mat: MAT.cloth, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => skin(p, o), col: (r, _i, a, o) => { const c = col(r.s!, a); for (let i = 0; i < 3; i++) o[i] = c[i]; } });
  g.smooth(m);
}

/** a cotton singlet, cut like one: a round neck, deep arm holes, a hand's breadth of cloth over each shoulder; loose over the belt */
/** how a shirt without sleeves is cut. Its edge, column by column from the middle to the side: [x, how far from its low place (0) to the top of the shoulder (1)] */
export interface Cut { cols: readonly (readonly [number, number])[]; /** the hem under the belt (m) */ low: number; /** the low place of the neck over the breast, before and behind (m) */ neck: readonly [number, number]; /** how far out the shoulder is covered (m) */ out: number; /** it buttons down the front: a dark line there. And pale dust on the shoulders */ jacket?: boolean; /** hangs so far off him from the ribs down (m) */ loose?: number }
const SINGLET: Cut = { cols: [[0, 0], [0.022, 0.03], [0.042, 0.15], [0.054, 0.42], [0.06, 1], [0.076, 1], [0.092, 1], [0.108, 1], [0.114, 0.5], [0.124, 0.2], [0.138, 0.04], [0.156, 0]], low: 0.045, neck: [0.045, 0.095], out: 0.108 };
/** a labourer's jacket with its sleeves left off: close round the neck, over the whole shoulder, down over the hips */
export const JACKET: Cut = { cols: [[0, 0], [0.006, 0.02], [0.024, 0.12], [0.044, 0.5], [0.056, 1], [0.092, 1], [0.13, 1], [0.142, 0.62], [0.15, 0.26], [0.158, 0.06], [0.166, 0]], low: 0.13, neck: [0.105, 0.14], out: 0.13, jacket: true };
export function singlet(W: Wardrobe, col: RGB, cut: Cut = SINGLET): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, yb = beltY(B), low = yb - cut.low * s, last = cut.cols[cut.cols.length - 1][0], arm = B.chestY + 0.005 * s, rows = 13, m = g.mark(), p = new Vector3(), sk = new Skin();
  const crest = (x: number): number => { let y = M.shY; for (let k = M.shY - 0.03 * s; k < M.neckY + 0.03 * s; k += 0.002 * s) { const r = trunkRing(B, k); if (r.rx + (r.wing ?? 0) > x * s * 1.02) y = k; } return y; };
  const turn = trunkRing(B, arm), round = [...cut.cols.map(([x, k]) => ({ a: overlap(turn, 0, 0, x * s), k, x })), ...[0.35, 0.7, 1].map((u) => ({ a: lerp(overlap(turn, 0, 0, last * s), Math.PI / 2, u), k: 0, x: 0.2 }))];
  const list = [...round.map((c) => ({ ...c, back: false })), ...[...round].reverse().slice(1).map((c) => ({ ...c, a: Math.PI - c.a, back: true }))];
  const all = [...list, ...[...list].reverse().slice(1).map((c) => ({ ...c, a: -c.a, x: -c.x }))], first = g.verts;
  all.forEach((c, i) => {
    const ax = Math.abs(c.x), mid = ax < 0.057, foot = mid ? B.chestY + cut.neck[c.back ? 1 : 0] * s : arm, edge = c.k ? lerp(foot, crest(Math.min(cut.out, Math.max(0.058, ax))) + 0.004 * s, c.k) : foot;
    for (let j = 0; j <= rows + 1; j++) {
      const hem = j > rows, y = lerp(low, edge, Math.min(1, j / rows)), h = (y - yb) / s, off = (hem ? 0.001 : 0.0075 + (cut.loose ?? 0) * ss(arm, yb + 0.06 * s, y) + (cut.jacket ? 0.017 * gauss(h, 0.13, 0.07) : 0.013 * gauss(h, 0.05, 0.05)) + 0.006 * ss(arm, M.shY + 0.02 * s, y) + (cut.jacket ? 0.004 * ss(0.06, 0.12, h) - 0.004 * gauss(h, 0, 0.06) + 0.012 * ss(-0.075, -0.12, h) : 0)) * s, r = trunkRing(B, y, off);
      const a = y <= arm ? c.a : (c.back ? Math.PI * Math.sign(c.a || 1) : 0) + (c.back ? -1 : 1) * overlap(r, 0, 0, Math.min(ax, last) * s) * Math.sign(c.x || 1);
      const crease = 0.0032 * s * Math.sin(a * 6 + 2 * Math.sin(h * 25)) * ss(0.17, 0, h) + 0.0022 * s * Math.sin(a * 4 + h * 60) * ss(0.02, 0.2, h);
      g.ringPoint(r, a, hem ? 0 : Math.max(0, relief(B, r.rx * Math.sin(a), y, !c.back, 0)) * ss(0.05, 0.3, Math.abs(Math.cos(a))) + crease, p);
      B.torsoSkin(p, sk.clear());
      const k = hem || (j === rows) ? 0.66 : 0.9 + 12 * crease / s - 0.17 * gauss(h, 0.24, 0.05) * Math.max(0, Math.cos(a)) - 0.1 * ss(0.06, 0, h);
      const line = cut.jacket && i === 0 ? 0.45 : 1, ash = cut.jacket && !hem ? 0.05 * ss(M.shY - 0.03 * s, M.shY + 0.05 * s, y) * (0.6 + 0.4 * Math.sin(a * 23 + h * 90)) : 0;
      g.vert(p, sk, (i / all.length) * 1.1, y, MAT.cloth, [col[0] * k * line + ash, col[1] * k * 0.99 * line + ash, col[2] * k * 0.97 * line + ash, hem ? 0.5 : 1]);
    }
  });
  const n = rows + 2; for (let i = 0; i + 1 < all.length; i++) for (let j = 0; j + 1 < n; j++) { const a = first + i * n + j, b = a + n; g.idx.push(a, b, b + 1, a, b + 1, a + 1); }
  g.smooth(m);
}

/** Whatever was cut of cotton in one of these colours (coat, sleeves, skirt) is of this stuff instead. For an outfit's `fittings`, first of all */
export function madeOf(W: Wardrobe, mat: number, ...cols: readonly RGB[]): void {
  // (folds and shade have made each point darker or lighter: the hue tells it, not the brightness)
  const hues = cols.map((c) => { const l = Math.hypot(...c) || 1; return c.map((v) => v / l); });
  for (const g of [W.gear, W.cloth]) for (let v = 0; v < g.mat.length; v++) {
    if (g.mat[v] !== MAT.cloth) continue; const r = g.col[v * 4], y = g.col[v * 4 + 1], b = g.col[v * 4 + 2], l = Math.hypot(r, y, b) || 1;
    if (hues.some((h) => (r * h[0] + y * h[1] + b * h[2]) / l > 0.9995)) g.mat[v] = mat;
  }
}
export const silken = (W: Wardrobe, ...cols: readonly RGB[]): void => { madeOf(W, MAT.silk, ...cols); };

/** Sleeves of another cloth than the coat (a vest over a shirt, new sleeves in an old jacket): the two colours end at a hem round the arm hole, where the sewn shoulder
 *  (garments.ts) lets one run into the other. For an outfit's `fittings`, before anything else that lies on the shoulders */
export function armholes(W: Wardrobe, coat: RGB, sleeve: RGB, edge: RGB = coat, at = 0.09): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, c = W.coat; if (!c) return; const end = c.base + (c.nu + 1) * c.rows, all = g.verts, p = new Vector3();
  const paint = (v: number, col: RGB): void => { const k = clamp((g.col[v * 4] + g.col[v * 4 + 1] + g.col[v * 4 + 2]) / (coat[0] + coat[1] + coat[2] + sleeve[0] + sleeve[1] + sleeve[2]) * 2, 0.86, 1.04); for (let j = 0; j < 3; j++) g.col[v * 4 + j] = col[j] * k; };
  for (const [sd, sx] of [['L', 1], ['R', -1]] as const) {
    const a = B.limbRing('arm', sd, 0).c, way = B.limbRing('arm', sd, 1).c.clone().sub(a), l = way.lengthSq();
    for (let v = c.base; v < all; v++) {
      p.fromArray(g.pos, v * 3); if (g.mat[v] !== MAT.cloth || p.x * sx < M.sw - 0.09 * s || p.y < M.shY - 0.24 * s) continue;
      const t = p.sub(a).dot(way) / l; if (v < end) paint(v, coat); else if (t < 0.45) paint(v, t < at ? coat : sleeve);
    }
    const m = g.mark(), r = (t: number, e: number): Ring => { const o = B.limbRing('arm', sd, t, e * s); return { ...o, s: t }; };
    g.tube([r(at - 0.05, 0.007), r(at - 0.04, 0.0118), r(at + 0.005, 0.013), r(at + 0.02, 0.0122), r(at + 0.022, 0.006)], 16, { mat: MAT.cloth, skin: (q, _i, _a, _p, o) => { B.limbSkin('arm', sd, Math.max(0, q.s!), o); }, col: (_r, i, _a, o) => { const k = i === 4 ? 0.5 : 0.97; for (let j = 0; j < 3; j++) o[j] = edge[j] * k; } }); g.smooth(m);
  }
}

/** The coat made into a jumper, which has no front edge and does not open below the belt: it hangs down in one piece to a ribbed hem (the coat's `hem`). For an
 *  outfit's `fittings`, before anything that lies on it; nothing of it is reckoned as loose cloth */
export function jumper(W: Wardrobe, knit: RGB, rib: RGB, mat: number = MAT.wool): void {
  const { B, gear: g, cloth } = W, s = B.s, coat = W.coat!, w = coat.nu + 1, band = B.q >= 0.6 ? 9 : 0, first = coat.base + coat.rows * w + band * (Math.round(B.q * 36) + 1), gone = new Set<number>([first]), kept: number[] = [];
  for (let more = true; more;) { more = false; for (let i = 0; i < g.idx.length; i += 3) { const t = [g.idx[i], g.idx[i + 1], g.idx[i + 2]]; if (t.some((v) => gone.has(v)) && !t.every((v) => gone.has(v))) { t.forEach((v) => gone.add(v)); more = true; } } }
  for (let i = 0; i < g.idx.length; i += 3) if (!gone.has(g.idx[i])) kept.push(g.idx[i], g.idx[i + 1], g.idx[i + 2]); g.idx.length = 0; for (const v of kept) g.idx.push(v);
  cloth.idx.length = 0; W.sheets.length = 0; W.sim.patches.length = 0;
  const top = g.pos[coat.base * 3 + 1] + 0.012 * s, hem = W.out.coat.hem * s, hip = B.rig.m.hipY - 0.02 * s, m = g.mark(), /* (from the hem up: a tube looks outwards that way) */ rows = [1.01, 1, 0.86, 0.84, 0.7, 0.45, 0.2, 0];
  g.tube(rows.map((t) => { const y = lerp(top, hem, t); return { ...coatRing(B, Math.max(y, hip), (t > 1 ? 0.002 : t > 0.85 ? 0.004 : 0.004 + 0.012 * Math.sin(Math.min(1, t / 0.84) * 2.6)) * s), c: new Vector3(0, y, coatRing(B, Math.max(y, hip)).c.z), s: t }; }), 28, { mat, skin: (_r, _i, _a, p, o) => { B.torsoSkin(p, o); }, disp: (r, _i, a) => (r.s! > 0.85 ? 0.0012 * s * Math.sin(a * 28) : 0.004 * s * Math.sin(a * 3 + r.s! * 5) * ss(0, 0.3, r.s!)), col: (r, _i, a, o) => { const k = r.s! > 1 ? 0.5 : 0.95 + 0.05 * Math.sin(a * 3 + 1); for (let j = 0; j < 3; j++) o[j] = (r.s! > 0.85 ? rib : knit)[j] * k; } }); g.smooth(m);
}
