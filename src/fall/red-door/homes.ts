// What people have hung on, built on and put into the Red Door in fifty years, each thing on the one block that carries it: it falls with that block and
// comes loose when that block breaks. Rich where the player sees it (the front, and the end that looks to the Drum's gallery), plain elsewhere.
// It changes no block: what stands and what falls is asker.ts's business.
import type { Block, Stood } from '../collapse';
import type { Measured } from '../measured';

export type RGB = readonly [number, number, number];
/** as in look/towers/clothe.ts, and one of its own: a window with a room behind it */
export const PLAIN = 0, TIN = 5, CLOTH = 6, GLOW = 7, CAGE = 8, LEAF = 10, PANE = 11;
/** in the axes of the block it hangs on: middle, half sizes, a lean round the block's length (radians) */
export interface Hung { on: number; x: number; y: number; z: number; hx: number; hy: number; hz: number; lean: number; kind: number; hue: RGB; seed: number; /** it flutters down instead of falling */ light?: boolean }
export interface Skin { kind: number; hue: RGB; seed: number }

const PAINTS: readonly RGB[] = [[0.5, 0.46, 0.36], [0.46, 0.24, 0.17], [0.28, 0.4, 0.38], [0.55, 0.5, 0.42], [0.36, 0.33, 0.29], [0.52, 0.4, 0.24], [0.3, 0.35, 0.42], [0.42, 0.29, 0.25]];
const ROOMS: readonly RGB[] = [[0.42, 0.52, 0.42], [0.6, 0.42, 0.4], [0.62, 0.56, 0.42], [0.36, 0.47, 0.56], [0.56, 0.5, 0.5], [0.5, 0.3, 0.24]];
const CLOTHS: readonly RGB[] = [[0.62, 0.1, 0.08], [0.72, 0.68, 0.6], [0.16, 0.36, 0.45], [0.68, 0.46, 0.14], [0.2, 0.42, 0.28], [0.5, 0.2, 0.34], [0.8, 0.78, 0.74]];
const TINS: readonly RGB[] = [[0.33, 0.35, 0.37], [0.36, 0.17, 0.09], [0.18, 0.31, 0.3], [0.43, 0.16, 0.11], [0.24, 0.31, 0.42]];
const IRON: RGB = [0.1, 0.085, 0.08], SLAB: RGB = [0.34, 0.32, 0.3], BOX: RGB = [0.5, 0.5, 0.47], WOOD: RGB = [0.26, 0.15, 0.09], BRICK: RGB = [0.4, 0.17, 0.12], RED: RGB = [0.42, 0.05, 0.04];

/** always the same house for the same `seed` */
export function homes(d: Pick<Measured, 'pieces' | 'pc'>, what: Stood, middle: { x: number; z: number }, turn: number, seed = 7): { skins: Skin[]; hung: Hung[] } {
  let n = seed; const dice = (): number => { n = (n * 1664525 + 1013904223) >>> 0; return ((n ^ (n >>> 15)) >>> 0) / 4294967296; }, r = (a: number, b: number): number => a + (b - a) * dice(), pick = <T>(l: readonly T[]): T => l[Math.floor(dice() * l.length)]!;
  const hung: Hung[] = [], skins: Skin[] = [], c = Math.cos(turn), s = Math.sin(turn);
  const flat = (f: number, side: number): RGB => PAINTS[(f * 5 + side * 3 + ((f * 7 + side) % 3)) % PAINTS.length]!;
  what.blocks.forEach((b, i) => {
    const [, , floor, part, ...rest] = (d.pieces[d.pc[i]!] ?? '').split('.'), f = Number(floor), name = rest.join('.'), old = f < 6, dx = b.x - middle.x, dz = b.z - middle.z, u = dx * c - dz * s, v = dx * s + dz * c;
    const put = (x: number, y: number, z: number, hx: number, hy: number, hz: number, kind: number, hue: RGB, more: { lean?: number; light?: boolean; seed?: number } = {}): void => { hung.push({ on: i, x, y, z, hx, hy, hz, lean: more.lean ?? 0, kind, hue, seed: more.seed ?? dice(), ...(more.light ? { light: true } : {}) }); };
    if (Number.isNaN(f)) { skins.push({ kind: PLAIN, hue: SLAB, seed: dice() }); return; }
    const outer = part === 'n' || part === 's' || part === 'w' || part === 'e';
    // the block's own colour: outside brick below the seam and painted flats above it; inside somebody's wallpaper
    const hue: RGB = outer ? (old ? BRICK : flat(f, part === 'n' ? Math.floor((u + 12) / 8) : 5)) : part?.startsWith('floor') || part?.startsWith('st') ? SLAB : ROOMS[(f * 3 + (part ?? '').charCodeAt(0)) % ROOMS.length]!;
    skins.push({ kind: PLAIN, hue, seed: 0.13 + 0.7 * dice() });
    // `out`: which of the block's own z looks away from the house
    const q = b.q, zx = 2 * (q.x * q.z + q.w * q.y), zz = 1 - 2 * (q.x * q.x + q.y * q.y), out = zx * dx + zz * dz > 0 ? 1 : -1, face = b.hz;
    if (part === 'n') {
      // a ledge along every floor, in one line over piers and lintels
      if (name.startsWith('band')) put(0, b.hy - 0.05, out * (face + 0.09), b.hx, 0.07, 0.1, PLAIN, SLAB);
      if (name.startsWith('pier')) { pier(b, f, old, face, out, put); return; }
      if (name.startsWith('band')) { bay(b, f, old, u, face, out, put); return; }
    }
    if (part === 's' && name.startsWith('band')) { put(0, -b.hy - 1.15, -out * 0.03, b.hx, 1.17, 0.05, PANE, BOX); return; }
    if (part === 'w' || part === 'e') { end(b, f, part === 'w', face, out, put); return; }
    // what stands in the rooms, on the floor under it: seen when the front has gone
    if (part?.startsWith('floor') && f < 17) {
      const top = b.hy, w = b.hx - 0.4, front = Math.min(b.hz - 0.5, 6);
      put(r(-0.3, 0.3) * w, -b.hy - 0.16, r(-1, 1) * front * 0.6, 0.09, 0.1, 0.09, GLOW, dice() < 0.8 ? [1, 0.62, 0.3] : [0.75, 0.92, 1]);
      for (let k = 0; k < 3; k++) { const z = r(-1, 1) * front, x = r(-1, 1) * w, k1 = Math.floor(dice() * 4); if (k1 === 0) put(x, top + 0.95, z, 0.45, 0.95, 0.28, PLAIN, WOOD); else if (k1 === 1) { put(x, top + 0.24, z, 0.95, 0.24, 0.5, PLAIN, WOOD); put(x, top + 0.52, z, 0.92, 0.06, 0.48, CLOTH, pick(CLOTHS), { light: true }); } else if (k1 === 2) put(x, top + 0.74, z, 0.6, 0.04, 0.4, PLAIN, WOOD); else put(x, top + 0.75, z, 0.32, 0.75, 0.32, PLAIN, BOX); }
    }
    if (part?.startsWith('floor') && f === 17) roof(b, put);
  });
  return { skins, hung };

  type Put = (x: number, y: number, z: number, hx: number, hy: number, hz: number, kind: number, hue: RGB, more?: { lean?: number; light?: boolean; seed?: number }) => void;
  /** a pier: rain pipes, air boxes, meters, a neon tube here and there */
  function pier(b: Block, f: number, old: boolean, face: number, out: number, put: Put): void {
    const at = r(-0.6, 0.6) * b.hx; put(at, 0, out * (face + 0.07), 0.055, b.hy, 0.055, TIN, dice() < 0.5 ? IRON : TINS[1]!); if (dice() < 0.4) put(at + 0.16, 0, out * (face + 0.05), 0.03, b.hy, 0.03, TIN, IRON);
    if (b.hx < 0.7) return; if (dice() < 0.65) { const x = -at * 0.8, y = r(-0.5, 0.6); put(x, y, out * (face + 0.2), 0.4, 0.27, 0.19, PLAIN, BOX); put(x, y - 0.31, out * (face + 0.18), 0.34, 0.025, 0.2, TIN, IRON); }
    // (the seam: twelve newer floors were set on six old ones)
    if (f === 5) put(0, b.hy - 0.18, out * (face + 0.05), b.hx, 0.14, 0.06, TIN, TINS[1]!); if (old && dice() < 0.25) put(0.5, 0.2, out * (face + 0.12), 0.04, 0.85, 0.04, GLOW, dice() < 0.6 ? [1, 0.1, 0.12] : [1, 0.42, 0.1]);
  }
  /** an opening under its lintel: somebody's window, balcony, cage or added room */
  function bay(b: Block, f: number, old: boolean, u: number, face: number, out: number, put: Put): void {
    const top = -b.hy, high = 2.34, w = b.hx, mid = Math.abs(u) < 1, o = out, hue = old ? BRICK : pick(PAINTS);
    if (mid && f < 2) { // the theatre's red door, two storeys high, in a frame of red tubes with a row of bulbs over it
      put(0, top - 1.17, o * (face + 0.02), w, 1.37, 0.12, PLAIN, RED); if (f === 0) put(0, top - 1.2, o * (face + 0.16), 0.05, 1.2, 0.03, PLAIN, IRON);
      for (const x of [-1, 1]) { put(x * (w + 0.12), top - 1, o * (face + 0.26), 0.07, 1.37, 0.07, GLOW, [1, 0.07, 0.08]); put(x * (w + 0.5), top - 1, o * (face + 0.2), 0.04, 1.37, 0.04, GLOW, [1, 0.32, 0.1]); }
      if (f === 1) { put(0, top + 0.05, o * (face + 0.9), w + 0.9, 0.12, 0.85, PLAIN, RED); put(0, top + 0.05, o * (face + 1.78), w + 0.9, 0.07, 0.05, GLOW, [1, 0.07, 0.08]); for (let k = -5; k <= 5; k++) put(k * 0.52, top - 0.12, o * (face + 1.6), 0.07, 0.07, 0.07, GLOW, [1, 0.62, 0.28]); }
      return; }
    if (mid) { // the stair's landings: one tall lit window over another, and its tiled wall
      put(0, top - 1.95, 0, w, 0.4, 0.09, PLAIN, old ? BRICK : [0.3, 0.42, 0.4]); put(0, top - 0.78, -o * 0.04, w, 0.78, 0.04, PANE, [0.62, 0.72, 0.6]); for (const x of [-w / 3, w / 3]) put(x, top - 0.78, o * 0.04, 0.05, 0.78, 0.05, TIN, IRON); return; }
    const kind = dice();
    if (kind < 0.3) { // a cage: iron bars round a shelf before the window, with a tin roof
      const deep = r(0.35, 0.5), tall = r(0.72, 0.9); put(0, top - high / 2, -o * 0.05, w, high / 2, 0.04, PANE, pick(CLOTHS)); put(0, top - 1.95, o * 0.02, w, 0.4, 0.09, PLAIN, hue);
      put(0, top - 0.32 - tall, o * (face + deep), w * 0.94, tall, deep, CAGE, pick(TINS)); put(0, top - 0.24, o * (face + deep + 0.1), w, 0.03, deep + 0.18, TIN, pick(TINS), { lean: -o * 0.16 }); put(0, top - 0.4 - 2 * tall, o * (face + deep), w * 0.96, 0.05, deep + 0.03, PLAIN, SLAB);
      for (let k = 0; k < 3; k++) if (dice() < 0.6) put(r(-0.8, 0.8) * w, top - 0.16 - 2 * tall, o * (face + 2 * deep + 0.06), 0.2, 0.18, 0.12, LEAF, [0.12, 0.26, 0.09]);
    } else if (kind < 0.62) { // a balcony with a parapet, and the week's washing over it
      const deep = r(0.55, 0.75); put(0, top - high / 2, -o * 0.05, w, high / 2, 0.04, PANE, pick(CLOTHS)); put(0, top - high - 0.02, o * (face + deep), w + 0.1, 0.09, deep, PLAIN, SLAB);
      if (dice() < 0.55) put(0, top - high + 0.52, o * (face + 2 * deep - 0.05), w + 0.08, 0.46, 0.045, PLAIN, hue); else put(0, top - high + 0.55, o * (face + 2 * deep - 0.05), w + 0.08, 0.48, 0.04, CAGE, IRON);
      const y = top - 0.25; put(0, y, o * (face + 2 * deep + 0.35), w, 0.018, 0.018, TIN, IRON); for (const x of [-w + 0.1, w - 0.1]) put(x, y, o * (face + deep), 0.02, 0.02, deep + 0.35, TIN, IRON);
      let x = -w + 0.25; while (x < w - 0.3) { const wide = r(0.16, 0.42), long = r(0.28, 0.62); if (dice() < 0.82) put(x + wide, y - long, o * (face + 2 * deep + 0.35), wide, long, 0.012, CLOTH, pick(CLOTHS), { light: true }); x += 2 * wide + r(0.04, 0.2); }
      if (dice() < 0.5) put(r(-0.6, 0.6) * w, top - high + 1.12, o * (face + 2 * deep - 0.05), 0.28, 0.2, 0.14, LEAF, [0.13, 0.28, 0.1]);
    } else if (kind < 0.84) { // a room pushed out over the street, of boards or tin
      const deep = r(0.4, 0.62), skin = pick([...TINS, WOOD, pick(PAINTS)]); put(0, top - high / 2 - 0.02, o * (face + deep - 0.12), w * 0.98, high / 2, deep, dice() < 0.5 ? TIN : PLAIN, skin);
      put(-0.02, top - 0.86, o * (face + 2 * deep - 0.1), w * 0.86, 0.55, 0.03, PANE, pick(CLOTHS)); put(0, top - 1.45, o * (face + 2 * deep), w * 0.9, 0.04, 0.08, PLAIN, SLAB); put(0, top - high - 0.08, o * (face + deep), w, 0.06, deep, PLAIN, SLAB); for (const x of [-0.7, 0.7]) put(x * w, top - high - 0.34, o * (face + 0.3), 0.04, 0.24, 0.3, TIN, IRON);
      if (dice() < 0.5) put(w * 0.4, top - 1.86, o * (face + 2 * deep + 0.1), 0.38, 0.25, 0.18, PLAIN, BOX);
    } else { // a plain window under an awning
      put(0, top - 0.8, -o * 0.05, w, 0.82, 0.04, PANE, pick(CLOTHS)); put(0, top - 1.98, 0, w, 0.38, face, PLAIN, hue); put(0, top - 1.6, o * (face + 0.06), w, 0.05, 0.12, PLAIN, SLAB); put(0, top - 0.12, o * (face + 0.42), w * 1.02, 0.025, 0.46, dice() < 0.5 ? CLOTH : TIN, pick([...TINS, CLOTHS[0]!, CLOTHS[4]!]), { lean: o * 0.42 }); if (dice() < 0.7) put(r(-0.5, 0.5) * w, top - 1.95, o * (face + 0.2), 0.4, 0.27, 0.19, PLAIN, BOX);
    }
  }
  /** the ends have no openings of their own: small windows let in later, cages, pipes from roof to street */
  function end(b: Block, f: number, seen: boolean, face: number, out: number, put: Put): void {
    put(0, b.hy - 0.05, out * (face + 0.06), b.hx, 0.06, 0.07, PLAIN, SLAB); if (!seen) return; const o = out;
    for (const x of [-0.72, -0.24, 0.26, 0.74]) { const at = x * b.hx + r(-0.12, 0.12); if (dice() < 0.24) continue; const w = r(0.42, 0.68), h = r(0.45, 0.66), y = r(0.05, 0.2); put(at, y, o * (face + 0.02), w + 0.08, h + 0.08, 0.05, PLAIN, SLAB); put(at, y, o * (face + 0.06), w, h, 0.03, PANE, pick(CLOTHS));
      const k = dice(); if (k < 0.3) put(at, y - 0.05, o * (face + 0.36), w + 0.12, h + 0.14, 0.28, CAGE, pick(TINS)); else if (k < 0.55) put(at, y + h + 0.16, o * (face + 0.34), w + 0.16, 0.022, 0.34, TIN, pick(TINS), { lean: o * 0.38 }); if (dice() < 0.42) put(at + 0.1, y - h - 0.42, o * (face + 0.24), 0.38, 0.26, 0.18, PLAIN, BOX); else if (dice() < 0.4) { const z = o * (face + 0.7); put(at, y - h - 0.1, z, w + 0.2, 0.015, 0.015, TIN, IRON); for (const q of [-0.4, 0.05, 0.42]) put(at + q, y - h - 0.45, z, r(0.12, 0.2), 0.34, 0.012, CLOTH, pick(CLOTHS), { light: true }); } }
    for (const x of [-0.98, 0.02, 0.5]) put(x * b.hx, 0, o * (face + 0.06), 0.055, b.hy, 0.055, TIN, x > 0.3 ? TINS[1]! : IRON);
  }
  /** the roof's huts, tanks, lines and aerials */
  function roof(b: Block, put: Put): void {
    const top = b.hy, w = b.hx - 0.5, l = b.hz - 0.8; put(0, top + 0.45, -b.hz - 0.1, b.hx, 0.45, 0.08, PLAIN, PAINTS[4]!); put(0, top + 0.45, b.hz + 0.1, b.hx, 0.45, 0.08, PLAIN, PAINTS[4]!);
    const z = r(-0.6, 0.6) * l, tall = r(1.1, 1.5), hw = Math.min(w, r(1, 1.7)), hl = r(1.1, 1.9), hue = pick(PAINTS); if (dice() < 0.8) { put(0, top + tall, z, hw, tall, hl, PLAIN, hue); put(0, top + 2 * tall + 0.06, z, hw + 0.25, 0.04, hl + 0.3, TIN, pick(TINS)); put(0, top + tall + 0.1, z - hl - 0.03, hw * 0.5, 0.45, 0.03, PANE, pick(CLOTHS)); put(hw + 0.03, top + tall + 0.1, z, 0.03, 0.45, hl * 0.5, PANE, pick(CLOTHS)); put(-hw - 0.03, top + tall + 0.1, z, 0.03, 0.45, hl * 0.5, PANE, pick(CLOTHS)); }
    const tz = z > 0 ? -0.75 * l : 0.75 * l; put(0.2 * w, top + 0.95, tz, 0.6, 0.6, 0.6, TIN, TINS[2]!); for (const [x, y] of [[-0.45, -0.45], [0.45, 0.45], [0.45, -0.45], [-0.45, 0.45]] as const) put(0.2 * w + x, top + 0.18, tz + y, 0.04, 0.2, 0.04, TIN, IRON);
    for (let k = 0; k < 2; k++) { const x = r(-1, 1) * w, y = r(1.4, 2.6), at = r(-1, 1) * l; put(x, top + y, at, 0.025, y, 0.025, TIN, IRON); for (const [h, wide] of [[0.98, 0.6], [0.9, 0.45], [0.82, 0.3]] as const) put(x, top + 2 * y * h, at, wide, 0.014, 0.014, TIN, IRON); }
    for (let k = 0; k < 4; k++) put(r(-1, 1) * w, top + 1.35, r(-0.9, 0.9) * l, r(0.2, 0.42), r(0.35, 0.55), 0.012, CLOTH, pick(CLOTHS), { light: true }); for (let k = 0; k < 4; k++) put(r(-1, 1) * w, top + 0.4, (dice() < 0.7 ? -1 : 1) * (b.hz - 0.4), 0.4, 0.36, 0.3, LEAF, [0.1, 0.22, 0.08]);
  }
}
