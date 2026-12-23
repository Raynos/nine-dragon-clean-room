// Three people of the First Station (missions/m11-m15.md, M12), who have lived under their own homes for years and wear what they came in: Wen, eighty,
// the eldest of the engineers, who wipes his hands before he answers a telephone; the old woman who puts a bowl into a stranger's hand; and Bo, ten,
// thirty-two kilos, up in the top bunk. The script says nothing of their clothes, so: work clothes and hand-me-downs, washed thin, mended.
import { Vector3 } from 'three/webgpu';
import { armholes, madeOf } from '../../hero/chest';
import type { GangRole } from '../../hero/gang';
import { beltY, coatRing, neckLine, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, Skin } from '../../hero/geo';
import { cord, laid, pad, type On } from '../../hero/guard';
import type { CreateOptions } from '../../hero/hero';
import { lerp, ss } from '../../hero/rng';
import type { Side } from '../../hero/skeleton';

export type Dressed = GangRole & Pick<CreateOptions, 'fittings'>;
const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB, dim = (c: RGB, k: number): RGB => c.map((v) => v * k) as RGB;
const V = (x = 0, y = 0, z = 0): Vector3 => new Vector3(x, y, z), base = { bracers: null, scarf: null, hat: null, sword: false, hook: false, held: null } as const;
const trunk = (W: Wardrobe) => (p: Vector3, o: Skin): void => { W.B.torsoSkin(p, o); };

/** the collar and its band in the colour of the shirt under it */
export function collarOf(W: Wardrobe, was: RGB, col: RGB): void {
  const { B, gear: g } = W, s = B.s, coat = W.coat!, top = neckLine(W);
  for (let v = coat.base + (coat.nu + 1) * (coat.rows - 1); v < g.verts; v++) if (g.mat[v] === MAT.cloth && g.pos[v * 3 + 1] > top - 0.012 * s && Math.hypot(g.pos[v * 3], g.pos[v * 3 + 2]) < 0.1 * s) for (let j = 0; j < 3; j++) g.col[v * 4 + j] *= col[j] / was[j];
}
/** a patch on the elbow, of whatever there was */
export function elbow(W: Wardrobe, side: Side, col: RGB, off = 0.018, mat: number = MAT.cloth): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, st = (y: number): number => 1.03 - y / (y > 0 ? M.upper : M.fore);
  const on: On = (x, y, lift, o) => { const r = B.limbRing('arm', side, st(y), off * s); return g.ringPoint(r, x / r.rx, lift, o); };
  // (each point goes with the place of the arm it lies on)
  pad(g, on, { w: 0.036 * s, h: 0.05 * s, n: 4, thick: 0.0035 * s, mat, col, seg: 12, skin: (p, o) => { const a = B.limbRing('arm', side, 0.8).c, b = B.limbRing('arm', side, 1.25).c, d = b.clone().sub(a), t = p.clone().sub(a).dot(d) / d.lengthSq(); B.limbSkin('arm', side, lerp(0.8, 1.25, Math.min(1, Math.max(0, t))), o); } });
}

// ---------------------------------------------------------------- Wen
const DRILL = hex(0x74725a), FADED = hex(0x8e8b70), MEND = hex(0x55503f), SLATE = hex(0x44443f), VEST = hex(0xb9b4a2), HORN = hex(0x2f2822), LEAD = hex(0x8c3b28), BRASS = hex(0x9a7a3c), BLACK = hex(0x1d1c1b);
/** the pockets of a man who has always had a pencil and a rule on him */
function pockets(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), { chest } = laid(W), skin = trunk(W);
  const pocket = (x: number, y: number, w: number, h: number): void => { pad(g, chest(x * s, y, 0.0045 * s, false, 0.1), { w: w * s, h: h * s, n: 7, thick: 0.004 * s, mat: MAT.cloth, col: FADED, skin, seg: 12 }); pad(g, chest(x * s, y + h * s, 0.0085 * s, false, 0.1), { w: (w + 0.002) * s, h: 0.011 * s, n: 7, thick: 0.004 * s, mat: MAT.cloth, col: dim(DRILL, 0.85), skin, seg: 8 }); };
  pocket(0.085, yb + 0.22 * s, 0.043, 0.047); pocket(-0.085, yb + 0.22 * s, 0.043, 0.047);
  const at = chest(0.075 * s, yb + 0.262 * s, 0.014 * s, false, 0.1), stick = (x: number, up: number, r: number, mat: number, col: RGB): void => { cord(g, [-0.02, up - 0.008, up].map((y) => at(x * s, y * s, 0, V())), r * s, mat, col, skin, 5); };
  stick(0, 0.04, 0.0035, MAT.cloth, LEAD); stick(0.017, 0.028, 0.005, MAT.metal, BRASS);
}
export const WEN_BODY: Dressed = {
  seed: 983, params: { sex: 0, age: 80, neck: 0.012, height: 1.64, build: -0.3, muscle: 0.25, shoulders: 0.96, skin: 0.42, legRatio: 0, hands: 1.06 },
  outfit: {
    ...base, coat: { col: DRILL, trim: dim(DRILL, 0.8), hem: 0.8, flare: 0.014, sleeve: 1.78, worn: hex(0x4a4638), sash: null, belt: null }, trousers: SLATE, boots: { col: BLACK, top: 1.8, sole: 0.018 },
    hair: { col: hex(0xb9b7b0), style: 'short', cut: 'thin', grey: 1 }, buttons: HORN,
  },
  fittings: (W) => { collarOf(W, DRILL, FADED); pockets(W); elbow(W, 'L', MEND); elbow(W, 'R', MEND); },
};

// ---------------------------------------------------------------- the old woman
const PLUM = hex(0x54303a), COTTON = hex(0xa9a58f), APRON = hex(0x8b8670), HEM = hex(0x6d6955), WOOLLEN = hex(0x35333a);
/** the vest is quilted: seams from the shoulders down to the belt; below it an apron is tied round her, in front of the skirt, its band and a bow behind */
function quilted(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, low = beltY(B) + 0.03 * s, skin = trunk(W), { waist } = laid(W), P = W.cloth.pos;
  for (let v = 0; v < P.length / 3; v++) { const a = Math.abs(Math.atan2(P[v * 3], P[v * 3 + 2])), up = P[v * 3 + 1] / s - W.out.coat.hem; if (a > 1.12 || up < 0.03) continue; const col = a > 0.98 || up < 0.05 ? HEM : APRON; for (let j = 0; j < 3; j++) W.cloth.col[v * 4 + j] = col[j]; }
  const m = g.mark(), yb = beltY(B) - 0.012 * s; g.tube([[-0.024, 0.006], [-0.023, 0.0185], [0.023, 0.0185], [0.024, 0.006]].map(([d, e]) => ({ ...coatRing(B, yb + d * s, e * s), s: d })), 24, { mat: MAT.cloth, skin: (_r, _i, _a, p, o) => { skin(p, o); }, col: (_r, _i, a, o) => { const k = 0.95 + 0.05 * Math.sin(a * 9); for (let j = 0; j < 3; j++) o[j] = APRON[j] * k; } }); g.smooth(m);
  // (the vest's front edge ends under the band, and not before it)
  for (let v = W.coat!.base; v < m.v; v++) if (g.pos[v * 3 + 2] > 0 && g.pos[v * 3 + 1] < yb + 0.012 * s && Math.abs(g.pos[v * 3]) < 0.13 * s) g.pos[v * 3 + 2] -= 0.02 * s;
  for (const [x, y] of [[0.05, 0.012], [-0.05, 0.012], [0.03, -0.12], [-0.026, -0.14]] as const) { const on = laid(W).chest(0, yb, 0.017 * s, true, 0.2); cord(g, [0, 0.5, 1].map((u) => on(x * s * u, y * s * u, 0.008 * s * Math.sin(u * 3), V())), 0.006 * s, MAT.cloth, APRON, skin, 5); }
  for (const a of [0.42, 0.86, 1.5, 2.1, 2.5, 2.9, 3.38, 3.78, 4.18, 4.78, 5.42, 5.86]) { const top = B.rig.m.shY - (Math.abs(Math.sin(a)) > 0.8 ? 0.13 : 0.03) * s; cord(g, Array.from({ length: 7 }, (_, i) => waist(a, lerp(top, low, i / 6), 0.0015 * s)(0, 0, 0, V())), 0.0021 * s, MAT.cloth, dim(PLUM, 0.5), skin, 4); }
}
export const OLD_WOMAN_BODY: Dressed = {
  seed: 982, params: { sex: 1, age: 72, neck: 0.012, height: 1.5, build: 0.2, muscle: 0.25, skin: 0.42, legRatio: -0.05, hands: 1.05 },
  outfit: {
    ...base, coat: { col: PLUM, trim: dim(PLUM, 0.7), sleeves: COTTON, cuffs: dim(COTTON, 0.92), hem: 0.7, flare: 0.03, sleeve: 1.34, sash: null, belt: null }, trousers: WOOLLEN, boots: { col: BLACK, top: 1.96, sole: 0.012, soleCol: COTTON },
    hair: { col: hex(0x8f8c86), style: 'bun', grey: 0.8 },
  },
  fittings: (W) => { armholes(W, PLUM, COTTON, dim(PLUM, 0.7)); collarOf(W, PLUM, COTTON); quilted(W); },
};

// ---------------------------------------------------------------- Bo
const KNIT = hex(0x6d5138), RIB = hex(0x57402c), DARN = hex(0x56605a), SHIRT = hex(0xb4b0a0), CORD = hex(0x3f3a35), SOCK = hex(0x5d5a52);
/** a jumper has no front edge and does not open below the belt: the coat's go, and it hangs down in one piece to a ribbed hem */
function jumper(W: Wardrobe): void {
  const { B, gear: g, cloth } = W, s = B.s, coat = W.coat!, w = coat.nu + 1, band = B.q >= 0.6 ? 9 : 0, first = coat.base + coat.rows * w + band * (Math.round(B.q * 36) + 1), gone = new Set<number>([first]), kept: number[] = [];
  for (let more = true; more;) { more = false; for (let i = 0; i < g.idx.length; i += 3) { const t = [g.idx[i], g.idx[i + 1], g.idx[i + 2]]; if (t.some((v) => gone.has(v)) && !t.every((v) => gone.has(v))) { t.forEach((v) => gone.add(v)); more = true; } } }
  for (let i = 0; i < g.idx.length; i += 3) if (!gone.has(g.idx[i])) kept.push(g.idx[i], g.idx[i + 1], g.idx[i + 2]); g.idx.length = 0; for (const v of kept) g.idx.push(v);
  cloth.idx.length = 0; W.sheets.length = 0; W.sim.patches.length = 0;
  const top = g.pos[coat.base * 3 + 1] + 0.012 * s, hem = W.out.coat.hem * s, hip = B.rig.m.hipY - 0.02 * s, m = g.mark(), /* (from the hem up: a tube looks outwards that way) */ rows = [1.01, 1, 0.86, 0.84, 0.7, 0.45, 0.2, 0];
  g.tube(rows.map((t) => { const y = lerp(top, hem, t); return { ...coatRing(B, Math.max(y, hip), (t > 1 ? 0.002 : t > 0.85 ? 0.004 : 0.004 + 0.012 * Math.sin(Math.min(1, t / 0.84) * 2.6)) * s), c: V(0, y, coatRing(B, Math.max(y, hip)).c.z), s: t }; }), 28, { mat: MAT.wool, skin: (_r, _i, _a, p, o) => { B.torsoSkin(p, o); }, disp: (r, _i, a) => (r.s! > 0.85 ? 0.0012 * s * Math.sin(a * 28) : 0.004 * s * Math.sin(a * 3 + r.s! * 5) * ss(0, 0.3, r.s!)), col: (r, _i, a, o) => { const k = r.s! > 1 ? 0.5 : 0.95 + 0.05 * Math.sin(a * 3 + 1); for (let j = 0; j < 3; j++) o[j] = (r.s! > 0.85 ? RIB : KNIT)[j] * k; } }); g.smooth(m);
}
/** his socks are a man's, and have slipped */
function socks(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s;
  for (let v = 0; v < g.verts; v++) if ((g.mat[v] === MAT.leather || g.mat[v] === MAT.polish) && g.pos[v * 3 + 1] < 0.3 * s) g.mat[v] = MAT.wool;
  for (const sd of ['L', 'R'] as const) { const n = g.mark(), from = sd === 'L' ? 1.56 : 1.68; g.tube([[from, 0.004], [from, 0.011], [from + 0.05, 0.013], [from + 0.07, 0.009], [1.8, 0.0125], [1.85, 0.0085], [1.9, 0.0135], [1.96, 0.01]].map(([t, e]) => ({ ...B.limbRing('leg', sd, t, e * s), s: t })), 12, { mat: MAT.wool, skin: (r, _i, _a, _p, o) => { B.limbSkin('leg', sd, r.s!, o); }, col: (r, _i, _a, o) => { for (let j = 0; j < 3; j++) o[j] = (r.s! < from + 0.06 ? DARN : SOCK)[j]; } }); g.smooth(n); }
}
export const BO_BODY: Dressed = {
  seed: 79, params: { sex: 0, age: 10, neck: 0.008, height: 1.36, build: -0.7, muscle: 0, skin: 0.4, legRatio: 0.1, headScale: 1.12 },
  outfit: {
    ...base, coat: { col: KNIT, trim: RIB, hem: 0.8, flare: 0.012, sleeve: 1.6, wide: 1.25, sash: null, belt: null }, trousers: CORD, legs: { end: 1.5, wide: 0.012, roll: true }, boots: { col: SOCK, top: 1.96, sole: 0.005, soleCol: SOCK },
    hair: { col: hex(0x1c1917), style: 'short' },
  },
  fittings: (W) => { jumper(W); madeOf(W, MAT.wool, KNIT, RIB); collarOf(W, KNIT, SHIRT); elbow(W, 'L', DARN, 0.02, MAT.wool); socks(W); },
};
