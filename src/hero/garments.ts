// Clothes cut from the body's own measures: coat, sleeves, sash and belt,
// trousers, boots, bracers, scarf, straw hat, scabbard and sword. Each piece
// is a shell with a turned hem, so edges show thickness.
import type { CutName } from './cuts';
import { Quaternion, Triangle, Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin, type Ring } from './geo';
import { bareFoot } from './bare';
import { stations, type Body } from './body';
import { ClothGeo, type SheetOpts } from './cloth';
import { ClothSim, type PatchSpec } from './clothsim';
import { fbm, lerp, spl, ss, clamp, gauss } from './rng';
import type { Guard } from './guard';
import type { Riot } from './riot';
import { basis, type Side } from './skeleton';
import { SWORD } from './jian';
export { SWORD } from './jian';

export type RGB = [number, number, number];

export interface Outfit {
  coat: { col: RGB; trim: RGB; hem: number; flare: number; sleeve: number; /** the stand collar so much higher (m) */ collar?: number; /** its skirt is silk: it falls close over the hips, opens lower down, and hangs in deep soft folds */ silk?: boolean; /** sleeves of another colour than the coat */ sleeves?: RGB; /** pressed: few even folds, and the trim ends in a sharp line */ pressed?: boolean; /** a small meter with a dial and a ring of keys hang from the belt */ meter?: boolean; /** how wide the sleeves hang (1 when it is left out) */ wide?: number; /** cuffs turned back, a hand wide, of another cloth than the trim */ cuffs?: RGB; /** wet and dirty along the hem: the colour of the dirt */ worn?: RGB; sash: RGB | null; belt: RGB | null };
  trousers: RGB;
  boots: { col: RGB; top: number; sole: number; /** the sole's own colour: a player's boots stand on white */ soleCol?: RGB; /** brushed until they shine: the shoe, not the shaft */ polished?: boolean; /** none: he goes barefoot (`top` 1.96 and `sole` 0 with it, and trousers that end higher, `legs`) */ bare?: boolean };
  bracers: RGB | null;
  scarf: { col: RGB; tail: number } | null;
  hat: { col: RGB; radius: number; height: number; tilt?: number } | null;
  sword: boolean; hook: boolean;
  hair: { col: RGB; style: 'bun' | 'short' | 'bald' | 'long'; cut?: 'parted' | 'brushed' | CutName; /** grey among it, 0 to 1 (cuts.ts) */ grey?: number; /** pressed flat by a hat or a cap */ under?: boolean };
  /** A hood worn up, in this colour. */
  hood?: RGB | null;
  // ---- a gang's own (gang.ts)
  /** A fish across the back of the coat: its colour, and how long it is on somebody 1.75 m tall (m). */
  carp?: { col: RGB; size: number } | null;
  /** Cloth wound round the forearms. */
  wraps?: RGB | null;
  /** A round flat-topped cap. */
  cap?: { col: RGB; band: RGB; /** a peak over the eyes, and a badge (trades.ts) */ peak?: RGB } | null;
  /** In the right hand for good, part of the body's own mesh; or 'fists': nothing, and the hands are carried as fists. */
  held?: 'chopper' | 'longgun' | 'kettle' | 'paddle' | 'fists' | 'vibro' | 'smg' | 'butterfly' | /** two short curved ones, one in each hand */ 'knives' | 'dart' | 'lantern' | 'guandao' | 'beam' | 'sabre' | 'claws' | null;
  /** A band of cloth tied round the head, its ends hanging behind. */
  band?: RGB | null;
  /** The right arm is a machine's, shoulder to fingertips, in this metal; with plates and rings in the second. */
  chrome?: { col: RGB; plate: RGB } | null;
  // ---- the Neon Visors' own (visors.ts)
  /** A band of light across the eyes, round to the ears, on a dark strap. */
  visor?: { glow: RGB; frame: RGB } | null;
  /** A hard shell over the skull, down over the ears and the nape, a line of light over its crown. */
  helmet?: { col: RGB; glow: RGB; /** down over the ears and the jaw's corner too: only a face is left open */ full?: boolean } | null;
  /** The company's crews: a round helmet with its shield up, plates on shoulders and forearms (riot.ts). */
  riot?: Riot | null;
  /** A guard's working gear: carrier, caps, belt, helmet (guard.ts); wider trousers with it. */
  guard?: Guard | null;
  /** No coat: chest, back and arms are bare (chest.ts). `coat` still says how he carries his arms. */
  stripped?: boolean | /** and how thick the hard skin is on top of each shoulder, for one who carries */ { L: number; R: number };
  /** His hands are inside something of his own that has their shape (a boxer's gloves): they are not made. */
  mitts?: boolean;
  /** Trousers that end higher: at this station of the leg (1 the knee, 2 the ankle), so much wider there (m), turned up into a roll or not. Below them the leg is bare. */
  legs?: { end: number; wide?: number; roll?: boolean };
  /** Gloves of this leather, to the wrist. */
  gloves?: RGB | null;
  /** They are silk, not leather. */
  silkGloves?: boolean;
  /** Only this hand has one. */
  gloveOn?: Side;
  /** A padded vest over the coat, belt to armpit, in ribs; a line of light round its foot. */
  vest?: { col: RGB; rib: RGB; glow: RGB } | null;
  /** Rings of light round both upper arms and both thighs. */
  neon?: RGB | null;
  /** No face: black glass from chin to brow with a keel down its middle, two lines of light frowning across it. */
  faceplate?: { col: RGB; glow: RGB } | null;
  /** A fin behind each shoulder, swept up and back, light along its upper edge. */
  fins?: { col: RGB; glow: RGB } | null;
  /** A pack on the back with two masts, the taller with a light at its tip. */
  aerial?: { col: RGB; glow: RGB } | null;
  // ---- the jiangshi's own (dead.ts)
  /** A round cap with its brim turned up and a bead on its crown. */
  deadCap?: { col: RGB; brim: RGB; bead: RGB } | null;
  /** A strip of paper from the cap's brim to the chin, strokes on it, a seal that is a light. */
  talisman?: { paper: RGB; mark: RGB; glow: RGB } | null;
  /** A pigtail down the back to the belt, tied near its end. */
  pigtail?: { col: RGB; tie: RGB } | null;
  // ---- the Painted Faces' own (opera.ts)
  /** A lacquered mask over the face: its ground, the colour it is painted in, which of the painted faces it is, and its eyes' light. */
  mask?: { ground: RGB; paint: RGB; style: number; glow: RGB } | null;
  /** A yoke over the shoulders, front and back. */
  yoke?: { col: RGB; edge: RGB } | null;
  /** Two balls of wool on wires over the brow. */
  pompoms?: RGB | null;
  /** Two long barred tail feathers from the crown. */
  plumes?: RGB | null;
  /** An official's black cap with a wing to each side. */
  wings?: { col: RGB; wing: RGB } | null;
  /** Four flags on poles behind the shoulders. */
  flags?: { col: RGB; edge: RGB } | null;
  /** A rope coiled at the left hip. */
  coil?: RGB | null;
  // ---- a trade's own (trades.ts)
  /** An apron over the coat's front, bib and skirt, with an edge in another colour. */
  apron?: { col: RGB; edge: RGB } | null;
  /** A cloth over the left shoulder. */
  towel?: { col: RGB; stripe: RGB } | null;
  /** A tube of drawings slung across the back on a strap from the left shoulder, and a small lamp on that strap, lit (trades.ts). */
  plans?: { col: RGB; cap: RGB; lamp: RGB } | null;
  /** Round metal buttons down the coat's front edge. */
  buttons?: RGB | null;
  /** A bag on the left hip, its strap over the right shoulder. */
  satchel?: RGB | null;
}

export const COURIER_OUTFIT: Outfit = {
  coat: { col: [0.024, 0.037, 0.067], trim: [0.23, 0.033, 0.018], hem: 0.433, flare: 0.104, sleeve: 1.5, sash: [0.3, 0.03, 0.026], belt: [0.09, 0.05, 0.028] },
  trousers: [0.041, 0.044, 0.051],
  boots: { col: [0.078, 0.049, 0.028], top: 1.1, sole: 0.024 },
  bracers: [0.101, 0.048, 0.021],
  scarf: { col: [0.385, 0.031, 0.019], tail: 0.94 },
  hat: { col: [0.36, 0.235, 0.111], radius: 0.294, height: 0.15, tilt: 0.049 },
  sword: true, hook: true,
  hair: { col: [0.012, 0.011, 0.012], style: 'bun' },
};

export interface Wardrobe {
  courier?: boolean; resident?: boolean;
  B: Body; gear: Geo; cloth: ClothGeo; sim: ClothSim; sheets: { slot: number; patch: number }[]; out: Outfit;
  /** Where the coat starts in `gear`, how many vertices go around it and how many rings it has. */
  coat?: { base: number; nu: number; rows: number };
  /** The folded front, in rows of four from the collar down. */
  placket?: { base: number; stations: readonly number[] };
}

const ID_Q = new Quaternion();
const flat = (c: RGB, a = 1) => (_r: Ring, _i: number, _a: number, o: number[]) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; o[3] = a; };
/** Soft creases: -1 in the valley, up to 1 on the ridge. */
const fold = (u: number, v: number, seed: number) => 1 - 2 * Math.pow(Math.min(1, Math.abs(fbm(u, v, seed * 0.37, 3, seed)) * 2.6), 0.75);

// ---------------------------------------------------------------- legs

/**
 * How far the trousers stand off the body at the seat and the top of the thigh (m). Little: the coat's skirt hangs a finger's
 * breadth outside them there, and wherever one of its folds dips inside the trousers a dark notch shows in the coat.
 */
const SEAT = 0.005;
/** and how much closer they are cut where a closed coat hides them (m): on whoever stands on one leg the hip goes out to the side, and on a thin woman a dark patch came through her coat there */
const HID = 0.015;

/** Heavy work cloth, trouser leg or sleeve: how high it stands at a place, -1 in the bottom of a crease .. 1 on a roll. It breaks where
 * the limb bends and where it lands on boot or glove, in rolls with sharp valleys that run slantwise and never quite round. */
const breaks = (t: number, a: number, seed: number, at: readonly (readonly [number, number, number, number])[]): number => {
  let h = 0;
  for (const [mid, wide, much, lean] of at) h += much * gauss(t, mid, wide) * (2 * Math.abs(Math.sin(t * 19 + lean * Math.sin(a + seed + mid) + 0.6 * Math.sin(a * 2 + seed))) - 1.27);
  return h;
};
/** where its rings lie: close together where it breaks */
const LEG = [0.04, 0.1, 0.16, 0.22, 0.29, 0.38, 0.5, 0.64, 0.77, 0.85, 0.91, 0.96, 1, 1.04, 1.09, 1.15, 1.23, 1.35, 1.46, 1.53, 1.58, 1.63, 1.68, 1.73, 1.78, 1.84, 1.89];
export const ARMBAND = .68, WEBBING = [1.24, 1.66] as const;
const ARM = [0.1, 0.18, 0.28, 0.44, .605, .755, 0.83, 0.89, 0.95, 1, 1.05, 1.11, 1.18, 1.3, 1.44, 1.59, 1.65, 1.72, 1.78, 1.84, 1.89, 1.93];
// The straps hold down the cloth across the forearm. The folds rise
// either side and run out again at the turned-in edge of the cuff.
function pinched(t: number): number {
  const d = Math.min(Math.abs(t - ARMBAND) - .075, Math.abs(t - WEBBING[0]) - .05, Math.abs(t - WEBBING[1]) - .05);
  return 1 - ss(.015, .081, d);
}
const DUST: RGB = [0.2, 0.17, 0.13];

export function trousers(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, c = W.out.trousers;
  const m0 = g.mark();
  const phone = W.courier && B.q < .9, work = !!W.out.guard || (!!W.out.carp && !W.out.chrome);
  const hid = W.courier || W.out.stripped || W.out.guard || (W.out.coat.hem > 0.74 && !W.out.legs?.wide) ? 0 : HID * B.s;
  const nv = phone ? 3 : Math.round(8 * B.q), rings: Ring[] = [];
  for (let i = 0; i <= nv; i++) {
    const y = lerp(B.crotchY - 0.01, W.out.stripped ? Math.max(M.hipY + 0.14 * B.s, beltY(B) - 0.02 * B.s) : M.hipY + 0.14 * B.s, i / nv), t = B.torso(y);
    const k = SEAT - hid + (hid ? 0 : W.out.legs?.wide ?? 0) * B.s * 0.5 * ss(M.hipY + 0.13 * B.s, M.hipY - 0.01 * B.s, y);
    rings.push({ c: new Vector3(0, y, t.cz), q: ID_Q, rx: t.w + k, rz: t.f + k, rzb: t.b + k, n: t.n, v: y });
  }
  g.tube(rings, phone ? 12 : Math.round(26 * B.q), { mat: MAT.cloth, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: flat(c), cap0: true });
  g.smooth(m0);
  // (into a boot they are tucked; over a low shoe they hang, with an even hem that turns in: tucked into it, their folds came through its edge in spikes)
  // (under a long coat the thighs are slim and smooth, or they come through it)
  const full = W.out.guard?.long ? [0.75, 0.95] as const : [0.1, 0.5] as const, thigh = W.out.guard?.long ? 0 : 1;
  const cut = W.out.legs, low = !cut && W.out.boots.top > 1.5, end = cut ? cut.end : low ? 1.89 : Math.min(1.9, W.out.boots.top + 0.12), over = (t: number): number => (low ? 0.012 * ss(1.4, 1.74, t) : 0);
  for (const sd of ['L', 'R'] as const) {
    const m1 = g.mark(), seed = sd === 'L' ? 3 : 7;
    const rs = (work ? [...LEG.filter((t, i) => t < end - 0.02 && (W.out.guard || i % 3 !== 1)), end] : stations(0.04, end, Math.round(12 * B.q))).map((t) => B.limbRing('leg', sd, t, SEAT - hid * ss(0.32, 0.12, t) + (0.016 - SEAT) * ss(0.12, 0.5, t) + 0.008 * gauss(t, 1, 0.3) + over(t) + (work ? 0.011 * ss(full[0], full[1], t) + 0.006 * gauss(t, 1.62, 0.12) : 0)));
    if (cut) { for (const r of rs) { const k = (cut.wide ?? 0) * B.s * ss(0.1, end, r.s!); r.rx += k; r.rz += k; } const e = (d: number, o: number): Ring => B.limbRing('leg', sd, end + d, (0.016 + (cut.wide ?? 0) + o) * B.s); rs.push(e(0.004, -0.004), e(-0.06, -0.006)); if (cut.roll) { const m = g.mark(); g.tube([e(-0.1, 0.003), e(-0.092, 0.012), e(-0.05, 0.015), e(0.006, 0.013), e(0.016, 0.006), e(-0.02, -0.002)], 14, { mat: MAT.cloth, skin: (r, _i, _a, _p, o) => B.limbSkin('leg', sd, r.s!, o), disp: (r, i, a) => (i && i < 5 ? 0.002 * B.s * Math.sin(a * 3 + r.s! * 30 + seed) : 0), col: (_r, i, a, o) => { const k = (i > 4 ? 0.5 : 1.16) + 0.06 * Math.sin(a * 5); for (let j = 0; j < 3; j++) o[j] = c[j] * k; } }); g.smooth(m); } }
    // (no coat hangs over his hips: the leg goes up into the seat, or daylight shows between them at the outer side)
    if (W.out.stripped) rs.unshift(B.limbRing('leg', sd, -0.16, SEAT - 0.02 * B.s), B.limbRing('leg', sd, -0.06, SEAT - 0.002 * B.s));
    if (low) rs.push(B.limbRing('leg', sd, end - 0.004, 0.018));
    const rolls = (t: number, a: number): number => breaks(t, a, seed, [[0.17, 0.12, thigh * 0.45 + thigh * 0.5 * ss(0, 0.9, sd === 'L' ? -Math.sin(a) : Math.sin(a)), 2.4], [1.02, 0.13, 0.35 + 0.65 * ss(0.3, -0.7, Math.cos(a)), 1.3], [low ? 1.7 : end - 0.1, 0.13, 1, 1.5]]);
    g.tube(rs, phone ? 10 : W.out.guard ? 16 : work ? 12 : Math.round(18 * B.q), {
      mat: MAT.cloth, skin: (r, _i, _a, _p, o) => B.limbSkin('leg', sd, r.s!, o),
      col: (r, _i, a, out) => {
        const wear = gauss(r.s!, 1, 0.16) * ss(0, 0.8, Math.cos(a));
        const k = 0.88 + 0.27 * wear + 0.11 * Math.sin(3 * a + r.s! * 3);
        out[0] = c[0] * k; out[1] = c[1] * k; out[2] = c[2] * k;
        if (!work) return;
        // knees gone pale, dust up from the boots, dark in the creases
        const dust = clamp(0.62 * ss(1.35, 1.86, r.s!) + 0.4 * wear, 0, 1) * clamp(0.55 + 1.5 * fbm(a * 1.4, r.s! * 7, seed, 2, 4), 0.1, 1);
        for (let j = 0; j < 3; j++) out[j] = lerp(out[j], DUST[j], dust * 0.6);
        out[3] = clamp(1 + 0.75 * Math.min(0, rolls(r.s!, a)), 0.2, 1);
      },
      disp: (r, _i, a) => {
        const t = r.s!, bend = gauss(t, 1, 0.22);
        if (work) return (0.0085 * (rolls(t, a) + 0.5 * thigh * gauss(t, 0.17, 0.14)) + 0.005 * (thigh ? ss(0.04, 0.3, t) : ss(0.75, 0.95, t)) * fold(a * 1.3, t * 5, seed)) * ss(end + 0.01, end - (low ? 0.05 : 0.1), t);
        return ((0.004 + 0.005 * bend) * fold(a * 1.3, t * 7, seed) + 0.005 * bend * Math.sin(t * 39 + 2.9 * Math.sin(a + seed))) * (low ? 1 - 0.85 * ss(1.72, 1.86, t) : 1);
      },
    });
    g.smooth(m1);
  }
}

/** a flat cloth shoe: his bare foot, and over it cloth cut low along one line from the heel over the ankle to the instep, with a bound edge */
function slipper(g: Geo, B: Body, foot: readonly Ring[], skin: (z: number, o: Skin) => void, col: RGB): void {
  const s = B.s, tone = B.skinTone.map((v) => v * 0.76), m0 = g.mark(), p = new Vector3(), sk = new Skin();
  g.tube(foot.slice(1, 9).map((r) => ({ ...r, rx: r.rx * 0.92, rz: r.rz * lerp(0.62, 0.97, ss(-0.07, 0, r.s!)), n: 2.2 })), 12, { mat: MAT.skin, skin: (r, _i, _a, _p, o) => skin(r.s!, o), cap0: true, col: (_r, _i, _a, c) => { for (let i = 0; i < 3; i++) c[i] = tone[i]; } });
  g.smooth(m0);
  // how far up from the sole the cloth goes (radians from straight down): all round at the toes
  const up = (z: number): number => Math.PI * spl([[-0.072, 1], [-0.064, 0.76], [-0.045, 0.6], [-0.01, 0.53], [0.035, 0.55], [0.07, 0.66], [0.092, 0.85], [0.101, 1], [0.209, 1]], z), n = 14, m = g.mark(), base = g.verts;
  // (closer together where the opening ends)
  const rings: Ring[] = []; foot.forEach((r, i) => { const e = foot[i - 1]; if (e && r.s! > 0.05 && r.s! < 0.13) rings.push({ ...r, c: e.c.clone().lerp(r.c, 0.5), rx: (e.rx + r.rx) / 2, rz: (e.rz + r.rz) / 2, rzb: (e.rzb! + r.rzb!) / 2, v: (e.v + r.v) / 2, s: (e.s! + r.s!) / 2 }); rings.push(r); });
  for (const r of rings) {
    const A = Math.min(Math.PI, up(r.s!)), shut = A > Math.PI * 0.985;
    for (let j = -1; j <= n + 1; j++) {
      const edge = j < 0 || j > n, u = Math.min(n, Math.max(0, j)) / n, bound = j <= 0 || j >= n; g.ringPoint(r, Math.PI + (shut ? Math.PI : A) * (2 * u - 1), (edge && !shut ? -0.004 : bound && !shut ? 0.0042 : 0.003 * Math.min(1, 3 * Math.abs(2 * u - 1))) * s, p); skin(r.s!, sk.clear());
      const k = bound && !shut ? 1.7 : 1 + 0.25 * ss(0.12, 0.2, r.s!); g.vert(p, sk, u * 0.25, r.v, MAT.cloth, [col[0] * k, col[1] * k, col[2] * k, edge ? 0.5 : 1]);
    }
  }
  const w = n + 3; for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j + 1 < w; j++) { const a = base + i * w + j; g.quad(a, a + 1, a + w + 1, a + w); }
  // (the heel is closed)
  sk.clear(); skin(rings[0].s!, sk); const heel = g.vert(rings[0].c, sk, 0, 0, MAT.cloth, [col[0], col[1], col[2], 1]); for (let j = 1; j + 2 < w; j++) g.tri(heel, base + j + 1, base + j);
  const end = foot[foot.length - 1], last = base + (rings.length - 1) * w; sk.clear(); skin(end.s!, sk); const tip = g.vert(end.c, sk, 0, 0, MAT.cloth, [col[0], col[1], col[2], 1]); for (let j = 1; j + 2 < w; j++) g.tri(tip, last + j, last + j + 1);
  g.smooth(m);
}
export function boots(W: Wardrobe) {
  const { B, gear: g } = W, rig = B.rig, s = B.s, o = W.out.boots, top = o.top;
  for (const sd of ['L', 'R'] as const) {
    const sx = sd === 'L' ? 1 : -1, seed = sd === 'L' ? 11 : 13;
    const m0 = g.mark();
    // shaft, with a turned cuff
    // (a short boot's cuff starts above the fixed keys: only those past it are kept, so the keys stay in order)
    const keys: [number, number][] = [[top, 0.02], [top + 0.12, 0.014], ...([[1.6, 0.012], [1.85, 0.014], [1.96, 0.016]] as [number, number][]).filter((k) => k[0] > top + 0.14)];
    const grow = (t: number) => (spl(keys, t) + (W.courier ? 0.011 + 0.004 * Math.sin(t * 34) : 0)) * s;
    // (over a bare leg it goes on down round the ankle: there are no trousers to hide where it meets the shoe)
    const sts = stations(top, W.out.legs ? 2.1 : 1.96, Math.round(12 * B.q), 9), slip = top >= 1.95;
    const rings: Ring[] = [
      { ...B.limbRing('leg', sd, top + 0.07, grow(top) - 0.008 * s), s: top + 0.07 },
      { ...B.limbRing('leg', sd, top, grow(top) - 0.007 * s), s: top },
      ...sts.map((t) => B.limbRing('leg', sd, t, grow(t))),
    ];
    const strap = (t: number) => Math.max(gauss(t, 1.84, 0.022), gauss(t, top + 0.16, 0.02));
    if (!slip) g.tube(rings, Math.round(18 * B.q), {
      mat: MAT.leather, uScale: W.courier ? 1.51 : 1, skin: (r, _i, _a, _p, sk) => B.limbSkin('leg', sd, r.s!, sk),
      col: (r, _i, a, c) => {
        const t = r.s!;
        const bend = W.courier ? .12 * Math.sin(t * 57 + 2 * Math.sin(a * 2 + seed)) * gauss(t, 1.8, .19) : 0;
        const k = 1 - .35 * strap(t) + bend;
        c[0] = o.col[0] * k; c[1] = o.col[1] * k; c[2] = o.col[2] * k;
      },
      uv1: W.courier ? (_p, out, r, a) => {
        out[0] = 2.8 + 1.04 * Math.sin(a + .07 * Math.sin(19 * r.s!)); out[1] = 47 * r.s!;
      } : undefined,
      disp: (r, i, a) => i < 2 ? 0 : 0.0035 * s * strap(r.s!) + 0.005 * s * gauss(r.s!, 1.8, 0.1) * Math.sin(r.s! * 95 + 2 * Math.sin(a * 2 + seed)) + 0.002 * s * fold(a, r.s! * 5, seed),
    });
    g.smooth(m0);
    // foot: rings march from heel to toe
    const m1 = g.mark();
    const foot = rig.id['foot' + sd], toe = rig.id['toe' + sd], ank = rig.restPos[foot];
    const fwd = new Vector3(0, 1, 0).applyQuaternion(rig.restQ[toe]), up = new Vector3(0, 1, 0);
    const q = basis(fwd, up);
    const side = new Vector3().crossVectors(fwd, up);
    const zs = W.courier
      ? [-.072, -.066, -.054, -.035, -.01, .024, .048, .066, .079, .093, .11, .124, .142, .16, .184, .199, .206, .209]
      : [-0.072, -0.064, -0.045, -0.01, 0.035, 0.08, 0.12, 0.155, 0.185, 0.202, 0.209];
    const hw = (z: number) => spl([[-0.072, 0.012], [-0.062, 0.03], [-0.04, 0.038], [0, 0.041], [0.05, 0.044], [0.1, 0.05], [0.14, 0.049], [0.18, 0.04], [0.202, 0.024], [0.209, 0.008]], z);
    const th = (z: number) => spl([[-0.072, 0.04], [-0.06, 0.075], [-0.04, 0.1], [0, 0.105], [0.04, 0.082], [0.09, 0.06], [0.14, 0.05], [0.18, 0.042], [0.202, 0.032], [0.209, 0.018]], z);
    const soleT = (z: number) => lerp(o.sole + .008, o.sole - .006, ss(-.005, .045, z)) + (W.courier ? .009 : 0);
    const at = (z: number, y: number) => new Vector3(ank.x, 0, ank.z).addScaledVector(fwd, z * s).addScaledVector(side, -0.004 * sx * s).setY(y);
    const skinFoot = (z: number, sk: Skin) => { const t = ss(0.095, 0.15, z); sk.add(foot, 1 - t).add(toe, t); };
    const upper: Ring[] = zs.map((z) => {
      const bot = soleT(z) * s - 0.004, tp = soleT(z) * s + th(z) * s, cy = bot + 0.42 * (tp - bot);
      return { c: at(z, cy), q, rx: hw(z) * s * (W.courier ? 1.15 : 1), rz: tp - cy, rzb: cy - bot, n: 2.5, v: z * s, s: z };
    });
    if (o.bare) { bareFoot(g, B, sd, at, q, (z, sk) => skinFoot(z, sk)); continue; }
    if (slip) slipper(g, B, upper, (z, sk) => skinFoot(z, sk), o.col);
    else g.tube(upper, Math.round(14 * B.q), {
      mat: o.polished ? MAT.polish : MAT.leather, uScale: W.courier ? 1.69 : 1, skin: (r, _i, _a, _p, sk) => skinFoot(r.s!, sk), cap0: true, cap1: true,
      col: (r, _i, a, c) => {
        const toe = ss(.15, .19, r.s!) * ss(.2, .8, Math.cos(a));
        const worn = W.courier ? .16 * Math.cos(7*a + seed) * gauss(r.s!, .146, .056) : 0;
        const k = 1 - .25 * toe + worn;
        c[0] = o.col[0] * k; c[1] = o.col[1] * k; c[2] = o.col[2] * k;
      },
      // Double stitching across the toe cap, in the same thread as the cuffs.
      uv1: W.courier ? (_p, out, r, a) => {
        out[0] = Math.max(.86, Math.min(4.8, 2.8 + 54 * (r.s! - .115 - .009 * Math.cos(a))));
        out[1] = 160 + a * 24 / (2 * Math.PI);
      } : undefined,
      disp: (r, _i, a) => {
        const short = .0025 * gauss(r.s!, .1, .03) * Math.sin(a * 5 + seed);
        const flex = W.courier ? .0031 * Math.sin(212 * r.s! + .58 * Math.sin(3 * a + seed)) * gauss(r.s!, .083, .035) : 0;
        return s * (short + flex) * ss(0, .6, Math.cos(a));
      },
    });
    g.smooth(m1);
    const m2 = g.mark();
    const soleR: Ring[] = zs.map((z) => {
      const h = soleT(z) * s, lift = 0.012 * s * ss(0.15, 0.21, z);
      return { c: at(z, h / 2 + lift / 2), q, rx: (hw(z) * (W.courier ? 1.15 : 1) + 0.0045) * s, rz: h / 2 - lift / 2, n: 7, v: z * s, s: z };
    });
    const sole = o.soleCol ?? [.02, .018, .016];
    g.tube(soleR, Math.round(14 * B.q), { mat: MAT.sole, skin: (r, _i, _a, _p, sk) => skinFoot(r.s!, sk),
      // Reserve positive coordinates outside the sword, stitching and
      // brocade. The sign of the arch follows the foot it belongs to.
      uv1: W.courier ? (p, out, r) => {
        const across = (p.x - r.c.x) * side.x + (p.z - r.c.z) * side.z;
        out[0] = 1 + .75 * sx * across / (.062 * s);
        out[1] = 4 + (r.s! - .067) / .153;
      } : undefined,
      col: W.courier ? (_r, _i, a, c) => {
        // An umber welt, with dark rubber tread below it.
        const welt = ss(-.06, .36, Math.cos(a));
        c[0] = sole[0] + .068 * welt; c[1] = sole[1] + .029 * welt; c[2] = sole[2] + .011 * welt;
      } : flat(sole), cap0: true, cap1: true });
    g.smooth(m2);
    if (W.courier) {
      // A separate strip of vegetable-tanned hide rolls over the rubber
      // edge. Both the strip and its outseam travel on the toe hinge.
      const lip = g.mark();
      const welt: Ring[] = zs.map(z => ({
        c: at(z, (soleT(z) - .001) * s), q, rx: (hw(z) * 1.15 + .0068) * s,
        rz: .0041 * s, n: 5, v: z * s, s: z,
      }));
      g.tube(welt, B.q < .9 ? 8 : 12, {
        mat: MAT.leather, cap0: true, cap1: true,
        skin: (r, _i, _a, _p, sk) => skinFoot(r.s!, sk),
        uv1: (_p, out, r, a) => { out[0] = 2 + .2 * Math.cos(a); out[1] = 119 * r.s!; },
        col: (r, _i, a, c) => {
          const rub = (.8 + .19 * Math.sin(201 * r.s! + seed + a)) * (.75 + .38 * Math.cos(a));
          c[0] = .18 * rub; c[1] = .089 * rub; c[2] = .043 * rub;
        },
      });
      g.smooth(lip);
    }
  }
}

// ---------------------------------------------------------------- coat

/** Belt line, the height the coat is tied at. */
export const beltY = (B: Body) => B.waistY - 0.02 * B.s;

/** The coat's shoulder is a quarter of an ellipse over the arm: it begins so far below the joint and ends so far above it (shares of the sleeve's radius) */
const LOW = 0.95, HIGH = 1.32;
/** The coat body's cut at height y: trunk plus ease, squared off at the shoulder. `round`: the shoulder goes over the joint and down round the
 *  arm, and the sleeve comes out from under it, as in every coat but the courier's */
export function coatRing(B: Body, y: number, extra = 0, round = 0): Ring {
  const M = B.rig.m, s = B.s, yb = beltY(B);
  const armpit = M.hipsY + 0.9 * (M.shY - M.hipsY), shTop = M.shY + 0.03 * s, neckTop = M.neckY + 0.03 * s;
  const yy = Math.min(y, shTop), t = B.torso(yy);
  const e = spl([[yb - 0.05 * s, 0.012], [yb, 0.012], [yb + 0.08 * s, 0.034], [B.chestY, 0.026], [armpit, 0.022]], yy) * s + extra;
  let w = t.w + e, f = t.f + e, b = t.b + e, n = t.n, cz = t.cz;
  const k = ss(armpit - 0.03 * s, shTop, yy);
  // the shoulder itself is the sleeve's rounded head, so the body stops short of it and is not squared off
  w = lerp(w, M.sw + 0.016 * s + extra, k); n = lerp(n, 2.5, k);
  // (lower down it goes in under the sleeve. Only the ring's sides reach out: a wider ring would change the chest and the shoulder blades too, and make a ledge there)
  let wing = 0;
  if (round) {
    // (broad shoulders begin to fall further in, or their line would lie flat)
    w -= (0.012 * s + 0.75 * Math.max(0, M.sw - 0.165 * s)) * k; const d = yy - M.shY, arm = B.limbRadius('arm', 0) + 0.011 * s, low = LOW * arm, high = HIGH * arm + 0.5 * Math.max(0, 0.18 * s - M.sw);
    wing = Math.max(0, M.sw + arm * Math.sqrt(Math.max(0, 1 - (Math.max(0, d + low) / high) ** 2)) + extra - w) * ss(-0.15 * s, 0.01 * s, d);
  }
  if (!round) w -= 0.014 * s * k;
  if (y > shTop) {
    // (it falls evenly from the neck and a little faster towards the arm)
    const u = Math.pow(clamp((y - shTop) / (neckTop - shTop), 0, 1), round ? 1 : 0.95);
    w = lerp(w, 0.078 * s + extra, u); f = lerp(f, 0.07 * s + extra, u); b = lerp(b, 0.074 * s + extra, u); n = lerp(n, 2, u); cz = lerp(cz, -0.02 * s, u); wing *= 1 - u;
  }
  return { c: new Vector3(0, y, cz), q: ID_Q, wing, rx: w, rz: f, rzb: b, n, v: y, s: y };
}

/** The middle of the seam: high at the nape and low under the chin (TILT), so that the shoulders rise to the neck and little of it
 * stands bare, and the jaw is still free as the head turns.
 * A scarf still wraps around the full standing collar underneath it. */
export function neckLine(W: Wardrobe): number {
  return W.B.rig.m.neckY + (W.courier ? -0.035 : W.out.scarf ? 0.03 : 0.002) * W.B.s;
}
/** how far a collar leans forward (radians), and how close it stands to the neck */
const TILT = 0.24, SNUG = 0.93, X = new Vector3(1, 0, 0);

/** the collar's inside at the seam (m): half its width, and how far behind the body's middle it stands. The neck in it is head.ts's own; a finished head's is as wide, a few millimetres more or less */
const throat = ({ p, rig, s }: Body): { half: number; back: number } => { const k = rig.m.hk, neck = (0.053 - 0.006 * p.sex + 0.004 * p.build + 0.003 * p.muscle) * k; return { half: neck + 0.008 * s, back: neck + 0.022 * k + 0.005 * s }; };

export function dressRing(W: Wardrobe, y: number, extra = 0): Ring {
  const { B } = W, s = B.s, sh = B.rig.m.shY + 0.03 * s;
  if (y <= sh || W.out.scarf || W.courier) return coatRing(B, y, extra, W.courier ? 0 : 1);
  const top = B.rig.m.neckY + 0.03 * s;
  const ring = coatRing(B, lerp(sh, top, Math.min(1, (y - sh) / (neckLine(W) - sh))), extra, 1);
  const up = ss(sh, neckLine(W), y), snug = lerp(1, SNUG, up);
  // (up at the seam it goes round the neck that stands in it, and not round a man's of 1.75 m: closest at the sides and behind, with a little room in front for the chin)
  const near = throat(B), at = lerp(0, 1, up); ring.c.y = y; ring.rx = lerp(ring.rx * snug, near.half + extra, at); ring.rz *= snug; ring.rzb = lerp(ring.rzb! * snug, near.back + ring.c.z + extra, at);
  ring.q = new Quaternion().setFromAxisAngle(X, TILT * up);
  ring.s = ring.v = y;
  return ring;
}

/** Place a seam by its distance across the chest. A constant angle
 * makes the placket kink where the circular collar meets the shoulder. */
export function overlap(r: Ring, t: number, scale: number, across = 0): number {
  const x = (0.045 - 0.117 * t + 0.012 * Math.sin(Math.PI * t)) * scale + across;
  const ratio = clamp(x / r.rx, -0.96, 0.96);
  return Math.asin(Math.sign(ratio) * Math.pow(Math.abs(ratio), (r.n ?? 2) * 0.5));
}

/** Seat a fastening on the cut edge itself. Follow the raised middle of
 * the fold, including the cloth's lean over the round of the chest. */
export function fastening(W: Wardrobe, t: number) {
  if (!W.placket) return null;
  const { base, stations } = W.placket;
  let i = 0;
  while (i + 2 < stations.length && stations[i + 1] < t) i++;
  const f = (t - stations[i]) / (stations[i + 1] - stations[i]);
  const point = (k: number) => new Vector3().fromArray(W.gear.pos, (base + i * 4 + k) * 3);
  const a = point(1), b = point(2), c = point(5), d = point(6);
  const up = a.clone().add(b).sub(c).sub(d);
  const p = a.lerp(c, f), q = b.lerp(d, f);
  const across = q.clone().sub(p).normalize();
  const out = across.clone().cross(up).normalize();
  return { at: p.lerp(q, .5), across, up: up.crossVectors(out, across), out };
}

export function coatUpper(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, s = B.s, c = W.out.coat, yb = beltY(B);
  const m0 = g.mark();
  const shTop = M.shY + 0.03 * s, neckTop = neckLine(W);
  const ys: number[] = [];
  const n1 = Math.round(16 * B.q), n2 = W.courier ? 3 : Math.round((B.q < 0.9 ? 4 : 7) * B.q);
  for (let i = 0; i <= n1; i++) ys.push(lerp(yb - 0.05 * s, shTop, i / n1));
  for (let i = 1; i <= n2; i++) ys.push(lerp(shTop, neckTop, i / n2));
  // (the round of the shoulder needs its rings where it bends; the ordinary ones beside them go, so that nobody has more triangles for it)
  if (!W.courier && B.q >= 0.25) { const bend = (B.q < 0.9 ? [-0.03, 0.004, 0.021] : [-0.04, -0.008, 0.013, 0.024]).map((d) => M.shY + d * s); for (let i = ys.length - 2; i > 0; i--) if (ys[i] > M.shY - 0.07 * s && ys[i] < shTop - 1e-6) ys.splice(i, 1); ys.push(...bend); ys.sort((a, b) => a - b); }
  const rings = ys.map((y) => dressRing(W, y, W.courier ? -.022 * s * ss(shTop, neckTop, y) : 0));
  // a stand collar with a turned edge
  const band = (dy: number, dr: number) => {
    const r = dressRing(W, neckTop, dr * s);
    r.c.y = r.s = r.v = neckTop + dy * s;
    return r;
  };
  if (!W.courier) { const up = c.collar ?? 0; rings.push(band(0.012 + up, 0.004), band(0.014 + up, -0.002), band(-0.01, -0.043)); }
  W.coat = { base: g.verts, nu: Math.round(34 * B.q), rows: rings.length };
  // how far the cloth stands off its cut: over the belt it blouses out in pleats; down the back it hangs in two or three long folds
  const puff = (y: number, a: number): number => {
    const blouse = gauss(y, yb + 0.07 * s, 0.05 * s);
    const pleat = blouse * (0.5 + 0.5 * Math.sin(a * 9 + 2 * Math.sin(y * 31)));
    const drape = ss(yb + 0.1 * s, yb + 0.25 * s, y) * ss(-0.2, -0.9, Math.cos(a)) * Math.sin(a * 5 + 1.2 * Math.sin(y * 9));
    return ((0.003 + 0.007 * blouse) * s * fold(a * 2.2, y * 9, 5) + 0.009 * s * pleat + 0.005 * s * drape) * ss(shTop + 0.01, shTop - 0.06, y);
  };
  // Keep one length of cloth through the shoulder. Pulling in its weave
  // by the full change in girth sheared the print across the collarbone.
  const chest = rings[Math.round(n1 * .65)];
  g.tube(rings, Math.round(34 * B.q), {
    sideSeam: W.resident, turns: W.resident ? Math.PI * (chest.rx + chest.rz) : undefined,
    mat: MAT.cloth, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o),
    col: (r, i, a, o) => {
      const under = ss(shTop - 0.10, shTop + 0.02, r.s!) * ss(0.85, 1, Math.abs(Math.sin(a)));
      const col = !W.out.scarf && i === rings.length - 2 ? c.trim : c.col;
      const k = (1 - 0.39 * under) * (i === rings.length - 1 ? 0.19 : 0.915 + 0.085 * Math.cos(a * 4));
      const throat = ss(shTop, neckTop, r.s!) * ss(0.15, 0.9, Math.cos(a));
      const shadow = !W.out.scarf && !W.courier ? 1 - 0.49 * throat : 1;
      o[0] = col[0] * k * shadow; o[1] = col[1] * k * shadow; o[2] = col[2] * k * shadow; if (!W.courier && i === rings.length - 1) o[3] = 0.3; // (inside the collar)
    },
    disp: (r, _i, a) => puff(r.s!, a),
  });
  g.smooth(m0);
  if (B.q >= 0.6 && !W.out.scarf) {
    // Stand collar with a turned welt, piped rim and shaded lining. It meets
    // the neck below the chin, even in profile when the head turns away.
    const start = g.mark(), n = Math.round(B.q * 36);
    const rows = [[-0.006, 0.008, 0.4], [0.003, 0.007, 0.84], [0.016, 0.007, 0.94], [0.019, 0.006, 1],
      [0.0205, 0.005, 1], [0.0215, 0.003, 1], [0.021, -0.001, 0.54], [0.016, -0.01, 0.38], [-0.017, -0.032, 0.17]];
    const up = c.collar ?? 0, collar = rows.map(([dy, dr], i) => band(dy + (i > 0 && i < 8 ? up : 0), dr));
    g.tube(collar, n, { mat: MAT.cloth, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o),
      col: (_r, i, _a, o) => {
        const col = i === 4 || i === 5 ? c.trim : c.col;
        for (let k = 0; k < 3; k++) o[k] = col[k] * rows[i][2];
        o[3] = i < 6 ? 1 : 0.32;
      } });
    g.smooth(start);
    for (let i = 0; i < 4; i++) for (let j = 0; j <= n; j++) {
      const v = start.v + i * (n + 1) + j;
      g.uv1[2 * v] = 2 + (rows[i][0] - 0.012) * 45;
      g.uv1[2 * v + 1] = j * 76 / n;
    }
  }
  // (an apron's bib lies where the front edge would show)
  if (W.out.apron) return;
  // the front edge: left side laps over the right, trimmed in red. It lies on the cloth, pleats and all: on the highest
  // of what is under it, so that no fold comes through it
  const m1 = g.mark(), nt = Math.round(18 * B.q), wd = 0.015 * s, p = new Vector3(), sk = new Skin();
  const base = g.verts;
  const y0 = neckTop - 0.003 * s, y1 = yb + (W.out.sword && c.sash ? 0.027 : -0.02) * s;
  // A straight chord from collar to chest cut across the shoulder fold on
  // coarse coats. Keep a station at the crest, including on a phone.
  const samples = stations(0, 1, nt);
  if (B.q >= 0.25) samples.push((y0 - shTop) / (y0 - y1));
  samples.sort((a, b) => a - b);
  W.placket = { base, stations: samples };
  for (const t of samples) {
    const y = lerp(y0, y1, t), ring = dressRing(W, y);
    const angle = (k: number) => W.out.sword ? lerp(0.62, -0.5, Math.pow(t, 0.75)) + k * wd / Math.hypot(ring.rx, ring.rz) : overlap(ring, t, s, k * wd);
    let under = 0;
    for (let k = -1.5; k <= 1.5; k += 0.5) for (const dy of [-0.012, 0, 0.012]) under = Math.max(under, puff(y + dy * s, angle(k)));
    for (const [k, lift] of [[-1.25, 0.0005], [-1, 0.0035], [1, 0.0035], [1.25, 0.0005]] as const) {
      const a = angle(k);
      g.ringPoint(ring, a, (lift + 0.0025) * s + (Math.abs(k) > 1 ? Math.max(0, puff(y, a)) : under), p);
      sk.clear(); B.torsoSkin(p, sk);
      const tone = Math.abs(k) > 1 ? 0.05 : 0.89;
      g.vert(p, sk, k * wd, y, MAT.cloth, [c.trim[0], c.trim[1], c.trim[2], tone], 3 + k * 0.74, y * 162);
    }
  }
  for (let i = 0; i < samples.length - 1; i++) for (let j = 0; j < 3; j++) { const a = base + i * 4 + j; g.quad(a, a + 4, a + 5, a + 1); }
  g.smooth(m1);
}

export const FULL = 0.1;
/** Coat and sleeve are two pieces that run into one another at a flat angle, so with few triangles the line where they meet is a zigzag. Round it both take the
 *  middle of their light, their colour and their bones: nothing shows the line, and with the arm raised neither leaves the other. `near`: how far from the other piece (m) */
function sewn(W: Wardrobe, sleeve: { v: number; i: number }, side: 1 | -1, near = 0.024): void {
  const { gear: g, coat } = W, s = W.B.s, M = W.B.rig.m; if (!coat) return;
  const old = { pos: g.pos, nrm: g.nrm.slice(), col: g.col.slice(), si: g.si.slice(), sw: g.sw.slice() }, coatEnd = coat.base + (coat.nu + 1) * coat.rows, coatIdx = [coat.base, coatEnd] as const;
  const at = (v: number, out: Vector3): Vector3 => out.fromArray(old.pos, v * 3), here = (v: number): boolean => old.pos[v * 3] * side > M.sw - 0.09 * s && old.pos[v * 3 + 1] > M.shY - 0.2 * s;
  // Nearby triangles keep their original order. A shrinking box
  // around each query rejects those too far to replace the nearest.
  const tris = (from: number, to: number): number[] => {
    const out: number[] = [], p = g.pos;
    for (let i = 0; i < g.idx.length; i += 3) {
      const v = g.idx[i], w = g.idx[i + 1], t = g.idx[i + 2];
      if (v < from || v >= to || !(here(v) || here(w) || here(t))) continue;
      const a = 3 * v, b = 3 * w, c = 3 * t;
      out.push(i, Math.min(p[a], p[b], p[c]), Math.max(p[a], p[b], p[c]),
        Math.min(p[a + 1], p[b + 1], p[c + 1]), Math.max(p[a + 1], p[b + 1], p[c + 1]),
        Math.min(p[a + 2], p[b + 2], p[c + 2]), Math.max(p[a + 2], p[b + 2], p[c + 2]));
    }
    return out;
  };
  const T = new Triangle(), P = new Vector3(), Q = new Vector3(), bary = new Vector3(), N1 = new Vector3(), N2 = new Vector3();
  const meet = (from: number, to: number, other: readonly number[]): void => {
    for (let v = from; v < to; v++) {
      if (!here(v)) continue;
      // At 1.8 widths even a perfectly aligned pair blends by under
      // two percent, below the threshold used for an actual stitch.
      at(v, P); let d = 1.8 * near * s, hit = -1;
      for (let j = 0; j < other.length; j += 7) {
        if (P.x < other[j + 1] - d || P.x > other[j + 2] + d ||
            P.y < other[j + 3] - d || P.y > other[j + 4] + d ||
            P.z < other[j + 5] - d || P.z > other[j + 6] + d) continue;
        const i = other[j];
        at(g.idx[i], T.a); at(g.idx[i + 1], T.b); at(g.idx[i + 2], T.c);
        T.closestPointToPoint(P, Q);
        const e = Q.distanceTo(P);
        if (e < d) { d = e; hit = i; T.getBarycoord(Q, bary); }
      }
      if (hit < 0) continue;
      const c = [g.idx[hit], g.idx[hit + 1], g.idx[hit + 2]], b = [bary.x, bary.y, bary.z]; N2.set(0, 0, 0); for (let j = 0; j < 3; j++) N2.addScaledVector(Q.fromArray(old.nrm, c[j] * 3), b[j]);
      N2.normalize(); N1.fromArray(old.nrm, v * 3); /* (under the arm they face one another: there each keeps its own) */ const k = 0.5 * Math.exp(-((d / (near * s)) ** 2)) * ss(0.25, 0.7, N1.dot(N2)); if (k < 0.02) continue; g.setNormal(v, N1.lerp(N2, k).normalize());
      for (let j = 0; j < 4; j++) g.col[v * 4 + j] = lerp(old.col[v * 4 + j], b[0] * old.col[c[0] * 4 + j] + b[1] * old.col[c[1] * 4 + j] + b[2] * old.col[c[2] * 4 + j], k);
      const w = new Map<number, number>(); const add = (u: number, much: number): void => { for (let j = 0; j < 4; j++) w.set(old.si[u * 4 + j], (w.get(old.si[u * 4 + j]) ?? 0) + old.sw[u * 4 + j] * much); }; add(v, 1 - k); c.forEach((u, j) => add(u, k * b[j]));
      const four = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = four.reduce((x, y) => x + y[1], 0); for (let j = 0; j < 4; j++) { g.si[v * 4 + j] = four[j]?.[0] ?? 0; g.sw[v * 4 + j] = (four[j]?.[1] ?? 0) / sum; }
    }
  };
  const arm = tris(sleeve.v, g.verts), body = tris(...coatIdx); meet(sleeve.v, g.verts, body); meet(coatIdx[0], coatIdx[1], arm);
}
/** a sleeve's head is round from over the joint down to where it is as wide as the sleeve, and has these rings: all in shares of the upper arm */
const CROWN = -0.052, HEAD = [-0.0515, -0.045, -0.029, -0.004, 0.03, 0.066], FEW = [-0.0515, -0.04, -0.01, 0.046];
/** how much of its width a sleeve has at a place on its head */
export const headAt = (t: number): number => (t >= FULL ? 1 : Math.sqrt(Math.max(0, 1 - ((FULL - t) / (FULL - CROWN)) ** 2)));
export const sleeveHead = (B: Body, sd: Side, grow: number): Ring[] => (B.q < 0.9 ? FEW : HEAD).map((t) => { const r = B.limbRing('arm', sd, t, grow), k = headAt(t); r.rx *= k; r.rz *= k; return r; });
export function sleeves(W: Wardrobe, sides: readonly ('L' | 'R')[] = ['L', 'R']) {
  const { B, gear: g } = W, s = B.s, c = W.out.coat, end = c.sleeve;
  for (const sd of sides) {
    const m0 = g.mark(), seed = sd === 'L' ? 21 : 23;
    // (sleeves torn off at the shoulder: what is left lies close, and ends in a rolled edge)
    const grow = (t: number) => spl(end < 0.6 ? [[-0.1, -0.036], [-0.07, -0.014], [-0.03, 0.004], [0.08, 0.011], [end - 0.05, 0.009], [end, 0.013]] : [[-0.1, -0.036], [-0.07, -0.014], [-0.03, 0.004], ...(W.courier ? [[0.1, 0.013], [0.4, 0.022], [0.85, 0.027], [1.05, 0.03], [end - 0.22, 0.04], [end - 0.08, 0.034]] as const : [[0.1, 0.013], [0.4, 0.011], [0.8, 0.013], [1.05, 0.014], [1.25, 0.009], [end - 0.12, 0.01]] as const), [end, 0.012]], t) * s * (t > 0 ? lerp(1, c.wide ?? 1, Math.min(1, t / 0.2)) : 1);
    // (a short sleeve has fewer rings: closer than 25 mm in a metre `stations` drops them, all but the ends, and the turned-in cuff showed through the cloth)
    // the sleeve starts above the joint as a rounded cap: that is the shoulder
    // (a dome, whose outline goes on where the coat's shoulder ends)
    const dome = W.courier ? [] : sleeveHead(B, sd, 0.013 * s), work = !!W.out.guard && end > 1.9;
    const sts: readonly number[] = work ? ARM : [...(W.courier ? [-0.1, -0.07] : []), ...stations(W.courier ? -0.03 : FULL, end, Math.min(Math.round(14 * B.q), Math.max(2, Math.floor((end - FULL) / 0.032))))];
    const rolls = (t: number, a: number): number => breaks(t, a, seed, [[0.98, 0.14, 0.4 + 0.6 * ss(-0.4, 0.6, Math.cos(a)), 1.4], [1.76, 0.09, 0.9, 1.2], [0.3, 0.14, 0.35, 2.6]]);
    // (the ring before the last lies right above the hem: from further up the wrist's twist pulled the cloth in through it)
    const along = W.courier || work || end < 1.25 ? sts : sts.map((t, i) => (i === sts.length - 2 ? end - 0.07 : t));
    const rings = [...dome, ...along.map((t) => B.limbRing('arm', sd, t, grow(t)))];
    // the cuff turns in
    const hem = Math.min(0.006 * s, 0.4 * grow(end)); rings.push({ ...B.limbRing('arm', sd, end, hem), s: end }, { ...B.limbRing('arm', sd, end - 0.05, hem), s: end - 0.05 });
    const last = rings.length - 2;
    g.tube(rings, work ? 14 : Math.round(18 * B.q), {
      mat: MAT.cloth, cap0: true, skin: (r, _i, _a, _p, o) => B.limbSkin('arm', sd, Math.max(0, r.s!), o),
      col: (r, i, a, o) => {
        const t = r.s!, tr = i >= last - 1 || t > end - 0.035 ? c.cuffs ?? c.trim : c.cuffs && t > end - 0.13 ? c.cuffs : c.sleeves ?? c.col;
        const k = i >= last ? 0.48 : 0.92 + 0.17 * fold(a * 1.1, t * 6.5, seed) - 0.15 * gauss(t, 0.94, 0.12);
        o[0] = tr[0]; o[1] = tr[1]; o[2] = tr[2]; o[3] = Math.max(0, (k - 0.4) / 0.6);
        if (work && i < last) {
          // elbows and cuffs rubbed and dirty
          const dirt = clamp(0.5 * ss(1.55, 1.93, t) + 0.35 * gauss(t, 1, 0.12) * ss(0, -0.8, Math.cos(a)), 0, 1) * clamp(0.55 + 1.5 * fbm(a * 1.4, t * 7, seed, 2, 4), 0.1, 1);
          for (let j = 0; j < 3; j++) o[j] = lerp(o[j], DUST[j], dirt * 0.6);
          o[3] = (1 - .4 * pinched(t)) * clamp(1 + 0.75 * Math.min(0, rolls(t, a)), 0.2, 1);
        }
      },
      disp: (r, i, a) => {
        if (i >= last) return 0;
        const t = r.s!;
        if (end < 0.6) return 0.002 * s * fold(a * 1.1, t * 6.5, seed) * ss(0, 0.1, t);
        if (work) {
          const pressure = pinched(t), wrinkle = .0075 * rolls(t, a) + .004 * fold(a * 1.1, t * 5, seed);
          const free = (1 - .87 * pressure) * (1 - .88 * ss(end - .10, end, t));
          return s * ss(0, .2, t) * (free * wrinkle - .0013 * pressure);
        }
        const elbow = gauss(t, 1, 0.16), bag = gauss(t, end - 0.2, 0.16) * (W.courier ? 1 : 0.3), arm = ss(0, 0.2, t);
        // at the crook of the arm the cloth stacks in rings; below it, it hangs in a bag off the forearm
        const crook = gauss(t, 1.0, 0.13) * ss(-0.3, 0.7, Math.cos(a)) * Math.sin(t * 52 + 1.5 * Math.sin(a * 2 + seed));
        const hang = gauss(t, 1.3, 0.22) * ss(-0.2, 0.9, -Math.cos(a)) * (W.courier ? 1 : 0.35);
        // cloth hangs from the shoulder: it is pulled long and slanting down the upper arm, and gathers above the bend
        const pull = W.courier ? 0 : gauss(t, 0.5, 0.3) * (0.0032 * Math.sin(t * 13 + a * 2 + seed) + 0.0024 * Math.sin(t * 21 - a * 1.3 + seed)) + 0.005 * gauss(t, 0.84, 0.13) * Math.sin(t * 40 + 1.2 * Math.sin(a + seed));
        // (toward a slim wrist the folds run out, or they would dip under the turned-in hem)
        const calm = W.courier ? 1 : 1 - 0.75 * ss(end - 0.5, end - 0.12, t);
        return arm * calm * s * Math.min(1, (c.wide ?? 1) * 0.9 + 0.1) * ((0.004 + 0.009 * elbow + 0.009 * bag) * fold(a * 1.1, t * 6.5, seed) + 0.006 * bag * Math.sin(a * 7 + seed) * ss(end, end - 0.15, t) + (W.courier ? 0.0065 : 0.0045) * crook + 0.012 * hang + pull);
      },
    });
    g.smooth(m0);
    if (B.q >= 0.6 && end > 1.25) {
      const mark = g.mark(), n = Math.round(18 * B.q);
      const roll = [[-0.102, 0.031], [-0.091, 0.041], [-0.072, 0.044], [-0.033, 0.039], [-0.019, 0.037], [-0.008, 0.031], [0, 0.024], [0, 0.011]];
      // (the travelling coat's cuff is a thick roll; everybody else's lies on the sleeve)
      g.tube(roll.map(([t, d]) => B.limbRing('arm', sd, end + t, (W.courier ? d : 0.0115 + 0.22 * d) * s)), n, {
        mat: MAT.cloth, skin: (r, _i, _a, _p, o) => B.limbSkin('arm', sd, r.s!, o),
        col: (_r, i, _a, out) => {
          const col = c.cuffs ?? (i === 4 || i === 5 ? c.trim : c.sleeves ?? c.col);
          const k = [0.52, 0.77, 1.07, 0.72, 0.92, 0.92, 0.62, 0.42][i];
          for (let j = 0; j < 3; j++) out[j] = col[j] * k;
        },
        disp: (_r, _i, a) => (W.courier ? 0.002 : 0.0007) * s * Math.sin(6 * a + seed),
      });
      g.smooth(mark);
    }
    if (!W.courier && end >= 0.6) sewn(W, m0, sd === 'L' ? 1 : -1);
  }
}

export function bracers(W: Wardrobe) {
  const { B, gear: g } = W, s = B.s, c = W.out.bracers!;
  const a0 = W.out.coat.sleeve - 0.03;
  for (const sd of ['L', 'R'] as const) {
    const m0 = g.mark();
    const sts = [a0 - 0.02, a0, a0 + 0.012, a0 + 0.03, 1.62, 1.72, 1.82, 1.885, 1.9, 1.915, 1.9];
    const gr = [0.004, 0.0135, 0.014, 0.011, 0.0095, 0.009, 0.0085, 0.0105, 0.011, 0.008, 0.003];
    const rings = sts.map((t, i) => ({ ...B.limbRing('arm', sd, t, gr[i] * s), s: t }));
    const band = (t: number) => Math.max(gauss(t, 1.6, 0.012), gauss(t, 1.8, 0.012));
    g.tube(rings, W.courier && B.q < .9 ? 9 : Math.round(16 * B.q), {
      mat: MAT.leather, skin: (r, _i, _a, _p, o) => B.limbSkin('arm', sd, r.s!, o),
      col: (r, _i, _a, o) => { const k = 1 - 0.3 * band(r.s!); o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; },
      disp: (r) => 0.0025 * s * band(r.s!),
    });
    g.smooth(m0);
    // brass studs along the back of the forearm
    const m1 = g.mark(), p = new Vector3(), sk = new Skin(), brass: number[] = [0.78, 0.56, 0.24, 1];
    for (const t of [1.64, 1.7, 1.76]) for (const a of [-0.5, 0.5, Math.PI - 0.5, Math.PI + 0.5]) {
      const ring = B.limbRing('arm', sd, t, 0.0095 * s);
      const b0 = g.verts, r = 0.0055 * s;
      sk.clear(); B.limbSkin('arm', sd, t, sk);
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        g.ringPoint({ ...B.limbRing('arm', sd, t + (Math.sin(ang) * r) / B.rig.m.fore, 0.0095 * s) }, a + (Math.cos(ang) * r) / ring.rx, 0, p);
        g.vert(p, sk, 0, 0, MAT.metal, brass);
      }
      g.ringPoint(ring, a, 0.0045 * s, p);
      const top = g.vert(p, sk, 0, 0, MAT.metal, brass);
      for (let k = 0; k < 6; k++) g.tri(top, b0 + ((k + 1) % 6), b0 + k);
    }
    g.smooth(m1);
  }
}

export function sashBelt(W: Wardrobe) {
  const { B, gear: g } = W, s = B.s, c = W.out.coat, yb = beltY(B);
  if (c.sash) {
    const m0 = g.mark(), col = c.sash;
    const ys = [-0.045, -0.06, -0.064, -0.05, -0.03, -0.01, 0.012, 0.034, 0.052, 0.064, 0.062, 0.045];
    const ex = [0.004, 0.012, 0.02, 0.023, 0.022, 0.024, 0.022, 0.023, 0.022, 0.016, 0.008, 0.004];
    const rings = ys.map((dy, i) => ({ ...coatRing(B, yb + dy * s, ex[i] * s - 0.004 * s), s: dy }));
    g.tube(rings, Math.round(36 * B.q), {
      mat: MAT.cloth, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: flat(col),
      disp: (r, i, a) => i < 2 || i > 9 ? 0 : 0.004 * s * Math.sin(r.s! * 190 + 1.5 * Math.sin(a * 3)) + 0.002 * s * fold(a * 3, r.s! * 30, 9),
    });
    g.smooth(m0);
    // the knot and two short tails at the left hip
    const m1 = g.mark(), kp = new Vector3();
    g.ringPoint(coatRing(B, yb - 0.005 * s, 0.03 * s), 0.95, 0, kp);
    const out = kp.clone().setY(0).normalize();
    const kq = basis(new Vector3(0, -1, 0), out);
    const knot: Ring[] = [[-0.03, 0.012], [-0.022, 0.026], [0, 0.034], [0.022, 0.027], [0.032, 0.012]].map(([t, r]) => ({ c: kp.clone().addScaledVector(new Vector3(0, -1, 0), t * s), q: kq, rx: r * s, rz: r * 0.75 * s, v: t }));
    g.tube(knot, 10, { mat: MAT.cloth, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: flat(col), cap0: true, cap1: true, disp: (_r, _i, a) => 0.003 * s * Math.sin(a * 4) });
    for (const [dx, len] of [[-0.012, 0.2], [0.014, 0.15]] as const) {
      const tail: Ring[] = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, y = -0.02 - len * t;
        tail.push({ c: kp.clone().addScaledVector(out, (0.004 + 0.012 * t) * s).add(new Vector3(-out.z, 0, out.x).multiplyScalar(dx * s * (1 + 2 * t))).add(new Vector3(0, y * s, 0)), q: kq, rx: (0.02 + 0.012 * t) * s, rz: 0.0045 * s, n: 3, v: -y });
      }
      g.tube(tail, 8, { mat: MAT.cloth, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: flat(col), cap1: true, disp: (r, _i, a) => 0.003 * s * Math.sin(a * 3 + r.v * 30) });
    }
    g.smooth(m1);
  }
  if (c.belt) {
    const m0 = g.mark(), col = c.belt;
    const ys = [-0.019, -0.021, -0.018, 0.018, 0.021, 0.019], ex = [0.021, 0.027, 0.0295, 0.0295, 0.027, 0.021];
    const rings = ys.map((dy, i) => ({ ...coatRing(B, yb + (dy - 0.004) * s, ex[i] * s), s: dy }));
    g.tube(rings, Math.round(36 * B.q), { mat: MAT.leather, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: flat(col) });
    g.smooth(m0);
    // buckle: a brass frame at the front
    const m1 = g.mark(), bp = new Vector3();
    const ring = coatRing(B, yb - 0.004 * s, 0.031 * s);
    g.ringPoint(ring, 0, 0, bp);
    const bq = basis(new Vector3(0, 0, 1), new Vector3(0, 1, 0));
    const br: Ring[] = [[-0.002, 0.024, 0.026], [0.004, 0.03, 0.03], [0.007, 0.028, 0.028], [0.0075, 0.017, 0.017]].map(([z, rx, rz]) => ({ c: bp.clone().add(new Vector3(0, 0, z * s)), q: bq, rx: rx * s, rz: rz * s, n: 6, v: z }));
    g.tube(br, 12, { mat: MAT.metal, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: flat([0.78, 0.56, 0.24]), cap1: true });
    g.smooth(m1);
    // a pouch on the left back hip
    const m2 = g.mark(), pp = new Vector3();
    g.ringPoint(coatRing(B, yb - 0.07 * s, 0.03 * s), 2.2, 0, pp);
    const po = pp.clone().setY(0).normalize(), pq = basis(new Vector3(0, -1, 0), po);
    const pr: Ring[] = [[-0.06, 0.03, 0.012], [-0.05, 0.042, 0.022], [-0.01, 0.046, 0.028], [0.035, 0.046, 0.03], [0.055, 0.04, 0.024], [0.062, 0.02, 0.01]]
      .map(([t, rx, rz]) => ({ c: pp.clone().add(new Vector3(0, -t * s, 0)).addScaledVector(po, 0.006 * s), q: pq, rx: rx * s, rz: rz * s, rzb: 0.006 * s, n: 4, v: t }));
    g.tube(pr, 12, { mat: MAT.leather, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: flat([col[0] * 0.8, col[1] * 0.8, col[2] * 0.8]), cap0: true, cap1: true });
    g.smooth(m2);
    if (c.meter) meterAndKeys(W);
  }
}

/** What she sells is light by the hour: the meter by her left hand, the keys to the boxes by her right. */
function meterAndKeys(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), skin = (_r: Ring, _i: number, _a: number, p: Vector3, o: Parameters<Body['torsoSkin']>[1]) => B.torsoSkin(p, o), m = g.mark();
  const at = (a: number, down: number, off: number) => { const p = new Vector3(); g.ringPoint(coatRing(B, yb - 0.02 * s, off * s), a, 0, p); const out = p.clone().setY(0).normalize(); return { p: p.setY(yb - down * s), out }; };
  /** a flat thing facing outwards: half as wide, half as high, from there outwards */
  const plate = (p: Vector3, out: Vector3, w: number, h: number, from: number, to: number, n: number, seg: number, mat: number, col: RGB) => {
    const q = basis(out, new Vector3(0, 1, 0)), r = ([[from, 0.94], [from + 0.002, 1], [to - 0.002, 1], [to, 0.94]] as const).map(([z, k]) => ({ c: p.clone().addScaledVector(out, z * s), q, rx: w * k * s, rz: h * k * s, n, v: z }));
    g.tube(r, seg, { mat, skin, col: flat(col), cap0: true, cap1: true });
  };
  const brass: RGB = [0.62, 0.43, 0.18], box = at(0.62, 0.075, 0.03);
  plate(box.p.clone().setY(yb - 0.024 * s), box.out, 0.011, 0.03, 0, 0.006, 6, 12, MAT.leather, [0.03, 0.02, 0.014]);
  plate(box.p, box.out, 0.029, 0.04, 0, 0.026, 7, 16, MAT.metal, [0.085, 0.075, 0.06]);
  const dial = box.p.clone().setY(box.p.y + 0.009 * s); plate(dial, box.out, 0.022, 0.022, 0.026, 0.031, 2, 16, MAT.metal, brass); plate(dial, box.out, 0.0175, 0.0175, 0.03, 0.0325, 2, 16, MAT.cloth, [0.78, 0.7, 0.52]);
  plate(dial.clone().setY(dial.y + 0.006 * s), box.out, 0.0014, 0.008, 0.032, 0.0342, 4, 6, MAT.cloth, [0.35, 0.03, 0.02]);
  const keys = at(-0.66, 0.036, 0.034), side = new Vector3(0, 1, 0).cross(keys.out);
  const loop: Ring[] = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2, c = keys.p.clone().addScaledVector(side, Math.sin(a) * 0.022 * s).add(new Vector3(0, Math.cos(a) * 0.022 * s, 0)), way = side.clone().multiplyScalar(Math.cos(a)).add(new Vector3(0, -Math.sin(a), 0)); return { c, q: basis(way, keys.out), rx: 0.0024 * s, rz: 0.0024 * s, v: i }; });
  g.tube(loop, 6, { mat: MAT.metal, skin, col: flat(brass) });
  for (const [i, long] of [0.026, 0.034, 0.022].entries()) {
    const c = keys.p.clone().addScaledVector(side, (i - 1) * 0.013 * s).add(new Vector3(0, (-0.02 - long) * s, 0)), z = 0.002 + i * 0.003, col: RGB = i === 1 ? brass : [0.3, 0.29, 0.27];
    plate(c, keys.out, 0.003, long, z, z + 0.004, 5, 8, MAT.metal, col); plate(c.clone().add(new Vector3(0, long * s, 0)), keys.out, 0.0085, 0.0085, z, z + 0.004, 2, 10, MAT.metal, col); plate(c.clone().addScaledVector(side, 0.005 * s).add(new Vector3(0, (0.006 - long) * s, 0)), keys.out, 0.006, 0.005, z, z + 0.004, 6, 8, MAT.metal, col);
  }
  g.smooth(m);
}

/** The coat below the belt: simulated, open at the front, left over right. */
/** how far from the body the arms have to hang (radians) so that the hands are beside a jacket and not in its cloth */
export function besideJacket(B: Body, c: Outfit['coat']): number {
  const M = B.rig.m, half = coatRing(B, M.hipY - 0.02 * B.s, 0.004 * B.s).rx + 0.4 * c.flare * B.s;
  return clamp((half + 0.05 * B.s - M.sw) / (0.36 * M.H) - 0.045, 0, 0.2);
}

export function skirt(W: Wardrobe) {
  const { B, sim, cloth } = W, M = B.rig.m, s = B.s, c = W.out.coat, yb = beltY(B);
  const hero = B.q > 0.8;
  const cols = hero || c.silk ? 24 : 14, rows = c.silk ? 10 : hero ? 8 : 6;
  const yTop = yb - 0.035 * s, yHem = c.hem * s, hipMax = M.hipY - 0.02 * s;
  const a0 = -0.34, a1 = Math.PI * 2 + (c.silk ? 0.75 : 0.2), jacket = !W.courier && c.hem >= 0.55;
  const rest = new Float32Array(cols * rows * 3), p = new Vector3(), g = new Geo();
  const ringAt = (y: number): Ring => {
    if (y >= hipMax) return coatRing(B, y, 0.004 * s);
    const r = coatRing(B, hipMax, 0.004 * s), k = Math.pow((hipMax - y) / (hipMax - yHem), c.silk ? 1.45 : 0.9) * c.flare * s;
    // (a jacket that ends by the hands falls straight at the sides, or the hands hang in it)
    return { ...r, c: new Vector3(0, y, r.c.z - 0.01 * s * (k / (c.flare * s || 1))), rx: r.rx + k * (jacket ? 0.4 : 1), rz: r.rz + k * 0.95, rzb: r.rzb! + k * 1.05, n: lerp(r.n!, 2, 0.7) };
  };
  for (let r = 0; r < rows; r++) {
    const y = lerp(yTop, yHem, Math.pow(r / (rows - 1), 0.92)), ring = ringAt(y);
    for (let cI = 0; cI < cols; cI++) {
      // The front wrap opens below the thigh. Keep the cloth anchored to
      // the existing belt and leg simulation even when the legs cross.
      const open = W.courier ? 0.744 * ss(0.17, 1, r / (rows - 1)) : 0;
      const t = cI / (cols - 1), a = lerp(a0 + open, a1 - open * 1.11, t);
      // the under edge tucks in behind the over edge
      const tuck = -0.016 * s * ss(0.86, 0.97, t) + 0.008 * s * ss(0.14, 0.02, t);
      g.ringPoint(ring, a, tuck, p);
      rest.set([p.x, p.y, p.z], (r * cols + cI) * 3);
    }
  }
  const depth = Array.from({ length: rows }, (_v, r) => yTop - lerp(yTop, yHem, Math.pow(r / (rows - 1), 0.92)));
  const spec: PatchSpec = {
    name: 'skirt', cols, rows, rest, bone: B.rig.id.hips,
    // By how far below the belt a row is, not by its number: the first hand's width goes with the pelvis, and a
    // short jacket's hem is no freer than the same place on a long coat.
    hold: depth.map((d) => Math.min(1, 0.028 + 0.38 * Math.exp(-(d / s - 0.08) / 0.075))),
    reach: depth.map((d) => d * (0.4 + 0.65 * ss(0, 0.3 * s, d))),
    hang: depth.map((d) => ss(0.05 * s, 0.4 * s, d)), skin: 0.012 * s, collide: 1, drag: 2.2,
    ride: (['L', 'R'] as const).map((sd) => {
      const id = B.rig.id, at = B.rig.restPos[id['thigh' + sd]], sgn = Math.sign(at.x) || 1, w = new Float32Array(cols * rows);
      for (let i = 0; i < cols * rows; i++) w[i] = ss(-0.02 * s, 0.06 * s, rest[i * 3] * sgn) * ss(at.y + 0.04 * s, at.y - 0.08 * s, rest[i * 3 + 1]);
      return { bone: id['thigh' + sd], w, at: at.clone(), end: B.rig.restPos[id['shin' + sd]].y };
    }),
  };
  if (c.silk && yHem < B.rig.restPos[B.rig.id.shinL].y - 0.15 * s) {
    const { id } = B.rig, t = (cI: number): number => cI / (cols - 1), thigh = Math.max(0.092 * s, B.limbRadius('leg', 0.5) + 0.02 * s) + 0.012 * s;
    spec.lap = { legs: (['L', 'R'] as const).map((sd) => [id[`thigh${sd}`], id[`shin${sd}`], id[`foot${sd}`]] as const), thick: [thigh - 0.004 * s, 0.08 * s, 0.066 * s], a: Float32Array.from({ length: cols }, (_, i) => lerp(a0, a1, t(i))), down: depth,
      in: Float32Array.from({ length: cols }, (_, i) => 0.012 * s * ss(0.86, 0.97, t(i)) - 0.006 * s * ss(0.14, 0.02, t(i))), wide: 0.07 * s, s };
  }
  const patch = sim.add(spec, B.rig.restPos[spec.bone], B.rig.restQ[spec.bone]);
  const slot = cloth.reserve(cols, rows);
  const pleat = (cu: number, rv: number) => {
    const t = cu / (cols - 1), d = rv / (rows - 1);
    const A = (0.003 + (W.courier || c.silk ? 0.038 : jacket ? 0.013 : 0.026) * Math.pow(d, 1.25)) * s;
    const w = c.silk ? 0.75 * Math.sin(t * Math.PI * 2 * 11 + 0.9 * Math.sin(t * 23)) + 0.25 * Math.sin(t * Math.PI * 2 * 19 + 2) : c.pressed ? 0.45 * Math.sin(t * Math.PI * 2 * 6) : 0.62 * Math.sin(t * Math.PI * 2 * 9 + 2.2 * Math.sin(t * 17)) + 0.38 * Math.sin(t * Math.PI * 2 * 17 + 1.3 + d * 1.5);
    // (under the belt a fold only stands out, never dips in: what is under the coat there is a hair's breadth away)
    const out = ss(0.5, 0.12, d);
    // (and where one edge lies over the other there are no folds at all: one would come through the other)
    return A * (w * (1 - 0.5 * out) + 0.5 * out) * ss(0.06, 0.13, t) * ss(0.94, 0.87, t);
  };
  const ap = W.out.apron;
  const trimRow = (rows - 1) * (1 - 0.032 * s / (yTop - yHem)), trimCol = 0.028 * s / (Math.hypot(rest[3] - rest[0], rest[4] - rest[1], rest[5] - rest[2]) || 1);
  const o: SheetOpts = {
    // The travelling coat has twice the vertical samples of its simulation.
    // Omitting intermediate rows leaves the actual drape and contacts intact.
    line: c.pressed ? { rv: trimRow, cu: trimCol } : undefined,
    nu: W.courier ? (hero ? 80 : 28) : hero ? 88 : c.silk ? 58 : c.pressed ? 64 : 36, nv: W.courier ? (hero ? 14 : 10) : hero ? 26 : c.pressed && !c.silk ? 18 : 12, thick: 0.0045 * s, mat: MAT.cloth, off: pleat, embroidered: W.courier,
    cut: W.courier ? u => 0.012 + 0.27 * gauss(u, 0.5, 0.014) + 0.08 * gauss(u, 0.013, 0.047) +
      0.13 * gauss(u, 0.23, 0.014) + 0.12 * gauss(u, 0.77, 0.014) + 0.012 * Math.sin(u * 42) : undefined,
    col: (cu, rv, out) => {
      let tr = !W.courier && (rv > trimRow || cu < trimCol) ? c.trim : c.col;
      // an apron's skirt is the front of this one, to a hand above the hem
      if (ap) { const f = Math.cos(lerp(a0, a1, cu / (cols - 1))), d = rv / (rows - 1); if (f > 0.42 && d < 0.9) tr = f < 0.52 || d > 0.84 ? ap.edge : ap.col; }
      // (the wet climbs higher in some places than in others)
      const w = c.worn ? 0.85 * ss(0.5 + 0.2 * Math.sin(cu * 1.7) + 0.1 * Math.sin(cu * 4.3 + 1), 1.05, rv / (rows - 1)) : 0;
      for (let k = 0; k < 3; k++) out[k] = w ? lerp(tr[k], c.worn![k], w) : tr[k];
    },
  };
  cloth.sheet(patch, slot, o);
  W.sheets.push({ slot, patch: sim.patches.length - 1 });
}

// ---------------------------------------------------------------- scarf, hat

export function scarf(W: Wardrobe) {
  const { B, gear: g, sim, cloth } = W, M = B.rig.m, s = B.s, sc = W.out.scarf!, id = B.rig.id;
  const hero = B.q > 0.8;
  // two coils round the neck, resting on the shoulders
  for (const [k, coil] of [[0, { rx: 0.112, rz: 0.102, y: -0.008, tilt: 0.046, r: 0.05, rv: 0.038, z: -0.012 }], [1, { rx: 0.09, rz: 0.088, y: 0.03, tilt: 0.05, r: 0.04, rv: 0.03, z: -0.014 }]] as const) {
    const m0 = g.mark(), n = W.courier && !hero ? 16 : Math.round(28 * B.q), rings: Ring[] = [];
    for (let i = 0; i <= n; i++) {
      const ph = (i / n) * Math.PI * 2 + k * 0.7;
      const pt = (a: number) => {
        // Slant the returns in opposite directions so one fold vanishes
        // beneath the other at the shoulder where he tucks the end in.
        const cross = W.courier ? (k ? -.018 : .018) * Math.sin(a + .4) + (k ? .009 : .002) : 0;
        const tuck = W.courier ? .013 * Math.sin(2 * a + k) : 0;
        return new Vector3(coil.rx * Math.sin(a), coil.y - coil.tilt * Math.cos(a) + .008 * Math.sin(a * 2 + k) + cross,
          coil.z + (coil.rz + tuck) * Math.cos(a)).multiplyScalar(s).add(new Vector3(0, M.neckY, 0));
      };
      const c = pt(ph), tan = pt(ph + 0.01).sub(pt(ph - 0.01)).normalize();
      const lump = 1 + 0.12 * Math.sin(ph * 3 + k * 2) + 0.08 * Math.sin(ph * 5 + 1);
      rings.push({ c, q: basis(tan, new Vector3(0, 1, 0)), rx: coil.r * s * lump, rz: coil.rv * s * lump, v: ph * coil.rx * s, s: ph });
    }
    const pleat = (ph: number, a: number) => 4 * a + 1.51 * Math.sin(2 * ph + k) + .68 * Math.cos(4 * ph - a + k);
    g.tube(rings, W.courier ? (hero ? 18 : 8) : Math.round(14 * B.q), {
      mat: MAT.wool, uScale: W.courier ? 1.74 : 1,
      col: W.courier ? (r, _i, a, out) => {
        const ph = r.s!, w = Math.sin(pleat(ph, a)), dye = .72 + .216 * w + .092 * Math.sin(7 * ph - a + k);
        out[0] = sc.col[0] * dye; out[1] = sc.col[1] * dye * (.92 + .13 * w); out[2] = sc.col[2] * dye * 1.09;
        out[3] = .75 + .24 * w;
      } : flat(sc.col),
      uv1: W.courier ? (_p, out, r, a) => {
        out[0] = k ? 2.49 + 1.53 * Math.cos(a + .31 * Math.sin(2 * r.s! + k)) : 0;
        out[1] = (r.s! * 124) / (2 * Math.PI);
      } : undefined,
      skin: (_r, _i, _a, p, o) => { const up = ss(M.neckY + 0.02 * s, M.neckY + 0.11 * s, p.y); o.add(id.chest, 0.75 - 0.45 * up).add(id.neck, 0.25 + 0.45 * up); },
      disp: (r, _i, a) => W.courier
        ? s * (.009 * Math.sin(pleat(r.s!, a)) + .003 * Math.sin(2*a - 5*r.s! + k))
        : .006 * s * Math.sin(a * 5 + 2 * Math.sin(r.s! * 2 + k)) + .004 * s * fold(a * 2, r.s! * 3, 31 + k),
    });
    g.smooth(m0);
  }
  if (sc.tail <= 0) return;
  // the long tail down the back, from the left of the nape: bunched where it leaves the wrap, opening
  // into a wide fall with deep folds, hanging off toward the left hip
  const cols = 5, rows = hero ? 10 : 6, rest = new Float32Array(cols * rows * 3);
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1), y = M.neckY + 0.04 * s - sc.tail * s * t, tor = B.torso(Math.max(y, B.waistY - 0.1));
    const back = -(tor.b - tor.cz) - (0.026 + 0.012 * ss(0, 0.2, t) * ss(0.55, 0.2, t) + (W.courier ? .043 * ss(.76,.32,t) : 0)) * s - Math.max(0, B.waistY + 0.02 - y) * 0.4;
    // (a scarf's end, not a cape: a hand and a half wide where it hangs free)
    const wd = (W.courier ? lerp(.078, .244, ss(0, .375, t)) : lerp(0.06, 0.17, ss(0, 0.6, t))) * s;
    const cx = (W.courier ? lerp(.052, .233, Math.pow(t, .98)) : lerp(0.045, 0.13, Math.pow(t, 1.2))) * s, turn = 0.5 * t;
    for (let cI = 0; cI < cols; cI++) {
      const u = cI / (cols - 1) - 0.5;
      // gathered into an arc at the top, a slow quarter twist on the way down
      const arc = 0.026 * s * (1 - ss(0, 0.4, t)) * (1 - 4 * u * u);
      rest.set([cx + u * wd * Math.cos(turn), y - 0.02 * s * Math.abs(u) * (1 - t), back - arc - u * wd * Math.sin(turn) * 0.5 + (r === 0 ? (W.courier ? .061 : .03) * s : 0)], (r * cols + cI) * 3);
    }
  }
  const prof = (k: number[]) => Array.from({ length: rows }, (_v, r) => spl(k.map((v, i) => [i / (k.length - 1), v] as const), r / (rows - 1)));
  const spec: PatchSpec = {
    name: 'scarf', cols, rows, rest, bone: id.chest,
    hold: prof([1, 0.25, 0.07, 0.035, 0.022, 0.017, 0.014, 0.012, 0.012]), reach: prof([0, 0.03, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]).map((v) => v * s),
    hang: prof([0, 0.5, 1, 1, 1, 1, 1, 1, 1]), skin: 0.012 * s, collide: 2, drag: 3.2,
    // it hangs down the back and stays behind the shoulders: swung round a turning body, its fringe lay on a hand like red fingers
    ahead: prof(W.courier ? [1, .027, .033, .037, .055, .068, .072, .081, .085] : [1, 1, 0.16, 0.1, 0.09, 0.085, 0.08, 0.08, 0.08]).map((v) => v * s),
  };
  const patch = sim.add(spec, B.rig.restPos[spec.bone], B.rig.restQ[spec.bone]);
  const slot = cloth.reserve(cols, rows);
  cloth.sheet(patch, slot, {
    nu: hero ? 22 : 8, nv: W.courier ? (hero ? 29 : 10) : hero ? 36 : 12, thick: 0.006 * s, mat: MAT.wool, embroidered: W.courier,
    cut: W.courier ? u => 0.017 + 0.108 * u + 0.092 * gauss(u, 0.38, 0.049) + 0.014 * Math.sin(u * 48) : undefined,
    // three deep folds that wander down the length, tighter near the neck
    off: (cu, rv) => {
      const u = cu / (cols - 1), v = rv / (rows - 1);
      return s * (0.02 * Math.sin(u * 9.4 + 1.2 * Math.sin(v * 5) + 0.5) * (0.45 + 0.55 * ss(0.05, 0.4, v)) + 0.007 * Math.sin(u * 23 + v * 9));
    },
    col: (cu, rv, out) => { const k = 0.9 + 0.1 * Math.sin(cu * 2.1 + rv * 0.7); out[0] = sc.col[0] * k; out[1] = sc.col[1] * k; out[2] = sc.col[2] * k; },
    fringe: [hero ? 22 : 8, 0.085 * s, 0.008 * s],
  });
  W.sheets.push({ slot, patch: sim.patches.length - 1 });
}

/** The conical straw hat: coiled straw outside, ribs inside, a bound rim and a chin cord. */
/**
 * A hood worn up: a soft sock over the head, open at the face. Its edge is a hem a finger thick, turned in, and the cloth
 * behind it hangs in folds from the crown: an opening that is not a hoop. Rings run from the face back.
 */
export function hood(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, hk = M.hk, col = W.out.hood!, head = B.rig.id.head;
  const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2), m0 = g.mark();
  // [z, up, down, half width] in head units, from the turned-in rim to the back of the skull
  // Bring the lining back under the brow and jaw. The hood is open
  // at the face, with a dark return behind its rolled hem.
  const R = [[.012, .091, .094, .062], [.041, .098, .108, .073], [.056, .11, .116, .081], [0.07, 0.113, 0.119, 0.087], [0.086, 0.1125, 0.1185, 0.0865], [0.0925, 0.1165, 0.122, 0.09], [0.091, 0.123, 0.127, 0.096], [0.078, 0.133, 0.135, 0.106], [0.04, 0.146, 0.15, 0.12], [-0.02, 0.143, 0.16, 0.12], [-0.075, 0.13, 0.168, 0.11], [-0.118, 0.1, 0.16, 0.088], [-0.145, 0.06, 0.13, 0.055], [-0.155, 0.02, 0.05, 0.02]];
  const rings: Ring[] = R.map(([z, up, dn, w], i) => ({ c: new Vector3(0, M.headY + (0.05 + (i > 8 ? 0.012 * (i - 8) : 0)) * hk, z * hk), q, rx: w * hk, rz: up * hk, rzb: dn * hk, n: 2.2, v: (0.1 - z) * hk, s: i - 3 }));
  g.tube(rings, Math.round(34 * B.q), {
    mat: MAT.cloth, cap1: true, skin: (_r, _i, _a, _p, o) => o.one(head), // (dark inside; a line of stitching behind the hem)
    col: (r, _i, _a, o) => { const k = r.s! < 0 ? .14 : r.s! < 1.5 ? .39 : r.s === 2 ? 1.16 : r.s === 3 ? .68 : 1; o[0] = col[0] * k; o[1] = col[1] * k; o[2] = col[2] * k; },
    // the hem itself wanders by a few millimetres, as cloth with a cord in it does; behind it the folds deepen toward the back
    // (taller than wide at the hem, as a hood pulled by its own weight is)
    disp: (r, _i, a) => (r.s! < 1 ? 0 : hk * ((0.006 * fold(a * 1.3, 0.4, 47) + 0.0035 * Math.cos(2 * a)) * Math.min(1, r.s! / 2) * (r.s! < 6 ? 1 : 0.3) + (r.s! > 3 ? 0.008 * fold(a * 2.6, r.s! * 1.7, 31) : 0))),
  });
  g.smooth(m0);
}

export function hat(W: Wardrobe) {
  const { B, gear: g } = W, M = B.rig.m, h = W.out.hat!, head = B.rig.id.head, hk = M.hk;
  const start = g.verts, R = h.radius * hk, Ht = h.height * hk, apexY = M.H + M.sole + 0.07 * hk, cz = 0.004;
  const phone = W.courier && B.q < .9;
  const nu = phone ? 28 : Math.round((B.q >= 0.6 && B.q < 0.9 ? 47 : 56) * B.q);
  const nr = phone ? 6 : Math.round((B.q >= 0.6 && B.q < 0.9 ? 10 : 12) * B.q);
  const yAt = (r: number, a = 0) => {
    // A rain-warped outer edge. The ribs, plait and lining follow it.
    const wave = W.courier ? .0041 * Math.sin(3 * a + .32) + .0025 * Math.cos(5 * a - .7) : 0;
    return apexY - Ht * Math.pow(r / R, .92) - .006 * hk * ss(.8, 1, r / R) + wave * hk * ss(.43, 1, r / R);
  };
  const sk = new Skin().one(head), p = new Vector3();
  const tint = (r: number, a: number, k: number): number[] => {
    const v = (W.courier ? .64 + .061 * Math.cos(a * 11) + .092 * Math.sin(a * 8 + r * 17) + .093 * ss(.63, 1, r / R) : .86) + 0.14 * Math.sin(r * 310) * Math.sin(a * 23 + r * 40) + 0.1 * fbm(a * 3, r * 30, 1, 2, 5);
    return [h.col[0] * v * k, h.col[1] * v * k, h.col[2] * v * k * 0.95, 1];
  };
  for (const side of [1, -1]) {
    const m0 = g.mark(), drop = side > 0 ? 0 : 0.007 * hk;
    const rows = W.courier && side < 0 ? (B.q > 0.8 ? 7 : 4) : nr;
    g.grid(nu, rows, (i, j) => {
      const r = Math.max(0.004, (i / rows)) * R * (side > 0 ? 1 : 0.985), a = (j / nu) * Math.PI * 2;
      p.set(Math.sin(a) * r, yAt(r, a) - drop, Math.cos(a) * r + cz);
      // inside: darker, with radial bamboo ribs raised by a few millimetres
      const rib = side < 0 ? Math.pow(Math.abs(Math.cos(a * 8)), 24) : 0;
      p.y -= rib * 0.004 * hk;
      return g.vert(p, sk, a * 0.62 * R, r, MAT.straw, tint(r, a, side > 0 ? (W.courier ? .68 : 1) : 0.55 - 0.2 * rib));
    }, W.courier ? side > 0 : side < 0);
    g.smooth(m0);
  }
  // bound rim
  const m1 = g.mark(), rim: Ring[] = [];
  for (let i = 0; i <= nu; i++) {
    const a = (i / nu) * Math.PI * 2, c = new Vector3(Math.sin(a) * R, yAt(R, a) - 0.0035 * hk, Math.cos(a) * R + cz);
    rim.push({ c, q: basis(new Vector3(Math.cos(a), 0, -Math.sin(a)), new Vector3(0, 1, 0)), rx: 0.0065 * hk, rz: 0.0075 * hk, v: a * R });
  }
  g.tube(rim, phone ? 5 : 6, { mat: MAT.straw, skin: (_r, _i, _a, _p, o) => o.add(head, 1),
    col: W.courier ? (r, _i, a, c) => {
      const turn = Math.cos(13 * r.v / R), lit = .71 + .23 * Math.cos(a) + turn * .14;
      c[0] = h.col[0] * .55 * lit; c[1] = h.col[1] * .5 * lit; c[2] = h.col[2] * .45 * lit;
    } : flat([h.col[0] * .55, h.col[1] * .5, h.col[2] * .45]) });
  g.smooth(m1);
  // finial knot
  const m2 = g.mark();
  const kn: Ring[] = [[-0.012, 0.016], [0, 0.02], [0.012, 0.017], [0.02, 0.008]].map(([y, r]) => ({ c: new Vector3(0, apexY + y * hk, cz), q: ID_Q, rx: r * hk, rz: r * hk, v: y }));
  g.tube(kn, 10, { mat: MAT.straw, skin: (_r, _i, _a, _p, o) => o.add(head, 1), col: flat([h.col[0] * 0.6, h.col[1] * 0.55, h.col[2] * 0.5]), cap1: true, disp: (_r, _i, a) => 0.002 * Math.sin(a * 5) });
  g.smooth(m2);
  // Wear it a little back on the crown. The near edge clears the eyebrows
  // on downward looks. Keep the chin loops against the cheeks.
  if (W.courier) {
    // The crown is held together by split cane, secured under the plaited
    // rim. A few dark joins keep its outline readable against pale sky.
    const ribs = phone ? 8 : 12, along = phone ? 4 : 8;
    const cane = (u: number, r: number, ridge: number, colour: RGB) => {
      const y = yAt(r, u) + (0.0027 + ridge * .0026) * hk;
      p.set(Math.sin(u) * r, y, Math.cos(u) * r + cz);
      return g.vert(p, sk, u * r, r, MAT.leather, [...colour, 1]);
    };
    for (let j = 0; j < ribs; j++) {
      const a = j * Math.PI * 2 / ribs, from = g.mark();
      g.grid(phone ? 1 : 2, along, (i, k) => {
        const r = (.072 + .891 * i / along) * R, across = k / (phone ? 1 : 2);
        return cane(a + (across - .5) * .0085 / r, r, Math.sin(Math.PI * across), across === .5 ? [.195,.093,.032] : [.062,.029,.011]);
      }, true);
      g.smooth(from);
    }
    for (const ratio of phone ? [.93] : [.178,.883,.95]) {
      const from = g.mark();
      g.grid(nu, phone ? 1 : 2, (i, j) => {
        const mid = !phone && i === 1;
        return cane(j * Math.PI * 2 / nu, ratio * R + .004 * i, mid ? 1 : .52, mid ? [.284,.151,.048] : [.047,.023,.008]);
      }, true);
      g.smooth(from);
    }
  }
  if (h.tilt) {
    const tilt = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -h.tilt);
    const pivot = new Vector3(0, yAt(0.09 * hk), -0.01 * hk);
    for (let i = start * 3; i < g.pos.length; i += 3) {
      p.fromArray(g.pos, i).sub(pivot).applyQuaternion(tilt).add(pivot).toArray(g.pos, i);
      p.fromArray(g.nrm, i).applyQuaternion(tilt).toArray(g.nrm, i);
    }
  }
  // chin cord: from the inside of the cone, down each cheek, under the chin
  const m3 = g.mark(), cord: Ring[] = [], nC = W.courier ? (phone ? 20 : 38) : Math.round(22 * B.q);
  const hy = M.headY, pts = [new Vector3(0.088, yAt(0.09 * hk) - 0.008 - hy, -0.01), new Vector3(0.079, 0.03, 0.012), new Vector3(0.066, -0.03, 0.03), new Vector3(0.036, -0.068, 0.05), new Vector3(0, -0.074, 0.058)];
  if (W.courier) {
    pts[1].set(.076, .031, .015);
    pts[2].set(.066, -.028, .032);
    pts[3].set(.035, -.064, .049);
    pts[4].set(0, -.072, .057);
  }
  const path = (t: number) => {
    const m = t <= 0.5 ? t * 2 : (1 - t) * 2, sgn = t <= 0.5 ? 1 : -1, f = m * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i;
    const a = pts[i], b = pts[i + 1];
    return new Vector3(lerp(a.x, b.x, u) * sgn * hk, hy + lerp(a.y, b.y, u) * hk, lerp(a.z, b.z, u) * hk);
  };
  for (let i = 0; i <= nC; i++) {
    const t = i / nC, c = path(t), tan = path(Math.min(1, t + 0.02)).sub(path(Math.max(0, t - 0.02))).normalize();
    const loop = W.courier && Math.abs(Math.abs(t - .5) - .25) < .033;
    const rad = (loop ? .0047 : .0028) * hk;
    cord.push({ c, q: basis(tan, new Vector3(0, 0, 1)), rx: rad, rz: rad, v: t * .4, s: loop ? 1 : 0 });
  }
  g.tube(cord, phone ? 4 : 5, { mat: MAT.wool, skin: (_r, _i, _a, pp, o) => { const j = ss(hy - 0.02 * hk, hy - 0.06 * hk, pp.y); o.add(head, 1 - j * 0.8).add(B.rig.id.jaw, j * 0.8); },
    col: W.courier ? (r, _i, a, out) => {
      const k = .79 + .21 * Math.sin(a + r.v * 557);
      out[0] = (r.s ? .219 : .163) * k; out[1] = (r.s ? .085 : .014) * k; out[2] = (r.s ? .024 : .011) * k; out[3] = .88;
    } : flat([.3, .03, .025]) });
  g.smooth(m3);
}

// ---------------------------------------------------------------- sword

/** A flat-faced prism through sections of k points each (no smoothing across edges). */
export function prism(g: Geo, sections: Vector3[][], sk: Skin, mat: number, col: number[], capEnds = true) {
  const k = sections[0].length;
  for (let f = 0; f < k; f++) {
    const m0 = g.mark(), base = g.verts;
    for (let i = 0; i < sections.length; i++) for (const j of [f, (f + 1) % k]) g.vert(sections[i][j], sk, j === f ? 0 : 0.02, i * 0.02, mat, col);
    for (let i = 0; i < sections.length - 1; i++) { const a = base + i * 2; g.quad(a, a + 1, a + 3, a + 2); }
    g.smooth(m0);
  }
  if (capEnds) for (const [sec, flip] of [[sections[0], true], [sections[sections.length - 1], false]] as const) {
    const m0 = g.mark(), base = g.verts;
    for (const v of sec) g.vert(v, sk, 0, 0, mat, col);
    for (let j = 1; j < k - 1; j++) flip ? g.tri(base, base + j + 1, base + j) : g.tri(base, base + j, base + j + 1);
    g.smooth(m0);
  }
}

/**
 * The jian, in its own space: the grip's middle at the origin, the blade up +Y, the edges along Z.
 * Not skinned: it hangs from a socket (the hand, or the scabbard mouth).
 */
export function swordGeo(s = 1): Geo {
  const g = new Geo(), sk = new Skin().one(0);
  const steel = [0.62, 0.64, 0.67, 1], brass = [0.78, 0.56, 0.24, 1], wrap: RGB = [0.05, 0.02, 0.018];
  const y0 = SWORD.guard * s, L = SWORD.blade * s;
  // blade: a flattened diamond, six faces so each edge carries a narrow bevel that can glow
  const secs: Vector3[][] = [];
  for (const t of [0, 0.5, 0.82, 0.94, 1]) {
    const w = (t < 0.82 ? lerp(0.0175, 0.0145, t / 0.82) : lerp(0.0145, 0.0005, Math.pow((t - 0.82) / 0.18, 1.6))) * s, th = lerp(0.0036, 0.0012, t) * s, y = y0 + L * t;
    secs.push([new Vector3(0, y, w), new Vector3(th, y, w * 0.72), new Vector3(th, y, -w * 0.72), new Vector3(0, y, -w), new Vector3(-th, y, -w * 0.72), new Vector3(-th, y, w * 0.72)]);
  }
  const before = g.verts;
  prism(g, secs, sk, MAT.metal, steel, false);
  // mark the edge bevels: alpha 0 on the edge line, read by the shader for the heat glow
  for (let v = before; v < g.verts; v++) if (Math.abs(g.pos[v * 3]) < 1e-6) { g.col[v * 4 + 3] = 0; }
  // guard: a small winged block
  const gd = (y: number, wz: number, wx: number) => [new Vector3(wx, y, wz), new Vector3(wx, y, -wz), new Vector3(-wx, y, -wz), new Vector3(-wx, y, wz)];
  prism(g, [gd(y0 - 0.014 * s, 0.03 * s, 0.011 * s), gd(y0 - 0.004 * s, 0.042 * s, 0.012 * s), gd(y0 + 0.006 * s, 0.03 * s, 0.008 * s)], sk, MAT.metal, brass);
  // grip and pommel
  const m0 = g.mark(), q = new Quaternion();
  const grip: Ring[] = [];
  for (let i = 0; i <= 10; i++) { const y = lerp(-SWORD.grip / 2, y0 - 0.014, i / 10) * s; grip.push({ c: new Vector3(0, y, 0), q, rx: 0.0125 * s, rz: 0.0155 * s, v: y }); }
  g.tube(grip, 10, { mat: MAT.wool, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: flat(wrap), disp: (r, _i, a) => 0.0012 * s * Math.sin(r.v * 520 + a * 2) });
  g.smooth(m0);
  const m1 = g.mark();
  const pom: Ring[] = [[-0.115, 0.004], [-0.108, 0.016], [-0.095, 0.019], [-0.085, 0.0135]].map(([y, r]) => ({ c: new Vector3(0, y * s, 0), q, rx: r * s * 0.85, rz: r * s, v: y }));
  g.tube(pom, 10, { mat: MAT.metal, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: flat([0.78, 0.56, 0.24]), cap0: true });
  g.smooth(m1);
  return g;
}

/** Scabbard on the hip, skinned to the pelvis; mouth at the sheath socket. */
export function scabbard(W: Wardrobe, mouth: Vector3, q: Quaternion) {
  const { B, gear: g } = W, s = B.s, hips = B.rig.id.hips;
  const m0 = g.mark(), dir = new Vector3(0, 1, 0).applyQuaternion(q), L = (SWORD.blade + 0.025) * s;
  const st = [0, 0.004, 0.03, 0.034, 0.2, 0.23, 0.234, 0.5, 0.8, 0.9, 0.94, 0.985, 1];
  const fit = (t: number) => t < 0.032 || (t > 0.2 && t < 0.234) || t > 0.9;
  const rings: Ring[] = st.map((t) => {
    const k = fit(t) ? 1.12 : 1, tip = t > 0.94 ? lerp(1, 0.45, (t - 0.94) / 0.06) : 1;
    return { c: mouth.clone().addScaledVector(dir, t * L), q, rx: 0.0085 * s * k, rz: lerp(0.023, 0.019, t) * s * k * tip, n: 2.6, v: t * L, s: t };
  });
  g.tube(rings, 10, {
    mat: MAT.leather, skin: (_r, _i, _a, _p, o) => o.add(hips, 1), cap0: true, cap1: true,
    col: (r, _i, _a, o) => { const c = fit(r.s!) ? [0.78, 0.56, 0.24] : [0.06, 0.018, 0.014]; o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; },
  });
  // metal fittings read as metal
  for (let v = m0.v; v < g.verts; v++) if (g.col[v * 4] > 0.5) g.mat[v] = MAT.metal;
  g.smooth(m0);
}
