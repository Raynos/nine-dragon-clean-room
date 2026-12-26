// What a stall sells: one trade each. Drawn in its trade's own colour (that is the colour of its place in Layers), `hue` says how one piece differs from it. All of it lies in the light of the
// stall's lamp, which hangs over the middle, and is drawn in the cloth's material (cloth.ts).
import type { V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { between, pick, type RGB } from '../look/things/make';
import type { Cloth } from './cloth';

export type Trade = 'fruit' | 'greens' | 'fish' | 'meat' | 'dumplings' | 'cloth' | 'tools' | 'radios';
/** each with the colour its heap has from afar */
export const TRADES: Record<Trade, RGB> = { fruit: [0.6, 0.24, 0.04], greens: [0.09, 0.17, 0.06], fish: [0.36, 0.4, 0.42], meat: [0.42, 0.075, 0.05], dumplings: [0.42, 0.29, 0.15], cloth: [0.22, 0.09, 0.1], tools: [0.17, 0.16, 0.15], radios: [0.12, 0.15, 0.16] };
export const NAMES = Object.keys(TRADES) as Trade[];
const FRUIT: readonly RGB[][] = [[[0.68, 0.27, 0.03], [0.6, 0.22, 0.03]], [[0.5, 0.045, 0.03], [0.4, 0.035, 0.03]], [[0.62, 0.46, 0.05], [0.55, 0.4, 0.05]], [[0.66, 0.3, 0.05], [0.55, 0.06, 0.04]]];
/** round, long, and flat: half its width, height and length (m) */ const SHAPES: readonly V3[] = [[0.041, 0.041, 0.041], [0.034, 0.032, 0.056], [0.047, 0.031, 0.047]];
const LEAF: readonly RGB[] = [[0.055, 0.13, 0.03], [0.08, 0.16, 0.045], [0.04, 0.1, 0.025]], PALE_LEAF: readonly RGB[] = [[0.3, 0.31, 0.2], [0.2, 0.25, 0.12]];
const SCALES: readonly RGB[] = [[0.4, 0.44, 0.46], [0.27, 0.32, 0.35], [0.5, 0.4, 0.38]], SHELL: readonly RGB[] = [[0.5, 0.16, 0.07], [0.42, 0.12, 0.05]];
const CUTS: readonly RGB[] = [[0.38, 0.05, 0.035], [0.28, 0.03, 0.025], [0.42, 0.13, 0.1]], ROAST: readonly RGB[] = [[0.42, 0.11, 0.035], [0.5, 0.06, 0.04], [0.36, 0.16, 0.06]];
const BOLTS: readonly RGB[] = [[0.3, 0.035, 0.04], [0.035, 0.07, 0.18], [0.34, 0.27, 0.17], [0.05, 0.12, 0.09], [0.2, 0.05, 0.12], [0.33, 0.17, 0.05]];
const IRON: readonly RGB[] = [[0.3, 0.29, 0.28], [0.12, 0.11, 0.1], [0.34, 0.2, 0.07], [0.2, 0.06, 0.03]], CASE: readonly RGB[] = [[0.08, 0.08, 0.09], [0.32, 0.3, 0.26], [0.22, 0.04, 0.035], [0.05, 0.12, 0.16]], DIAL: readonly RGB[] = [[0.2, 1.8, 1.5], [1.9, 1, 0.24], [0.5, 1, 2]];
const WOOD: RGB = [0.16, 0.1, 0.06];

/** what is drawn of it: a trade's own things, or heaps that could be anybody's, for stalls so far off that only the colour tells */ export type Shown = Trade | 'heaps';

/** a counter's top: its length and depth, how high it lies, and up to where things may hang (m) */
export interface Room { l: number; w: number; table: number; high: number; /** 0 to 1, how much of the lamp it gets */ bright?: number }

export function laysOut(g: Cloth, t: Shown, { l, w, table, high, bright = 0.73 }: Room, seed: number, level: 0 | 1 | 2): void {
  const r = dice(seed * 41 + NAMES.indexOf(t as Trade) * 17 + 5), near = level === 0, deep = w - 0.08, main: RGB = t === 'heaps' ? [1, 1, 1] : TRADES[t];
  const own = (c: RGB): RGB => [Math.min(2, c[0] / main[0]), Math.min(2, c[1] / main[1]), Math.min(2, c[2] / main[2])];
  /** what is drawn next lies at x, z on the counter: the farther from the lamp, the darker */
  const lit = (x: number, z: number, hue: RGB = [1, 1, 1], screen = 0): void => { g.lit = { is: 'goods', lamp: bright * (0.35 + 0.65 * Math.exp(-(x * x + z * z) / 0.8)), hue, screen }; };
  // from afar: three heaps, no two of a height
  if (level === 2) {
    for (let i = 0; i < 3; i++) { const x = (i - 1) * l / 3; lit(x, 0, i === 1 ? [1.15, 1.1, 1.05] : [0.85, 0.85, 0.9]); g.box([x - l / 6 + 0.03, table, -deep / 2], [x + l / 6 - 0.03, table + [0.12, 0.2, 0.15][i]!, deep / 2]); }
    return;
  }
  g.sides = near ? 7 : 5; const many = Math.max(2, Math.round(l / 0.5)), rows = w > 1 ? 2 : 1, wide = l / many - 0.04, long = w / rows - 0.07, k = near ? 1 : 2.1;
  const cells = (does: (x: number, z: number, i: number) => void): void => { for (let j = 0; j < rows; j++) for (let i = 0; i < many; i++) does(-l / 2 + l * (i + 0.5) / many, rows > 1 ? (j - 0.5) * w * 0.5 : 0, i + j * many); };
  /** a tray's rim */
  const rim = (x: number, z: number, h: number, c: RGB): void => {
    lit(x, z, own(c)); for (const e of [-1, 1]) { g.box([x + e * wide / 2 - 0.009, table, z - long / 2], [x + e * wide / 2 + 0.009, table + h, z + long / 2]); if (near) g.box([x - wide / 2, table, z + e * long / 2 - 0.009], [x + wide / 2, table + h, z + e * long / 2 + 0.009]); }
  };
  /** what the pieces lie on: more of the same, in the shade between them */
  const mound = (x: number, z: number, hue: RGB, over: number): void => { lit(x, z, own([hue[0] * 0.55, hue[1] * 0.55, hue[2] * 0.55])); const q = near ? 6 : 3; g.sheet(q, q, (u, v) => ({ at: [x + (u - 0.5) * wide, table + 0.015 + over * Math.sin(Math.PI * u) ** 0.6 * Math.sin(Math.PI * v) ** 0.6, z + (v - 0.5) * long], u: 0, v: 0, shade: 0.7, wet: 0.2 })); };
  /** cuts of meat: thick slices with a rim of fat, one leaning on the next, two rows in a tray */
  const cuts = (x: number, z: number): void => {
    lit(x, z, own([0.16, 0.03, 0.02])); g.box([x - wide / 2, table, z - long / 2], [x + wide / 2, table + 0.012, z + long / 2], 1, 0.7); const rows = near ? 2 : 1, n = Math.max(3, Math.round(long / (near ? 0.062 : 0.14)));
    for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) {
      const a = wide / rows * between(r, 0.4, 0.47), cx = x + ((i + 0.5) / rows - 0.5) * wide, cz = z + ((j + 0.5) / n - 0.5) * (long - 0.06), deep = long / n * 1.05, h = between(r, 0.05, 0.075), hue = pick(r, CUTS), q = near ? 7 : 5, turn = between(r, -0.25, 0.25), c = Math.cos(turn), s = Math.sin(turn);
      // (its outline is a chop's: broad at one end. It leans back over the next one)
      const ring = (k: number, up: number, fat: boolean): number[] => { lit(cx, cz, own(fat ? [0.52, 0.36, 0.28] : hue)); return Array.from({ length: q }, (_, m) => { const w = m / q * 6.283, e = Math.cos(w) * a * k, f = Math.sin(w) * deep * 0.85 * k * (1 + 0.3 * Math.cos(w)); return g.point({ at: [cx + e * c - f * s, table + 0.02 + up + h * (0.5 + 0.5 * Math.sin(w)) * 0.8, cz + e * s + f * c], u: 0, v: 0, shade: up > 0 ? 1 : 0.55, wet: 0.75 }); }); }, low = ring(1, 0, true), rim2 = ring(1, 0.018, true), lean = ring(0.86, 0.022, false); lit(cx, cz, own([hue[0] * 1.15, hue[1] * 1.3, hue[2] * 1.3])); const m0 = g.point({ at: [cx, table + 0.044 + h * 0.42, cz], u: 0, v: 0, shade: 1, wet: 0.75 });
      for (let m = 0; m < q; m++) { const o = (m + 1) % q; g.tri(low[o]!, low[m]!, rim2[m]!); g.tri(low[o]!, rim2[m]!, rim2[o]!); if (near) { g.tri(rim2[o]!, rim2[m]!, lean[m]!); g.tri(rim2[o]!, lean[m]!, lean[o]!); } g.tri(m0, lean[o]!, lean[m]!); }
    }
  };
  /** pieces in rows, on a heap that is highest in its middle */
  const heap = (x: number, z: number, [a, b, c]: V3, hues: readonly RGB[], over: number, wet: number, /** 0 to 1, how far each lies turned out of its row */ any = 0): void => {
    const far = any ? 1.92 : 1.75, nx = Math.max(1, Math.round(wide / (a * far))), nz = Math.max(1, Math.round(long / (c * far))); if (over > 0.05) mound(x, z, hues[0]!, over);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const u = (i + 0.5 + between(r, -0.15, 0.15)) / nx, v = (j + 0.5 + between(r, -0.15, 0.15)) / nz, px = x + (u - 0.5) * wide, pz = z + (v - 0.5) * long, big = between(r, 0.9, 1.12);
      lit(px, pz, own(pick(r, hues))); g.lump([px, table + 0.03 + over * Math.sin(Math.PI * u) ** 0.6 * Math.sin(Math.PI * v) ** 0.6, pz], [a * big, b * big, c * big], between(r, 0.72, 1), r(), wet, any ? between(r, -any, any) * 1.57 : 0);
    }
  };
  if (t === 'heaps') cells((x, z, i) => { const over = between(r, 0.08, 0.17), k = between(r, 0.8, 1.15); lit(x, z, [0.4, 0.38, 0.36]); g.box([x - wide / 2, table, z - long / 2], [x + wide / 2, table + 0.05, z + long / 2]); lit(x, z, [k * 1.05, k, k * (i % 2 ? 0.9 : 1.05)]); g.sheet(4, 4, (u, v) => ({ at: [x + (u - 0.5) * wide * 0.92, table + 0.05 + over * Math.sin(Math.PI * u) ** 0.6 * Math.sin(Math.PI * v) ** 0.6, z + (v - 0.5) * long * 0.92], u: 0, v: 0, shade: 0.75 + 0.25 * r(), wet: 0.3 })); });
  if (t === 'fruit') { const from = Math.floor(r() * 4), q = near ? 1 : 2.5; if (near) g.sides = 6; cells((x, z, i) => { const s = SHAPES[(from + i) % 3]!; rim(x, z, 0.08, WOOD); heap(x, z, [s[0] * q, s[1] * q, s[2] * q], FRUIT[(from + i) % 4]!, 0.09, 0.45, 1); }); }
  if (t === 'greens') cells((x, z, i) => { rim(x, z, 0.1, [0.1, 0.12, 0.06]); heap(x, z, [0.05 * Math.min(k, 1.5), 0.05 * Math.min(k, 1.6), 0.11 * Math.min(k, 1.2)], i % 3 === 1 ? PALE_LEAF : LEAF, 0.1, 0.25); });
  // on crushed ice
  if (t === 'fish') cells((x, z, i) => { lit(x, z, own([0.55, 0.6, 0.64])); g.box([x - wide / 2, table, z - long / 2], [x + wide / 2, table + 0.05, z + long / 2], 0.95, 0.8); if (i % 4 === 3) heap(x, z, [0.05 * k, 0.035 * k, 0.06 * k], SHELL, 0.04, 0.9); else heap(x, z, [0.045 * k, 0.028, 0.15], SCALES, 0.035, 1); });
  // cuts in trays, and a row of roast meat on hooks over them
  if (t === 'meat') {
    const q = Math.min(k, 1.4), n = Math.max(4, Math.round(l / (near ? 0.17 : 0.4))), y = Math.min(high, table + 1.12); if (near) g.sides = 5; cells((x, z) => { rim(x, z, 0.03, [0.3, 0.3, 0.28]); cuts(x, z); });
    for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * l - l / 2, h = between(r, 0.22, 0.4), a = between(r, 0.035, 0.055) * (near ? 1 : 1.7); lit(x, 0, own(pick(r, ROAST))); g.lump([x, y - h * 0.5, between(r, -0.03, 0.03)], [a, h * 0.5, a * 0.8], 1, r(), 0.7); }
  }
  // steamers of bamboo, one on the other, the top one open
  if (t === 'dumplings') cells((x, z) => {
    const n = 1 + Math.floor(r() * 3), q = Math.min(wide, long) / 2; for (let j = 0; j < n; j++) { lit(x, z, own(j % 2 ? [0.46, 0.32, 0.17] : [0.38, 0.25, 0.12])); drum(g, [x, table + j * 0.1, z], q, 0.095, near ? 12 : 7); }
    if (r() < 0.7) { lit(x, z, own([0.72, 0.68, 0.6])); for (let i = 0; i < (near ? 7 : 3); i++) { const a = i * 2.4, d = i ? q * 0.58 : 0; g.lump([x + Math.cos(a) * d, table + n * 0.1, z + Math.sin(a) * d], [q * 0.27, q * 0.22, q * 0.27], 1, r(), 0.5); } }
  });
  if (t === 'cloth') cells((x, z) => { let y = table; const n = 3 + Math.floor(r() * 4); for (let j = 0; j < n; j++) { const h = between(r, 0.035, 0.06), a = between(r, 0.85, 1) * wide / 2, b = between(r, 0.8, 1) * long / 2; lit(x, z, own(pick(r, BOLTS))); g.box([x - a, y, z - b], [x + a, y + h, z + b]); y += h + 0.004; } });
  if (t === 'tools') cells((x, z, i) => {
    rim(x, z, 0.06, i % 2 ? [0.05, 0.12, 0.22] : [0.3, 0.05, 0.03]); const n = near ? 9 : 4;
    for (let j = 0; j < n; j++) { const px = x + between(r, -0.38, 0.38) * wide, pz = z + between(r, -0.3, 0.3) * long, /* (no two of a height: where one lies over another the two would fight for each dot) */ h = 0.016 + j * 0.0065 * (near ? 1 : 1.6); lit(px, pz, own(pick(r, IRON))); if (r() < 0.5) g.box([px - 0.02 * k, table + 0.01, pz - 0.1], [px + 0.02 * k, table + 0.02 + h, pz + 0.1], 1, 0.6); else drum(g, [px, table, pz], 0.035 * k, 0.05 + h * 2, near ? 8 : 5); }
  });
  // radios and little screens, six of ten with a light on, to both sides
  if (t === 'radios') cells((x, z) => {
    const n = near ? 3 : 2; for (let j = 0; j < n; j++) {
      const a = wide / n * 0.44, h = between(r, 0.1, 0.26), px = x + ((j + 0.5) / n - 0.5) * wide, b = long * between(r, 0.25, 0.45); lit(px, z, own(pick(r, CASE))); g.box([px - a, table, z - b], [px + a, table + h, z + b], 1, 0.5); if (r() > 0.6) continue;
      lit(px, z, pick(r, DIAL), 0.55); g.box([px - a * 0.6, table + h * 0.4, z + b], [px + a * 0.6, table + h * 0.82, z + b + 0.007]); g.box([px - a * 0.6, table + h * 0.4, z - b - 0.007], [px + a * 0.6, table + h * 0.82, z - b]);
    }
  });
}
/** a round box: a steamer, a tin */
function drum(g: Cloth, [x, y, z]: V3, q: number, h: number, n: number): void {
  const ring = (up: number, k: number, shade: number): number[] => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return g.point({ at: [x + Math.cos(a) * q * k, y + up, z + Math.sin(a) * q * k], u: 0, v: 0, shade }); }), a = ring(0, 1, 0.6), b = ring(h, 1, 1), c = ring(h, 0.98, 1), m = g.point({ at: [x, y + h, z], u: 0, v: 0, shade: 0.85 });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.tri(a[j]!, a[i]!, b[i]!); g.tri(a[j]!, b[i]!, b[j]!); g.tri(m, c[j]!, c[i]!); }
}
