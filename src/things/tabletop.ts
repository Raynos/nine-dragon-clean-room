// What lies on the city's tables, by each one's number: tea, noodles, a game of chess, cards and beer or folded washing, a radio and the paper. And where its stools stand.
// Origin and axes are those of the table's top. No page is needed.
import { Shape, type V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { between, bowl, can, dyed, p, pick, plain, soft, turned, type Dice, type RGB } from '../look/things/make';
import type { Form, Level } from './forms';
import type { Placed } from './ring';
import TABLES from './tables.json';

const WOOD = p('wood-dark', [1.5, 1.25, 1], { grime: 0.7 }), DARK = dyed([0.03, 0.03, 0.033], { wet: 0.4 }), STEEL = p('metal-sheet', [1.1, 1.1, 1.1], { grime: 0.6, wet: 0.3 }), CHINA = plain([0.62, 0.62, 0.58], { wet: 0.8 }), LINEN: readonly RGB[] = [[0.55, 0.52, 0.46], [0.12, 0.2, 0.34], [0.46, 0.12, 0.1], [0.5, 0.42, 0.24], [0.2, 0.33, 0.28]];
/** the looks, and the numbers a table can have: of those with cards every second one has washing instead */ export const LOOKS = 5, SORTS = 10;
const SEATS: readonly RGB[] = [[0.32, 0.03, 0.025], [0.03, 0.1, 0.26], [0.04, 0.17, 0.1], [0.36, 0.22, 0.03]];
/** where a table's stools stand from its middle (m). At tea and at chess they are drawn back, so that somebody can sit there (seats.ts); at the others they are pushed under it */
export interface Stool { x: number; z: number; /** degrees */ turn: number; hue: RGB; /** which long side: 1 is +z */ side: 1 | -1; drawnBack: boolean }
export function stools(r: Dice, look: number, /** m, half the table's width */ z: number): Stool[] {
  const drawnBack = look === 0 || look === 2; return (look % 2 ? [1] as const : [-1, 1] as const).map((side) => { const hue = pick(r, SEATS), by = between(r, 0.06, 0.13), turn = between(r, -14, 14); return { x: between(r, -0.05, 0.05), z: side * (drawnBack ? z + 0.13 + by : z - by), turn, hue, side, drawnBack }; });
}
/** the dice of a table's look: its stools come first */ export const tableDice = (seed: number): Dice => dice(seed * 53 + 3);
/** Two in five of those with noodles, cards, washing or a radio have next to nothing on them: a cup, a bowl with its chopsticks, bottle tops and shells. So nearly every fourth table of the city. (Not those with tea or chess: there people sit) */
export const isBare = (no: number): boolean => { const look = (no * 7 + (no >> 5)) % LOOKS; return look !== 0 && look !== 2 && (Math.imul(no, 0x9e3779b1) >>> 20) % 12 < 5; };
/** what is left on one of those */ export const LEFT = 6;
function leaves(s: Shape, seed: number, y: number, near: boolean): void {
  const r = dice(seed * 41 + 7), x = between(r, -0.14, 0.14), z = between(r, -0.18, 0.18), n = near ? 12 : 5;
  if (seed % 3 === 0) { bowl(s, [x, y, z], 0.032, 0.045, CHINA, CHINA, n); if (near) { turned(s, [x, y + 0.012, z], [[0.02, 0], [0, 0.001]], plain([0.12, 0.07, 0.02], { wet: 1 }), 8); s.at([-x, y, -z], r() * 180, () => s.box([-0.07, 0, -0.045], [0.07, 0.004, 0.045], plain([0.42, 0.4, 0.35]), { skip: 'y' })); } return; }
  if (seed % 3 === 1) { bowl(s, [x, y, z], 0.075, 0.058, CHINA, CHINA, n); if (near) for (const o of [-0.007, 0.007]) s.tube([[x - 0.12, y + 0.062, z + o], [x + 0.1, y + 0.062, z + o * 2.2 + 0.02]], 0.0035, WOOD, 4); return; }
  turned(s, [x, y, z], [[0.05, 0], [0.056, 0.025], [0.045, 0.024], [0.04, 0.008], [0, 0.008]], plain([0.28, 0.28, 0.26], { wet: 0.7 }), n); if (near) for (let i = 0; i < 9; i++) { const a = i * 2.4 + seed, d = 0.075 + 0.02 * i * r(); turned(s, [x + Math.cos(a) * d, y, z + Math.sin(a) * d], [[0.013, 0], [0.012, 0.005], [0, 0.006]], plain(pick(r, [[0.5, 0.42, 0.2], [0.4, 0.05, 0.04], [0.3, 0.2, 0.1]] as const), { wet: 0.4 }), 6); }
}
/** Lays on `s`, whose table's top is y over its middle, what belongs to the table of `seed`. `r`: its dice, after the stools */
export function lays(s: Shape, r: Dice, seed: number, y: number, near: boolean): void {
  const look = seed % LOOKS, folded = seed % SORTS === 8, n = near ? 12 : 6;
  const cup = (cx: number, cz: number, tea: RGB = [0.22, 0.12, 0.03]): void => { bowl(s, [cx, y, cz], 0.032, 0.045, CHINA, CHINA, near ? 10 : 5); if (near) turned(s, [cx, y + 0.032, cz], [[0.027, 0], [0, 0.001]], plain(tea, { wet: 1 }), 8); };
  const dish = (cx: number, cz: number, q: number, in_: RGB): void => { bowl(s, [cx, y, cz], q, q * 0.75, CHINA, CHINA, n); turned(s, [cx, y + q * 0.48, cz], [[q * 0.85, 0], [0, 0.004]], plain(in_, { wet: 1 }), near ? 10 : 5); };
  const bottle = (cx: number, cz: number, c: RGB, high = 0.24): void => { turned(s, [cx, y, cz], [[0.031, 0], [0.032, high * 0.6], [0.012, high * 0.78], [0.012, high], [0, high]], plain(c, { wet: 1 }), near ? 9 : 5); };
  if (look === 0) {
    const pot = dyed([0.12, 0.05, 0.03], { wet: 0.8 }); turned(s, [-0.05, y, 0.04], [[0.045, 0], [0.075, 0.035], [0.07, 0.075], [0.035, 0.1], [0.03, 0.104], [0.012, 0.112], [0.012, 0.125], [0, 0.127]], pot, n); if (near) { s.tube([[0.015, y + 0.04, 0.04], [0.06, y + 0.06, 0.04], [0.085, y + 0.1, 0.04]], 0.01, pot, 6); s.tube([[-0.11, y + 0.075, 0.04], [-0.16, y + 0.075, 0.04], [-0.16, y + 0.03, 0.04], [-0.12, y + 0.025, 0.04]], 0.007, pot, 5); }
    cup(0.12, -0.17); cup(-0.14, -0.2); cup(0.15, 0.23); turned(s, [0.02, y, -0.05], [[0.06, 0], [0.075, 0.01], [0, 0.006]], CHINA, n);
  }
  if (look === 1) { dish(-0.08, -0.17, 0.08, [0.34, 0.2, 0.06]); dish(0.1, 0.16, 0.08, [0.3, 0.13, 0.05]); dish(0.14, -0.1, 0.045, [0.2, 0.02, 0.01]); if (near) { for (const [cx, cz] of [[-0.08, -0.17], [0.1, 0.16]] as const) for (const o of [-0.008, 0.008]) s.tube([[cx - 0.11, y + 0.066, cz + 0.03 + o], [cx + 0.1, y + 0.066, cz - 0.02 + o * 2]], 0.0035, WOOD, 4); } bottle(-0.2, 0.08, [0.03, 0.012, 0.006], 0.17); can(s, [-0.19, y, 0.2], 0.045, 0.1, plain([0.5, 0.48, 0.45]), near ? 10 : 6); }
  if (look === 2) {
    const wood = p('wood-planks', [1.9, 1.5, 1], { grime: 0.3 }); s.box([-0.2, y, -0.22], [0.2, y + 0.018, 0.22], wood, near ? { bevel: 0.004 } : { skip: 'y' }); const step = 0.048, ink = plain([0.03, 0.02, 0.015]); if (near) { for (let i = 0; i < 9; i++) s.box([-0.192 + i * step - 0.001, y + 0.018, -0.205], [-0.192 + i * step + 0.001, y + 0.0188, 0.205], ink, { skip: 'yxXzZ' }); for (let j = 0; j < 9; j++) s.box([-0.192, y + 0.018, -0.2 + j * 0.05 - 0.001], [0.192, y + 0.0188, -0.2 + j * 0.05 + 0.001], ink, { skip: 'yxXzZ' }); }
    const taken = new Set<number>(); for (let i = 0; i < (near ? 17 : 7); i++) { const red = i % 2 === 0, col = Math.floor(r() * 9), line = red ? Math.floor(r() * 5) : 4 + Math.floor(r() * 5), field = col * 9 + line; if (taken.has(field)) continue; taken.add(field); turned(s, [-0.192 + col * step, y + 0.018, -0.2 + line * 0.05], [[0.02, 0], [0.021, 0.012], [0.015, 0.014], [0, 0.014]], plain(red ? [0.36, 0.05, 0.03] : [0.05, 0.05, 0.045], { wet: 0.4 }), near ? 9 : 5); } cup(0.24, 0.29); cup(-0.24, -0.29);
  }
  if (look === 3 && !folded) { for (const [cx, cz] of [[-0.18, 0.2], [0.2, 0.05], [0.16, -0.24]] as const) bottle(cx, cz, [0.02, 0.09, 0.03]); if (near) for (let i = 0; i < 16; i++) { const cx = between(r, -0.17, 0.17), cz = between(r, -0.24, 0.2); s.at([cx, y + 0.001 + i * 0.0006, cz], r() * 180, () => s.box([-0.029, 0, -0.043], [0.029, 0.0008, 0.043], plain(i % 4 ? [0.58, 0.55, 0.48] : [0.3, 0.035, 0.03]), { skip: 'y' })); } turned(s, [-0.02, y, -0.02], [[0.05, 0], [0.056, 0.025], [0.045, 0.024], [0.04, 0.008], [0, 0.008]], plain([0.28, 0.28, 0.26], { wet: 0.7 }), n); }
  if (look === 4) { const box = dyed([0.17, 0.05, 0.03], { wet: 0.4 }); s.box([-0.2, y, 0.08], [0.1, y + 0.17, 0.18], box, near ? { bevel: 0.01 } : { skip: 'y' }); if (near) { s.box([-0.19, y + 0.03, 0.072], [-0.04, y + 0.15, 0.08], plain([0.2, 0.16, 0.09]), { skip: 'Z' }); turned(s, [0.05, y + 0.17, 0.13], [[0.004, 0], [0.003, 0.28], [0, 0.28]], STEEL, 5); for (const e of [0, 1]) s.box([-0.02, y + 0.05 + e * 0.055, 0.07], [0.08, y + 0.085 + e * 0.055, 0.08], DARK, { skip: 'Z' }); } s.at([0.02, y + 0.002, -0.17], 17, () => { s.box([-0.19, 0, -0.13], [0.19, 0.006, 0.13], plain([0.42, 0.4, 0.35]), { skip: 'y' }); if (near) for (let i = 0; i < 5; i++) s.box([-0.17 + i * 0.07, 0.006, -0.11], [-0.115 + i * 0.07, 0.0064, 0.1], plain([0.24, 0.23, 0.21]), { skip: 'yxXzZ' }); }); cup(0.2, 0.1); }
  if (folded) {
    // washing, folded and stacked, a shirt over the edge of one heap, and the iron that was used on it
    for (const [cx, cz, many, w, d] of [[-0.08, -0.17, 5, 0.25, 0.2], [0.09, 0.13, 4, 0.23, 0.19]] as const) { let up = y; for (let i = 0; i < many; i++) { const t = between(r, 0.024, 0.04), hue = pick(r, LINEN), c = plain(hue), dark = plain([hue[0] * 0.55, hue[1] * 0.55, hue[2] * 0.55]), a = w * between(r, 0.86, 1), b = d * between(r, 0.86, 1); s.at([cx + between(r, -0.008, 0.008), up, cz + between(r, -0.008, 0.008)], between(r, -7, 7), () => { soft(s, [0, 0, 0], [a, t, b], c, i + seed, near ? 16 : 8, 5); if (near) for (const f of [0.36, 0.66]) s.tube([[-a * 0.42, t * f, b * 0.492], [0, t * (f + 0.03), b * 0.5], [a * 0.42, t * f, b * 0.492]], 0.0016, dark, 3); }); up += t * 0.82; } }
    s.at([-0.19, y, 0.17], 28, () => { s.box([-0.045, 0, -0.085], [0.045, 0.022, 0.07], STEEL, near ? { bevel: 0.008 } : { skip: 'y' }); s.box([-0.035, 0.022, -0.075], [0.035, 0.05, 0.055], plain([0.05, 0.05, 0.055], { wet: 0.4 }), near ? { bevel: 0.01 } : {}); if (near) s.tube([[0, 0.05, -0.06], [0, 0.095, -0.05], [0, 0.1, 0.03], [0, 0.05, 0.045]], 0.011, plain([0.18, 0.05, 0.03], { wet: 0.4 }), 6); });
  }
}
/** m, how high anything on a table reaches */ export const HIGH = 0.48;
/** only what lies on it: the table itself is the city's own. Its box stands on the top */
export function laid(w: number, seed: number, level: Level): Form { const s = new Shape(); if (level !== 2) { const r = tableDice(seed % LOOKS); stools(r, seed % LOOKS, w / 2); lays(s, r, seed % SORTS, -HIGH / 2, level === 0); } return { tin: s }; }
/** and only what was left on a bare one */
export function left(seed: number, level: Level): Form { const s = new Shape(); if (level !== 2) leaves(s, seed, -HIGH / 2, level === 0); return { tin: s }; }
/** the numbers of what lies on the tables: behind the walls' */ const FIRST = 6_000_000;
/** on every table of the city: its number there, its middle, its turn, its length and width */
export const tableTops = (): Placed[] => (TABLES as unknown as readonly (readonly [number, number, number, number, number, number, number])[]).map(([no, x, y, z, yaw, l, w]) => ({ no: FIRST + no, kind: 'table', own: isBare(no) ? 'left on a table' : 'on a table', cell: '99,99,99', x, y: y + HIGH / 2, z, l, h: HIGH, w, yaw, tint: 0xffffff, boxes: [], dyes: [], as: 0 }) as unknown as Placed);
/** which of the ten a table is: the same rule as every thing's (painters/things.ts, turnOf) */ export const sortOf = (no: number): number => (no * 7 + (no >> 5)) % SORTS;
