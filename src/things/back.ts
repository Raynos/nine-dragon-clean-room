// What hangs behind a stall's counter and stands there in a second row: pans, sausages, dried fish, garlic, clothes on hangers, bags, coils of cable, paper with prices. All of it in the light of the
// stall's lamp, which falls on the whole cloth behind. The same thing hangs in a row of five to eight, as shops hang it.
import type { V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { between, pick, type RGB } from '../look/things/make';
import { Cloth } from './cloth';
import { laysOut, NAMES, type Shown, type Trade } from './goods';

type Hung = 'paper' | 'pan' | 'sausage' | 'fish' | 'bunch' | 'garlic' | 'bag' | 'coil' | 'shirt';
const HANGS: Record<Shown, readonly Hung[]> = { heaps: ['bag', 'coil', 'paper', 'bag'], fruit: ['bunch', 'bag', 'paper', 'bunch'], greens: ['bunch', 'paper', 'bunch', 'garlic', 'bag'], fish: ['fish', 'fish', 'paper', 'fish'], meat: ['sausage', 'sausage', 'pan', 'paper'], dumplings: ['pan', 'paper', 'pan', 'sausage'], cloth: ['shirt'], tools: ['pan', 'coil', 'coil', 'paper'], radios: ['coil', 'paper', 'bag', 'coil'] };
/** (all of them against a cloth that is cream in the lamp's light: nothing pale) */
const GREENS: readonly RGB[] = [[0.06, 0.15, 0.03], [0.09, 0.18, 0.05], [0.05, 0.12, 0.045]], PAPER: readonly RGB[] = [[0.5, 0.05, 0.03], [0.4, 0.035, 0.03], [0.6, 0.3, 0.02], [0.05, 0.14, 0.2]], DYES: readonly RGB[] = [[0.3, 0.05, 0.05], [0.05, 0.1, 0.24], [0.08, 0.2, 0.26], [0.06, 0.16, 0.11], [0.26, 0.08, 0.16], [0.34, 0.2, 0.06]];
/** how bright the lamp makes the cloth behind it, `x` m to its side and `y` m under it: all of it in its light, its rim the least */
export const spot = (x: number, y: number, l: number): number => 0.14 + 0.86 * Math.exp(-((x / (0.52 * l)) ** 2) - (y / 1.05) ** 2);

/** `rod`: how high things hang, and how far back; `shelf`: how high the second row stands, how far back, and how deep it is */
export interface Back { l: number; rod: readonly [y: number, z: number]; shelf?: readonly [y: number, z: number, deep: number]; /** how much larger than life's smallest its things are: a tent is high */ big?: number }
export function dressBack(all: Cloth, t: Shown, { l, rod: [y, z], shelf, big = 1 }: Back, seed: number, level: 0 | 1): void {
  let g = all; const r = dice(seed * 53 + NAMES.indexOf(t as Trade) * 7 + 2), near = level === 0, k = near ? 1 : 1.5, wears = (x: number, hue: RGB, dim = 1): void => { g.lit = { is: 'goods', plain: true, hue: [hue[0] * 1.35, hue[1] * 1.3, hue[2] * 1.2], lamp: dim * (0.25 + 0.75 * Math.exp(-(x * x) / 0.9)) }; }, kinds = HANGS[t], row = [kinds[seed % kinds.length]!, kinds[(seed + 1) % kinds.length]!] as const, broad = row.some((h) => h === 'pan' || h === 'coil'), wide = (t === 'cloth' ? 0.36 : (broad ? 0.24 : 0.19) * k) * big, long = l * (row.includes('bunch') ? 1 : 0.94), n = Math.max(2, Math.floor(long / wide));
  g.sides = near ? 7 : 4; wears(0, [0.12, 0.08, 0.05]); g.box([-long / 2, y - 0.008, z - 0.008], [long / 2, y + 0.008, z + 0.008]);
  for (let i = 0; i < n; i++) {
    g = new Cloth(); g.sides = all.sides; const x = ((i + 0.5) / n - 0.5) * long + between(r, -0.03, 0.03), low = Math.abs(x) < 0.24 && !shelfless(shelf, y), what: Hung = low ? 'paper' : row[shelf && shelfless(shelf, y) && i >= n / 2 ? 1 : 0]!, turn = r();
    if (what === 'paper') { wears(x, pick(r, PAPER)); const a = 0.075 * k, h = low ? 0.2 : between(r, 0.2, 0.3); g.box([x - a, y - 0.06 - h, z + 0.02], [x + a, y - 0.06, z + 0.024]); if (near) { wears(x, [0.03, 0.02, 0.02]); for (let j = 0; j < 3; j++) g.box([x - 0.02, y - 0.1 - h * (j + 0.7) / 3.4, z + 0.016], [x + 0.02, y - 0.06 - h * (j + 0.7) / 3.4, z + 0.02]); } }
    if (what === 'pan') { wears(x, pick(r, [[0.22, 0.21, 0.2], [0.1, 0.1, 0.11], [0.4, 0.22, 0.09]] as const)); const q = between(r, 0.085, 0.13) * Math.min(k, 1.2); g.box([x - 0.012, y - 0.16, z - 0.008], [x + 0.012, y, z + 0.004], 1, 0.6); disc(g, [x, y - 0.14 - q, z], q, near ? 12 : 7); }
    if (what === 'sausage') for (let j = -1; j <= 1; j++) { const h = between(r, 0.1, 0.17); wears(x, [0.36, 0.07, 0.04]); g.lump([x + j * 0.05 * k, y - 0.02 - h, z], [0.019 * k, h, 0.019 * k], between(r, 0.8, 1), turn, 0.7); }
    if (what === 'fish') { const h = between(r, 0.11, 0.17); wears(x, pick(r, [[0.26, 0.17, 0.08], [0.14, 0.17, 0.19]] as const)); g.lump([x, y - 0.03 - h, z], [0.045 * k, h, 0.016], 1, 0, 0.5); g.box([x - 0.035, y - 0.09 - 2 * h, z - 0.004], [x + 0.035, y - 0.02 - 2 * h, z + 0.004]); }
    if (what === 'bunch' && t === 'greens') { wears(x, pick(r, GREENS)); bundle(g, [x, y, z], between(r, 0.24, 0.31), 0.068 * k, near ? 10 : 6, turn, between(r, 0.8, 1)); wears(x, [0.4, 0.06, 0.03]); if (near) g.box([x - 0.021, y - 0.062, z - 0.021], [x + 0.021, y - 0.046, z + 0.021]); }
    if (what === 'bunch' && t !== 'greens') { const hue = [0.55, 0.4, 0.05] as const; for (let j = 0; j < (near ? 6 : 3); j++) { wears(x, hue); g.lump([x + between(r, -0.05, 0.05), y - 0.1 - j * 0.03 * k, z + between(r, -0.03, 0.03)], [0.026 * k, 0.08, 0.026 * k], between(r, 0.7, 1), turn, 0.3); } }
    if (what === 'garlic') for (let j = 0; j < (near ? 7 : 3); j++) { wears(x, [0.3, 0.17, 0.16]); g.lump([x + (j % 2 ? 0.02 : -0.02), y - 0.05 - j * 0.045 * k, z], [0.03 * k, 0.03 * k, 0.03], between(r, 0.8, 1), r(), 0.2); }
    if (what === 'bag') { wears(x, pick(r, DYES)); const h = between(r, 0.16, 0.24); g.box([x - 0.075 * k, y - 0.06 - h, z - 0.035], [x + 0.075 * k, y - 0.06, z + 0.02], 1, 0.4); }
    if (what === 'coil') { wears(x, pick(r, [[0.04, 0.04, 0.045], [0.34, 0.07, 0.04], [0.06, 0.13, 0.26], [0.4, 0.28, 0.05]] as const)); disc(g, [x, y - 0.12, z], 0.1 * Math.min(k, 1.2), near ? 12 : 7); if (near) { wears(x, [0.02, 0.018, 0.015]); disc(g, [x, y - 0.12, z - 0.012], 0.045, 8); } }
    // on a hanger: a body and two short sleeves
    if (what === 'shirt') { wears(x, pick(r, DYES)); const h = between(r, 0.42, 0.56), q = 0.16, /* (their sleeves reach over each other) */ b = z + (i % 2) * 0.032; g.box([x - q, y - 0.05 - h, b - 0.012], [x + q, y - 0.05, b + 0.012]); for (const e of [-1, 1]) g.box([Math.min(x + e * q, x + e * (q + 0.07)), y - 0.24, b - 0.01], [Math.max(x + e * q, x + e * (q + 0.07)), y - 0.06, b + 0.01]); }
    if (big !== 1) g.grows(big, [x, y, z]); all.adds(g);
  }
  g = all; if (!shelf) return; const [up, back, deep] = shelf; wears(0, [0.17, 0.11, 0.07], 0.7); g.box([-l * 0.47, up - 0.025, back - deep / 2], [l * 0.47, up, back + deep / 2]);
  if (near) { const row = new Cloth(); laysOut(row, t, { l: l * 0.92, w: deep + 0.04, table: up, high: up, bright: 1 }, seed + 3, 1); row.moves(back); g.adds(row); return; }
  for (let i = 0; i < 5; i++) { const x = (i - 2) * l * 0.18; g.lit = { is: 'goods', hue: i % 2 ? [0.8, 0.8, 0.85] : [1.15, 1.1, 1], lamp: 0.25 + 0.75 * Math.exp(-(x * x) / 0.9) }; g.box([x - l * 0.08, up, back - deep * 0.42], [x + l * 0.08, up + between(r, 0.1, 0.2), back + deep * 0.42]); }
}
/** Greens tied on top, their leaves down: pale stalks to the string, then wider and wider, its tips not all of a length */
function bundle(g: Cloth, [x, y, z]: V3, h: number, q: number, n: number, turn: number, shade: number): void {
  const ring = (down: number, k: number, dark: number, rough: number): number[] => Array.from({ length: n }, (_, i) => { const a = (i + turn) / n * 6.283, out = q * k * (i % 2 ? 1 : 1 - rough); return g.point({ at: [x + Math.cos(a) * out, y - down + (i % 2 ? 0 : rough * 0.09), z + Math.sin(a) * out * 0.7], u: 0, v: 0, shade: shade * dark * (i % 2 ? 1 : 1 - rough * 0.9), wet: 0.35 }); }), rings = [ring(0.012, 0.42, 1, 0), ring(0.055, 0.26, 0.8, 0), ring(0.055 + h * 0.4, 0.8, 0.85, 0.35), ring(0.055 + h * 0.75, 1, 1, 0.5), ring(0.055 + h, 0.6, 0.7, 0.6)];
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) { const a = rings[j - 1]!, b = rings[j]!, o = (i + 1) % n; g.tri(a[i]!, a[o]!, b[o]!); g.tri(a[i]!, b[o]!, b[i]!); }
}
/** is the rod so high over the second row that a head has room under what hangs there? */
const shelfless = (shelf: Back['shelf'], y: number): boolean => !shelf || y - shelf[0] > 1.1;
/** a round plate that hangs, its face to the street */
function disc(g: Cloth, [x, y, z]: V3, q: number, n: number): void {
  const ring = (k: number, out: number, shade: number): number[] => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return g.point({ at: [x + Math.cos(a) * q * k, y + Math.sin(a) * q * k, z - out], u: 0, v: 0, shade, wet: 0.6 }); }), rim = ring(1, 0, 1), low = ring(0.8, 0.012, 0.7), m = g.point({ at: [x, y, z - 0.004], u: 0, v: 0, shade: 0.55, wet: 0.6 });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.tri(rim[i]!, low[i]!, low[j]!); g.tri(rim[i]!, low[j]!, rim[j]!); g.tri(m, low[j]!, low[i]!); }
}
