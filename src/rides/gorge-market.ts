// The night market as one sees it from the line, over its roofs: canvas lit from beneath in rows round the light well, lanterns on strings
// across it, and more of the same on its floor 24 m further down. Boxes for the houses' own draw (cable-gorge.ts); the lights are one more.
import { Rng } from '../core/rng';
import type { Block } from './cable-gorge';

/** a light: its middle, how wide its glow is (m), its colour, and how strong */
export interface Glow { x: number; y: number; z: number; r: number; hue: number; k: number }
/** canvas: lit from beneath (cable-gorge.ts) */
export const CANVAS = 4;
const RED = [0.62, 0.1, 0.07] as const, CLOTH = [RED, RED, [0.66, 0.5, 0.26], [0.12, 0.32, 0.3], [0.7, 0.62, 0.48], [0.16, 0.24, 0.42], [0.62, 0.27, 0.08]] as const, STONE = [0.24, 0.22, 0.21] as const, CLOTHES = [[0.09, 0.09, 0.11], [0.2, 0.13, 0.08], [0.12, 0.16, 0.22], [0.3, 0.08, 0.06]] as const;

/** `at`: the well's middle, on the square; `half`: from there to its wall; `deep`: how far down its floor lies; `yaw`: which way it lies, rad */
export function marketAbove(o: { at: readonly [number, number, number]; half: number; deep: number; yaw: number }, seed = 'market'): { blocks: Block[]; glows: Glow[] } {
  const rng = new Rng(seed), r = (a: number, b: number): number => a + (b - a) * rng.next(), blocks: Block[] = [], glows: Glow[] = [], c = Math.cos(o.yaw), s = Math.sin(o.yaw), [X, Y, Z] = o.at, H = o.half;
  const spot = (u: number, w: number): { x: number; z: number } => ({ x: X + u * c - w * s, z: Z + u * s + w * c });
  const box = (u: number, y: number, w: number, hx: number, hy: number, hz: number, hue: readonly [number, number, number], kind: Block['kind'] = 0, turn = 0): void => { blocks.push({ ...spot(u, w), y: Y + y, hx, hy, hz, yaw: o.yaw + turn, kind, hue }); };
  const glow = (u: number, y: number, w: number, wide: number, hue: number, k: number): void => { glows.push({ ...spot(u, w), y: Y + y, r: wide, hue, k }); };
  const stall = (u: number, y: number, w: number, alongX: boolean): void => {
    const long = r(1.15, 1.5), deep = r(0.95, 1.25), high = r(2.35, 2.85), cloth = CLOTH[Math.floor(rng.next() * CLOTH.length)], turn = r(-0.05, 0.05), put = (du: number, h: number, dw: number, a: number, q: number, b: number, hue: readonly [number, number, number], kind: Block['kind'] = 0): void => alongX ? box(u + du, y + h, w + dw, a, q, b, hue, kind, turn) : box(u + dw, y + h, w + du, b, q, a, hue, kind, turn);
    // canvas in three steps, so that it falls to the front as a sheet does; a counter; and the lamp over it
    for (const [i, d] of [-0.66, 0, 0.66].entries()) put(0, high - i * 0.13, d * deep, long, 0.035, deep * 0.35, cloth, CANVAS); put(0, 0.45, 0, long * 0.86, 0.45, deep * 0.5, [0.2, 0.12, 0.07]);
    const front = deep + 0.25, warm = rng.next() < 0.8 ? 0xffa04a : 0xfff0d0; glow(alongX ? u : u + front, y + high - 0.75, alongX ? w + front : w, 0.8, warm, 1.5); glow(alongX ? u : u + front, y + 0.3, alongX ? w + front : w, 3.8, warm, 0.42);
  };
  // the square round the well, its rim, and the floor of the well
  for (const [u, w, hx, hz] of [[0, H + 13, 34, 13], [0, -H - 13, 34, 13], [H + 13, 0, 13, H], [-H - 13, 0, 13, H]] as const) box(u, -0.5, w, hx, 0.5, hz, STONE);
  for (const e of [-1, 1]) { box(e * H, 0.5, 0, 0.12, 0.5, H, [0.2, 0.3, 0.26]); box(0, 0.5, e * H, H, 0.5, 0.12, [0.2, 0.3, 0.26]); } box(0, -o.deep - 0.4, 0, H, 0.4, H, STONE);
  for (const row of [H + 2, H + 7.4]) for (const e of [-1, 1]) for (const alongX of [true, false]) for (let a = -row + 1.5; a < row - 1.2; a += r(2.9, 3.5)) { if (rng.next() < 0.1) continue; stall(alongX ? a : e * row, 0, alongX ? e * row : a, alongX); }
  for (const w of [-6, -1.6, 2.8]) for (let a = -H + 2; a < H - 1.6; a += r(2.8, 3.3)) if (rng.next() < 0.9) stall(a, -o.deep, w, true);
  // whoever is about: from up there no more than a dark shape between the stalls
  for (let i = 0; i < 130; i++) { const row = H + r(3.6, 6), a = r(-row, row), e = rng.next() < 0.5 ? 1 : -1, onX = rng.next() < 0.5; box(onX ? a : e * row, 0.62, onX ? e * row : a, 0.2, 0.62, 0.15, CLOTHES[i % 4], 0, r(0, 3)); box(onX ? a : e * row, 1.45, onX ? e * row : a, 0.1, 0.13, 0.1, [0.1, 0.07, 0.05]); }
  for (let i = 0; i < 40; i++) { const u = r(-H + 1, H - 1), w = [-3.9, 0.5, 5][i % 3] + r(-0.6, 0.6); box(u, 0.62 - o.deep, w, 0.2, 0.62, 0.15, CLOTHES[i % 4], 0, r(0, 3)); }
  // strings of lanterns: over the well, hanging a little, and down along the stalls
  const string = (u0: number, w0: number, u1: number, w1: number, y: number, n: number, sag: number): void => { for (let i = 1; i < n; i++) { const k = i / n, red = rng.next() < 0.72; glow(u0 + (u1 - u0) * k, y - Math.sin(k * Math.PI) * sag, w0 + (w1 - w0) * k, red ? 0.62 : 0.5, red ? 0xff2a14 : 0xffb050, red ? 2.2 : 1.7); } };
  for (const w of [-7, -2.4, 2.2, 6.8]) string(-H - 0.5, w, H + 0.5, w + r(-1.5, 1.5), 3.6, 13, 1.5);
  for (const e of [-1, 1]) { string(-H - 5, e * (H + 4.7), H + 5, e * (H + 4.7), 3.9, 20, 0.4); string(e * (H + 4.7), -H - 5, e * (H + 4.7), H + 5, 3.9, 20, 0.4); }
  for (const w of [-3.8, 0.6, 5]) string(-H + 0.5, w, H - 0.5, w, 3.7 - o.deep, 10, 0.4);
  return { blocks, glows };
}
