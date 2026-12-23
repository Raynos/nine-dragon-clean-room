// The supper hall of the First Station, for the city and for missions 12 and 13 alike, in the city's metres. The walls, piers, floors and steps are the
// city's own and solid already; here they get their surfaces, and what a town that hides has put between them.
import { hash2 } from '../../core/rng';
import { WARM, balcony, door, shop, shutFront, window } from '../../look/parts/parts';
import { ROOMS } from '../../look/parts/panes';
import type { Lamp } from '../../look/parts/shape';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { BOARD, BUNKS, BUNKS_FREE, CABLE, DOORS, FLOOR as F, FORE, HALL, HALF, PHONE, PIERS, ROOF, ROWS, SHOPS, STORES, TABLE, TRUNK, WARM_WALL_OPEN } from './where';
import { mended } from './mended';
import { stair } from './stair';
import { dress, lines } from './dressing';

const STONE: Paint = { scan: 'concrete-cast', tint: [0.86, 0.74, 0.58], wet: 0.12, grime: 0.75 }, FOOT: Paint = { ...STONE, tint: [0.46, 0.4, 0.33], wet: 0.35, grime: 1 }, ROCK: Paint = { scan: 'concrete-dark', tint: [0.5, 0.45, 0.38], wet: 0.4, grime: 0.9 };
const PAVING: Paint = { ...P.paving, tint: [0.72, 0.66, 0.56], wet: 0.25 }, TREAD: Paint = { ...P.paving, tint: [0.86, 0.79, 0.66], wet: 0.1 }, BRONZE: Paint = { scan: 'plain', tint: [0.36, 0.2, 0.08], metal: 1, wet: 0.5 }, RUBBER: Paint = { scan: 'plain', tint: [0.035, 0.033, 0.03], wet: 0.35 };
const BULB: Paint = { scan: 'plain', tint: WARM, glow: 0.8 }, SACK: Paint = { scan: 'plain', tint: [0.42, 0.34, 0.22] }, BOWL: Paint = { ...P.counter, tint: [0.85, 0.88, 0.86] }, SOUP: Paint = { scan: 'plain', tint: [0.3, 0.14, 0.04], wet: 1 }, STICK: Paint = { scan: 'plain', tint: [0.3, 0.13, 0.06] };
const CLOTHS: readonly (readonly [number, number, number])[] = [[0.42, 0.1, 0.07], [0.12, 0.22, 0.3], [0.5, 0.42, 0.28], [0.14, 0.26, 0.18], [0.5, 0.28, 0.1]];
/** walls, roof, piers, floors and steps. `alone`: the hall stands somewhere without the city, which has all of this solid already */
export function stone(s: Set4, alone = false): void {
  const SEEN = { ghost: !alone }, { x0, x1, z0, z1 } = HALL, ground = (a: V3, b: V3, paint: Paint): void => { s.box(a[0], b[0], a[1], b[1], a[2], b[2], paint, { ...SEEN, tone: 'floor', clear: true }); }, w = (a: number, b: number, y0: number, y1: number, c: number, d: number, p: Paint = STONE): void => s.box(a, b, y0, y1, c, d, p, SEEN);
  // (each long wall in two layers: the lower one stands behind the shops and the bunks)
  w(x0 - 2.1, x0 - 1.5, F - 0.3, F + 3.4, z0 - 1.2, z1 + 1.2, ROCK); w(x0 - 2.1, x0, F + 3.4, ROOF, z0 - 1.2, z1 + 1.2); w(x1 + 1.5, x1 + 2.1, F - 0.3, F + 3.4, z0 - 2.4, z1 + 1.2, ROCK); w(x1, x1 + 2.1, F + 3.4, ROOF, z0 - 2.4, z1 + 1.2);
  let at: number = z0; for (const [side, list] of [[-1, SHOPS.west], [1, SHOPS.east]] as const) {
    at = side < 0 ? z0 : z0 - 2.4; const x = side < 0 ? x0 : x1; for (const [z, wide] of [...list, [z1 + 0.6, 0] as const]) { if (z - wide / 2 > at) w(Math.min(x, x + side * 1.5), Math.max(x, x + side * 1.5), F - 0.3, F + 3.4, at, z - wide / 2); at = z + wide / 2; }
  }
  w(x0, FORE.x0, F - 0.3, ROOF, z0 - 1.2, z0); w(x1 + 1.2, FORE.x1 + 0.4, F - 0.3, ROOF, FORE.z1, FORE.z1 + 1.2);
  // the south wall: the front door in the west, the warm wall's door in the east
  w(x0, -77.5, F - 0.3, 15.6, z1, z1 + 1.2); w(-72.5, -59.2, F - 0.3, 15.6, z1, z1 + 1.2); w(-56.8, x1, F - 0.3, 15.6, z1, z1 + 1.2); w(-59.2, -56.8, F + 2.6, 15.6, z1, z1 + 1.2); w(x0, x1, 15.6, ROOF, z1, z1 + 1.2);
  w(x0 - 1.2, FORE.x1 + 0.4, ROOF, ROOF + 0.6, FORE.z0 - 1, z1 + 1.2, ROCK);
  // rock at both sides of the nave's end, where the city has none: solid too
  // (6 cm before the city's own rock, which has lit windows painted on it)
  s.box(FORE.x0 - 1.2, FORE.x0 + 0.06, F - 2, ROOF, FORE.z0 - 3.6, z0 - 1.2, ROCK); s.box(FORE.x1 - 0.06, FORE.x1 + 1.2, F - 2, ROOF, FORE.z0 - 3.6, FORE.z1 + 1.2, ROCK);
  for (const x of ROWS) for (const z of PIERS) pier(s, x, z, alone); for (const x of [-68.6, -59.5, -46.5, -37.4]) pier(s, x, -51.75, alone);
  ground([x0, F - 0.4, z0], [x1, F, 0], PAVING); ground([FORE.x0, F - 0.4, FORE.z0 - 1], [FORE.x1, F, z0], PAVING); ground([-63.4, F - 0.4, 0], [x1, F, z1 + 1.2], PAVING);
  for (let i = 0; i < 17; i++) { const y = F + (2.8 / 17) * (i + 1); ground([x0, y - 0.3, 0.02 + 0.3 * i], [-63.4, y, i < 16 ? 0.34 + 0.3 * i : z1], TREAD); s.shape.box([-63.42, F, 0.02 + 0.3 * i], [-63.4, y, i < 16 ? 0.32 + 0.3 * i : z1], STONE); }
  for (let i = 0; i < 17; i++) { const y = 10 + (2.9 / 17) * (i + 1), z = 6 + (4.8 / 17) * i; ground([-77.5, y - 0.3, z], [-72.5, y, i < 16 ? z + 0.3 : 12], TREAD); }
  // the wooden wall with Captain Yip's doors, standing open to this side: not where the city has them, so that he looks down the tables from them
  const PLANK: Paint = { ...P.planks, tint: [0.62, 0.44, 0.28] }, wood = (a: number, b: number, y0: number, y1: number, from = -59.4, to = -58.6): void => { for (let x = a; x < b - 0.01; x += 0.62) s.box(x, Math.min(b, x + 0.6), y0, y1, from, to + 0.06 * hash2(Math.round(x * 9), 4), PLANK, SEEN); };
  // (four piers of the nave stand in it and a finger out of it. They end outside this hall, so the city draws them, bare: the planks go on before them, right behind the rails)
  for (const x of [-68.6, -59.5, -46.5, -37.4]) { const a = Math.max(x - 1.83, FORE.x0), b = Math.min(x + 1.83, FORE.x1); w(a, b, F - 0.3, 24, -58.52, -58.42, { ...PLANK, tint: [0.2, 0.14, 0.09] }); wood(a, b, F - 0.3, 24, -58.42, -58.37); w(a, b, 24, ROOF, -58.52, -58.37); }
  const { x: d, half: o } = DOORS, DARK: Paint = { ...PLANK, tint: [0.2, 0.14, 0.09] }; for (const [a, b, y] of [[-69, d - o, F - 0.3], [d + o, -37, F - 0.3], [d - o, d + o, 10.6]] as const) w(a, b, y, 24, -59.5, -59.42, DARK); /* (or the day shows between two boards) */ wood(-69, d - o, F - 0.3, 24); wood(d + o, -37, F - 0.3, 24); wood(d - o, d + o, 10.6, 24); for (const [a, b, y] of [[-69, d - o, F - 0.3], [d + o, -37, F - 0.3], [d - o, d + o, 10.6]] as const) s.box(a, b, y, 24, -59.5, -58.5, P.planks, { unseen: true });
  for (const y of [9.2, 14, 19]) for (const [a, b] of [[FORE.x0, d - o - 0.05], [d + o + 0.05, FORE.x1]] as const) s.shape.box([a, y, -58.55], [b, y + 0.3, -58.3], P.wood, { bevel: 0.02 });
  for (const e of [-1, 1]) { const x = d + e * (o + 0.03); s.box(x - 0.06, x + 0.06, F, 10.5, -58.4, -56.7, P.red, { bevel: 0.02 }); s.shape.box([x - 0.09, F + 1, -57], [x + 0.09, F + 1.3, -56.9], P.brass); }
}
/** While there is nothing for him behind them: the doors to the wheels' nave are shut, the front is boarded up outside its threshold, and so is the way down to the Black Streets */
function screen(s: Set4): void {
  const { x: d, half: o } = DOORS, z = -58.95; s.box(d - o, d + o, F, 10.6, z - 0.15, z + 0.15, P.planks, { unseen: true });
  for (const e of [-1, 1]) { const a = Math.min(d, d + e * o) + 0.015, b = Math.max(d, d + e * o) - 0.015; s.shape.box([a, F + 0.02, z - 0.07], [b, 10.55, z + 0.07], P.red, { bevel: 0.02 }); for (const y of [F + 0.5, F + 2.6]) s.shape.box([a + 0.08, y, z + 0.07], [b - 0.08, y + 0.2, z + 0.12], P.wood, { bevel: 0.015 }); s.shape.box([d + e * 0.2 - 0.05, F + 1, z + 0.07], [d + e * 0.2 + 0.05, F + 1.35, z + 0.15], P.brass, { bevel: 0.02 }); }
  s.shape.box([d - 1.5, F + 1.65, z + 0.12], [d + 1.5, F + 1.82, z + 0.26], P.wood, { bevel: 0.02 }); s.lamp([d, F + 3.9, z + 1.2], WARM, 16, 9);
  // a shade on an arm out of the planks, over whoever sits against them (One Bed, Two Men): before their faces, not over their hats
  const sx = -52.95, sy = F + 2.4, sz = -57.1; s.shape.tube([[sx, sy + 0.12, -58.4], [sx, sy + 0.34, -57.9], [sx, sy + 0.34, sz - 0.1], [sx, sy + 0.2, sz]], 0.016, P.iron, 6); s.shape.tube([[sx, sy + 0.2, sz], [sx, sy + 0.12, sz]], 0.06, P.iron, 10, true); s.shape.tube([[sx, sy + 0.12, sz], [sx, sy + 0.09, sz]], 0.19, P.iron, 16, true);
  s.shape.tube([[sx, sy + 0.08, sz], [sx, sy, sz]], 0.045, { scan: 'plain', tint: [1, 0.6, 0.31], glow: 0.8 }, 10, true); s.lamp([sx, sy - 0.05, sz], WARM, 8, 7);
  // (over the wooden wall one would see the empty nave)
  s.box(FORE.x0 - 0.1, FORE.x1 + 0.1, 24, ROOF, z - 0.5, z - 0.1, ROCK, { ghost: true });
  const at = 12.02, low = 12.7; s.box(-77.6, -72.4, low, 15.7, at, at + 0.2, P.planks, { unseen: true });
  for (let i = 0; i < 9; i++) { const r = hash2(i, 77); s.shape.box([-77.6 + i * 0.578, low, at + 0.02 * r], [-77.04 + i * 0.578, 15.7, at + 0.12], { ...P.planks, tint: [0.6 - 0.16 * r, 0.44 - 0.1 * r, 0.3] }, { bevel: 0.01 }); } for (const y of [13.3, 14.9]) s.shape.box([-77.6, y, at - 0.1], [-72.4, y + 0.24, at], P.iron, { bevel: 0.02 });
}
/** the door in the warm wall, planks with iron across them, as long as the stair behind it (stair.ts) leads into a shut street */
export function warmDoor(s: Set4): void {
  s.box(-59.3, -56.7, F, F + 2.7, 7.12, 7.4, P.planks, { unseen: true });
  for (let i = 0; i < 8; i++) { const r = hash2(i, 91); s.shape.box([-59.2 + i * 0.3 + 0.006, F + 0.02, 7.14 + 0.015 * r], [-58.9 + i * 0.3 - 0.006, F + 2.6, 7.3], { ...P.planks, tint: [0.42 - 0.1 * r, 0.3 - 0.07 * r, 0.2] }, { bevel: 0.01 }); }
  s.shape.box([-59.2, F, 7.28], [-56.8, F + 2.6, 7.36], P.planks); for (const y of [0.4, 1.25, 2.1]) s.shape.box([-59.16, F + y, 7.09], [-56.84, F + y + 0.09, 7.14], P.iron, { bevel: 0.01 });
}
const BANNERS: readonly V3[] = [[0.095, 0.016, 0.011], [0.13, 0.06, 0.012], [0.012, 0.024, 0.05], [0.08, 0.014, 0.015]];
/** A frayed cloth with one picture sewn on, the same from both sides: what is to be had below. 0 bowl, 1 scissors, 2 needle, 3 fish. [0, 0, 0] is the middle of its upper edge */
function banner(s: Set4, what: number, seed: number): void {
  const cloth: Paint = { ...P.cloth, tint: BANNERS[what]! }, sewn: Paint = { ...P.cloth, tint: what === 1 ? [0.07, 0.06, 0.05] : [0.32, 0.26, 0.18] }, w = 0.56;
  const line = (r: number, ...p: readonly (readonly [number, number])[]): void => s.shape.tube(p.map(([x, y]): V3 => [x, y, 0]), r, sewn, 5), round = (x: number, y: number, a: number, b: number, from = 0, to = 2): (readonly [number, number])[] => Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (from + ((to - from) * i) / 12); return [x + a * Math.cos(t), y + b * Math.sin(t)] as const; });
  s.shape.box([-w, -1.3, -0.012], [w, 0, 0.012], cloth); s.shape.box([-w, -0.06, -0.02], [w, 0.02, 0.02], cloth);
  for (let i = 0; i < 9; i++) { const x = -w + (i * 2 * w) / 9, r = hash2(i, seed); s.shape.box([x + 0.008, -1.36 - 0.26 * r, -0.01], [x + (2 * w) / 9 - 0.012 * r, -1.3, 0.01], cloth); }
  if (what === 0) { line(0.03, ...round(0, -0.72, 0.36, 0.34, 1, 2)); line(0.035, [-0.4, -0.72], [0.4, -0.72]); line(0.03, [-0.14, -1.09], [0.14, -1.09]); for (const x of [-0.16, 0, 0.16]) line(0.018, [x, -0.6], [x + 0.05, -0.5], [x - 0.03, -0.4], [x + 0.03, -0.28]); }
  if (what === 1) for (const e of [-1, 1]) { line(0.03, [-0.17 * e, -0.2], [0, -0.66], [0.13 * e, -0.88]); line(0.026, ...round(0.18 * e, -1.02, 0.12, 0.15)); }
  if (what === 2) { line(0.036, [-0.16, -1.12], [0.14, -0.36]); line(0.024, ...round(0.175, -0.26, 0.055, 0.1)); line(0.022, [0.19, -0.27], [0.36, -0.36], [0.4, -0.55], [0.27, -0.72], [0.26, -0.9], [0.4, -1.1]); }
  if (what === 3) { line(0.028, ...round(-0.06, -0.68, 0.32, 0.2)); line(0.028, [0.25, -0.68], [0.45, -0.5], [0.41, -0.68], [0.45, -0.86], [0.25, -0.68]); line(0.03, [-0.25, -0.63], [-0.23, -0.63]); for (const x of [-0.12, 0.02, 0.14]) line(0.014, ...round(x - 0.06, -0.68, 0.06, 0.13, -0.5, 0.5)); }
}
/** washing from pier to pier, high over the tables, and the board with a tag for every table, red for who has eaten */
export function life(s: Set4): void {
  const x0 = -71.6, x1 = -63.4;
  PIERS.forEach((z, i) => {
    for (const [k, y] of [4.7, 6.8, 9.4, 12.6, 16].entries()) {
      if (hash2(i, k + 5) < 0.3) continue; const m = z + (k % 2 ? 0.9 : -0.9), at = (t: number): number => F + y - 1.2 * t * (1 - t); s.shape.tube(Array.from({ length: 7 }, (_, q): V3 => [x0 + ((x1 - x0) * q) / 6, at(q / 6), m]), 0.012, P.iron, 4);
      // (the lowest line is the one he sees: four pictures, and a little washing between them)
      if (!k) for (let q = 0; q < 4; q++) { const t = 0.14 + q * 0.24; s.shape.at([x0 + (x1 - x0) * t, at(t), m], 0, () => banner(s, (q + i) % 4, q + i * 7)); }
      for (let q = 0; q < 9; q++) { const t = k ? (q + 0.7) / 9.6 : 0.26 + q * 0.24, r = hash2(q + i * 11, k), x = x0 + (x1 - x0) * t; if (r < 0.3 || (!k && q > 2)) continue; const c = CLOTHS[(q * 3 + k + i) % CLOTHS.length]!, w = (0.13 + 0.26 * hash2(q, i + k * 5)) * (k ? 1 : 0.5), long = (0.45 + 1.1 * hash2(k + q * 3, i)) * (k ? 1 : 0.5), old = (v: number): number => 0.12 + v * 0.42, tint: readonly [number, number, number] = r > 0.55 ? (k ? [0.27, 0.25, 0.22] : [0.42, 0.39, 0.33]) : [old(c[0]), old(c[1]), old(c[2])];
        for (const [e, f] of r > 0.8 ? [[-1, -0.12], [0.12, 1]] as const : [[-1, 1]] as const) s.shape.box([x + e * w, at(t) - long, m - 0.012], [x + f * w, at(t) - 0.22, m + 0.012], { ...P.cloth, tint }); s.shape.box([x - w, at(t) - 0.24, m - 0.014], [x + w, at(t), m + 0.014], { ...P.cloth, tint }); }
    }
  });
  s.shape.at([-63.44, F + 1.1, -9.5], -90, () => {
    s.shape.box([-1.2, 0, 0], [1.2, 1.5, 0.05], P.wood, { bevel: 0.02 }); s.shape.lamp({ at: [0, 1.9, 0.6], colour: WARM, power: 7, reach: 4, kind: 'lamp' });
    for (let i = 0; i < 60; i++) { const x = -1.08 + (i % 12) * 0.182, y = 0.12 + Math.floor(i / 12) * 0.27; s.shape.box([x, y, 0.05], [x + 0.12, y + 0.2, 0.062], { scan: 'plain', tint: hash2(i, 8) < 0.6 ? [0.5, 0.06, 0.04] : [0.62, 0.52, 0.34] }); }
  });
}
/** a pier, darker at its foot where hands and shoulders go by, with a stone ring at two heights */
function pier(s: Set4, x: number, z: number, alone: boolean): void {
  const h = HALF; s.box(x - h, x + h, F, ROOF, z - h, z + h, STONE, { ghost: !alone, bevel: 0.08 }); s.shape.box([x - h - 0.03, F, z - h - 0.03], [x + h + 0.03, F + 0.34, z + h + 0.03], FOOT, { bevel: 0.03 });
  for (const y of [F + 7.4, F + 22]) s.shape.box([x - h - 0.12, y, z - h - 0.12], [x + h + 0.12, y + 0.5, z + h + 0.12], FOOT, { bevel: 0.05 });
}

/** the long tables with their benches, laid for supper */
export function tables(s: Set4): void {
  const { high, half, bench, seat } = TABLE;
  // where the soup is given out, at the head of the tables: the kitchen stands behind it
  s.box(-67.5, -63.7, F, F + 0.8, -3.25, -2.75, P.planks, { clear: true }); s.box(-67.6, -63.6, F + 0.8, F + 0.86, -3.35, -2.65, P.wood, { clear: true, bevel: 0.015 });
  for (let i = 0; i < 9; i++) for (let k = 0; k < 2 + (i % 3); k++) s.shape.tube([[-65.9 + (i % 5) * 0.2, F + 0.86 + k * 0.045, -3.18 + Math.floor(i / 5) * 0.2], [-65.9 + (i % 5) * 0.2, F + 0.91 + k * 0.045, -3.18 + Math.floor(i / 5) * 0.2]], 0.07, BOWL, 8);
  for (const x of TABLE.rows) for (const [a, b] of TABLE.lengths) {
    s.box(x - half, x + half, F + high - 0.06, F + high, a, b, P.wood, { clear: true, bevel: 0.015 }); for (const e of [-1, 1]) s.box(x + e * bench - 0.16, x + e * bench + 0.16, F + seat - 0.05, F + seat, a, b, P.planks, { clear: true, bevel: 0.012 });
    for (let z = a + 0.5; z < b; z += 1.83) { s.shape.box([x - half + 0.06, F, z - 0.04], [x + half - 0.06, F + high - 0.06, z + 0.04], P.wood); for (const e of [-1, 1]) s.shape.box([x + e * bench - 0.13, F, z - 0.03], [x + e * bench + 0.13, F + seat - 0.05, z + 0.03], P.wood); }
    for (let z = a + 0.4, i = 0; z < b - 0.2; z += 0.62, i++) for (const e of [-1, 1]) {
      const r = hash2(Math.round(z * 100), x * 10 + e), y = F + high, u = x + e * 0.24; if (r < 0.12) continue; s.shape.tube([[u, y, z], [u, y + 0.065, z]], 0.07, BOWL, 8); s.shape.box([u - 0.055, y + 0.05, z - 0.055], [u + 0.055, y + 0.069, z + 0.055], SOUP);
      for (const q of [0, 0.025]) s.shape.box([u - 0.1, y, z + 0.12 + q], [u + 0.1, y + 0.008, z + 0.128 + q], STICK);
    }
    // a pot in the middle of each length
    const m = (a + b) / 2; s.shape.tube([[x, F + high, m], [x, F + high + 0.26, m]], 0.19, P.black, 14); s.shape.box([x - 0.12, F + high + 0.22, m - 0.12], [x + 0.12, F + high + 0.265, m + 0.12], SOUP);
  }
}
/** bulbs on strings from pier to pier over the tables; every second one is counted as a lamp */
export function bulbs(s: Set4): void {
  const string = (a: V3, b: V3, n: number, power: number): void => {
    const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.7 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; s.shape.tube(Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.012, RUBBER, 4);
    for (let i = 1; i <= n; i++) { const [x, y, z] = at(i / (n + 1)); s.shape.box([x - 0.05, y - 0.2, z - 0.05], [x + 0.05, y - 0.06, z + 0.05], BULB, { bevel: 0.03 }); if (i % 2) s.shape.lamp({ at: [x, y - 0.3, z], colour: WARM, power, reach: 10, kind: 'lamp' }); }
  };
  PIERS.forEach((z, i) => { string([-71.6, F + 5.2, z], [-63.4, F + 5.2, z], 5, 15); const n = PIERS[i + 1]; if (n !== undefined) { string([-71.6, F + 5.2, z + HALF], [-63.4, F + 5.4, n - HALF], 3, 13); string([-75.2, F + 4.4, z], [-75.2, F + 4.4, n], 1, 10); string([-59.8, F + 4.4, z], [-59.8, F + 4.4, n], 1, 10); } });
  string([-66.8, F + 5, -51.75], [-61.3, F + 5, -51.75], 3, 14); string([-57.7, F + 5, -51.75], [-48.3, F + 5, -51.75], 5, 14); string([-44.7, F + 5, -51.75], [-39.2, F + 5, -51.75], 3, 12);
  // far up only a few, so that one sees how high the hall is
  for (const z of [PIERS[1], PIERS[3], PIERS[5]]) for (const x of [-71.4, -63.6]) { s.shape.box([x - 0.12, F + 22.6, z - 0.12], [x + 0.12, F + 22.9, z + 0.12], BULB, { bevel: 0.04 }); s.shape.lamp({ at: [x, F + 22.4, z], colour: [1, 0.5, 0.2], power: 34, reach: 24, kind: 'lamp' }); }
}
/** shopfronts at the foot of both long walls, and over them the homes: window over window, the higher the darker */
/** a store with its shutter down, and what is kept from the tables stacked before it */
/** the rice as mission 12 has it, whose hall stands without the art catalogue. In the city it is art (STORED in dressing.ts); what is solid of it is the same */
export function sacks(s: Set4): void {
  for (const i of STORES.shut) { const x = HALL.x1, [z, wide] = SHOPS.east[i]!; for (let i = 0; i < 12; i++) { const row = i < 6 ? 0 : i < 10 ? 1 : 2, k = i - [0, 6, 10][row]!, u = z - wide / 2 + 0.4 + row * 0.33 + k * 0.62; s.shape.at([x - 0.32, F + row * 0.27, u], 90 + (hash2(i, z) - 0.5) * 14, () => s.shape.box([-0.3, 0, -0.24], [0.3, 0.28, 0.24], SACK, { bevel: 0.1 })); } }
  for (let i = 0; i < 11; i++) { const row = i < 5 ? 0 : i < 9 ? 1 : 2, k = i - [0, 5, 9][row]!, u = -63 + row * 0.35 + k * 0.7; s.shape.at([u + 0.3, F + row * 0.27, 4.2], (hash2(i, 3) - 0.5) * 16, () => s.shape.box([-0.33, 0, -0.24], [0.33, 0.28, 0.24], SACK, { bevel: 0.1 })); }
}
function store(s: Set4, x: number, z: number, wide: number): void {
  s.shape.at([x, F, z], -90, () => shutFront(s.shape, { wide, high: 3.05, tint: [0.4, 0.36, 0.3] })); s.box(x + 0.1, x + 0.3, F, F + 3.4, z - wide / 2, z + wide / 2, ROCK, { unseen: true });
  s.solids.push({ x: x - 0.43, y: F + 0.45, z, hx: 0.43, hy: 0.45, hz: wide / 2 - 0.1, tone: 'wall' }); s.shape.lamp({ at: [x - 1, F + 2.9, z], colour: WARM, power: 9, reach: 6, kind: 'lamp' }); s.shape.box([x - 0.12, F + 2.95, z - 0.05], [x - 0.02, F + 3.1, z + 0.05], BULB, { bevel: 0.03 });
}
export function homes(s: Set4): void {
  const kinds = [ROOMS.noodles, ROOMS.tailor, ROOMS.herbs, ROOMS.repairs, ROOMS.tea, ROOMS.kitchen, ROOMS.goods, ROOMS.workshop];
  for (const [x, turn, list, k0] of [[HALL.x0, 90, SHOPS.west, 0], [HALL.x1, -90, SHOPS.east, 3]] as const) {
    list.forEach(([z, wide], i) => { if (list === SHOPS.east && (STORES.shut as readonly number[]).includes(i)) { store(s, x, z, wide); return; } s.shape.at([x, F, z], turn, () => shop(s.shape, { wide, high: 3.2, room: kinds[(i + k0) % kinds.length]!, lit: 0.9, stand: 0.9 })); s.solids.push({ x: x - Math.sign(turn) * -0.06, y: F + 0.48, z, hx: 0.1, hy: 0.48, hz: wide / 2, tone: 'wall' }); });
    for (let floor = 0; floor < 7; floor++) for (let k = 0; k < 14; k++) {
      const z = HALL.z0 + 1.9 + k * 3.55, r = hash2(k * 7 + floor, turn), y = F + 4.3 + floor * 3; if (r < 0.16) continue; const lit = hash2(k, floor * 3 + turn) < 0.62 - floor * 0.07 ? 0.55 : 0;
      s.shape.at([x, y, z], turn, () => { window(s.shape, { at: [-0.75, 0.3], wide: 1.5, tall: 1.35, lit, room: r < 0.6 ? ROOMS.living : ROOMS.bedroom, cage: r > 0.8, tint: [0.9, 0.8, 0.6] }); if (r > 0.55 && r < 0.8) s.shape.at([0, -0.2, 0], 0, () => balcony(s.shape, { wide: 2.4, out: 0.8, kind: r > 0.7 ? 'cage' : 'rail', plants: 1, seed: k + floor * 20 })); });
      if (r > 0.3 && r < 0.55) { const e = Math.sign(turn); for (let q = 0; q < 3; q++) s.shape.box([x + e * 0.55 - 0.01, y - 0.75 - 0.2 * hash2(q, k), z - 0.75 + q * 0.5], [x + e * 0.55 + 0.01, y + 0.1, z - 0.34 + q * 0.5], { ...P.cloth, tint: CLOTHS[(k + q + floor) % CLOTHS.length]! }); s.shape.tube([[x + e * 0.55, y + 0.1, z - 0.9], [x + e * 0.55, y + 0.1, z + 0.9]], 0.014, P.iron, 4); for (const q of [-0.9, 0.9]) s.shape.tube([[x, y + 0.1, z + q], [x + e * 0.58, y + 0.1, z + q]], 0.014, P.iron, 4); }
    }
  }
}
/** the old grain store's wall: bunks nine high, with ladders, and one small lamp on in the top row */
export function bunks(s: Set4): void {
  const { z0, z1, wide, high, deep, levels } = BUNKS, x0 = HALL.x0, x1 = x0 + deep; s.box(x0, x1, F, F + levels * high + 0.1, z0, z1, P.black, { unseen: true }); s.shape.box([x0 - 0.02, F, z0], [x0 + 0.03, F + levels * high + 1, z1], { ...P.wood, tint: [0.2, 0.16, 0.13] });
  for (let z = z0; z <= z1 + 0.01; z += wide) for (const x of [x0 + 0.05, x1 - 0.04]) s.shape.box([x - 0.04, F, z - 0.04], [x + 0.04, F + levels * high + 0.5, z + 0.04], P.wood);
  for (let l = 0; l < levels; l++) for (let z = z0; z < z1 - 0.1; z += wide) {
    const y = F + 0.3 + l * high, r = hash2(l, Math.round(z)), c = CLOTHS[Math.floor(r * 5)]!; s.shape.box([x0, y - 0.05, z], [x1, y, z + wide], P.planks); s.shape.box([x1 - 0.05, y, z + 0.1], [x1 - 0.02, y + 0.16, z + wide - 0.1], P.wood);
    s.shape.box([x0 + 0.08, y, z + 0.1], [x1 - 0.08, y + 0.14 + r * 0.1, z + wide - 0.12], { ...P.cloth, tint: [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8] }, { bevel: 0.05 }); s.shape.box([x0 + 0.15, y + 0.1, z + 0.12], [x1 - 0.15, y + 0.26, z + 0.5], { ...P.cloth, tint: [0.55, 0.5, 0.42] }, { bevel: 0.05 });
  }
  for (let l = 0; l < levels; l++) for (let z = z0, i = 0; z < z1 - 0.1; z += wide, i++) {
    const y = F + 0.3 + l * high, r = hash2(l * 7 + 1, i), q = hash2(i * 5 + 2, l), c = CLOTHS[(l * 3 + i) % CLOTHS.length]!, cloth: Paint = { ...P.cloth, tint: c }, is = (k: keyof typeof BUNKS_FREE): boolean => BUNKS_FREE[k].some(([a, b]) => a === l && b === i), empty = is('empty');
    if (!empty && (r < 0.55 || is('kept'))) { s.shape.tube([[x0 + deep * 0.5, y + 0.2, z + 0.42], [x0 + deep * 0.52, y + 0.25, z + wide * 0.5], [x0 + deep * 0.46, y + 0.18, z + wide - 0.25]], 0.2, cloth, 9); s.shape.tube([[x0 + deep * 0.5, y + 0.34, z + 0.2], [x0 + deep * 0.5, y + 0.34, z + 0.36]], 0.09, RUBBER, 9); }
    if (empty) continue; if (q < 0.4) { if (!is('open')) for (let k = 0, n = q < 0.2 ? 9 : 4; k < n; k++) { const f = (k % 2 ? 0.62 : 0.4) + 0.08 * hash2(k, l + i); s.shape.box([x1 - 0.03 + 0.05 * (k % 2), y + 0.06 + 0.05 * hash2(k + i, l), z + 0.08 + k * 0.13], [x1 + 0.0 + 0.05 * (k % 2), y + high - 0.12, z + 0.22 + k * 0.13], { ...P.cloth, tint: [c[0] * f, c[1] * f, c[2] * f] }, { bevel: 0.012 }); } }
    else if (q > 0.7) s.shape.box([x1, y + high - 0.62, z + wide - 0.5], [x1 + 0.14, y + high - 0.2, z + wide - 0.2], SACK, { bevel: 0.05 });
  }
  for (const [l, k] of [[1, 1], [1, 5], [3, 3], [5, 6], [6, 1]] as const) { const y = F + 0.3 + l * high + high - 0.2, z = z0 + (k + 0.5) * wide; s.shape.box([x1 + 0.1, y - 0.14, z - 0.045], [x1 + 0.19, y, z + 0.045], BULB, { bevel: 0.03 }); s.shape.lamp({ at: [x1 + 0.7, y, z], colour: WARM, power: 9, reach: 6, kind: 'lamp' }); }
  for (const z of [z0 + wide, z0 + 3 * wide, z0 + 6 * wide]) { for (const e of [-0.2, 0.2]) s.shape.tube([[x1 + 0.28, F, z + e], [x1 + 0.05, F + levels * high + 0.4, z + e]], 0.022, P.wood, 5); for (let y = 0.3; y < levels * high; y += 0.32) { const t = y / (levels * high), x = x1 + 0.28 - 0.23 * t; s.shape.tube([[x, F + y, z - 0.2], [x, F + y, z + 0.2]], 0.016, P.wood, 4); } }
  const top = F + 0.3 + (levels - 1) * high, z = z0 + 3 * wide + 0.35; s.shape.box([x1 - 0.2, top + 0.3, z - 0.05], [x1 - 0.1, top + 0.42, z + 0.05], BULB, { bevel: 0.02 }); s.shape.lamp({ at: [x1 + 0.15, top + 0.4, z], colour: WARM, power: 7, reach: 5, kind: 'lamp' });
}
/** Wen's wall: a brass handle for each of the 24 districts, a row of small ones under it for its streets, and the frame of forty lamps on a wire of its own */
export function switchboard(s: Set4): void {
  const t = TRUNK; s.box(t.x0, t.x1, F, F + t.top, t.z0, t.z1, { ...P.iron, tint: [0.4, 0.3, 0.22] }, { clear: true, bevel: 0.03 }); for (let z = t.z0 + 0.9; z < t.z1; z += 1.55) s.shape.box([t.x0 - 0.03, F, z - 0.05], [t.x0, F + t.top - 0.04, z + 0.05], P.iron, { bevel: 0.01 });
  const x = HALL.x1 - 0.16, m = (BOARD.z0 + BOARD.z1) / 2; s.box(x, HALL.x1, F + 0.25, F + 3.1, BOARD.z0, BOARD.z1, { ...P.black, tint: [0.1, 0.1, 0.1] }, { bevel: 0.03 }); s.shape.box([x - 0.05, F + 3.1, BOARD.z0 - 0.1], [HALL.x1, F + 3.3, BOARD.z1 + 0.1], P.wood, { bevel: 0.02 });
  for (let i = 0; i < 24; i++) {
    const z = BOARD.z0 + 0.45 + (i % 12) * 0.46, y = F + (i < 12 ? 2.35 : 1.2), down = i === 23; s.shape.box([x - 0.03, y - 0.28, z - 0.1], [x, y + 0.28, z + 0.1], BRONZE, { bevel: 0.01 }); s.shape.tube([[x - 0.03, y, z], [x - 0.24, y + (down ? -0.2 : 0.2), z]], 0.018, P.brass, 6); s.shape.box([x - 0.28, y + (down ? -0.24 : 0.16), z - 0.07], [x - 0.22, y + (down ? -0.16 : 0.24), z + 0.07], P.wood, { bevel: 0.02 });
    for (let k = 0; k < 5; k++) s.shape.box([x - 0.05, y - 0.46, z - 0.13 + k * 0.06], [x, y - 0.38, z - 0.1 + k * 0.06], P.brass);
  }
  const z0 = BOARD.z1 - 2.4; s.shape.box([x - 0.08, F + 0.95, z0], [x, F + 2.75, BOARD.z1 - 0.2], P.wood, { bevel: 0.02 }); for (let i = 0; i < 40; i++) { const z = z0 + 0.2 + (i % 8) * 0.255, y = F + 1.15 + Math.floor(i / 8) * 0.34; s.shape.tube([[x - 0.12, y, z], [x - 0.08, y, z]], 0.045, P.brass, 10); s.shape.box([x - 0.15, y - 0.028, z - 0.028], [x - 0.118, y + 0.028, z + 0.028], { scan: 'plain', tint: [0.9, 0.36, 0.08], glow: i % 11 === 4 ? 0 : 0.2 }, { bevel: 0.012 }); }
  s.shape.lamp({ at: [x - 1.1, F + 2.5, m], colour: WARM, power: 12, reach: 6, kind: 'lamp' });
}
/** the cable, as thick as a bus, that goes up until the light stops; the chair at its foot, and the dial that was read there */
export function cable(s: Set4): void {
  const { x, z, r } = CABLE; s.shape.tube([[x, F, z], [x, ROOF, z]], r, RUBBER, 20); s.solids.push({ x, y: F + 6, z, hx: r * 0.9, hy: 6, hz: r * 0.9, tone: 'wall' }); for (const y of [1.2, 6, 12, 18, 24, 30]) s.shape.tube([[x, F + y, z], [x, F + y + 0.22, z]], r + 0.08, P.iron, 20);
  s.shape.at([x + 1.6, F, z + 2.4], 200, () => { s.shape.box([-0.24, 0.42, -0.22], [0.24, 0.47, 0.22], P.wood, { bevel: 0.015 }); for (const a of [-0.2, 0.2]) { for (const b of [-0.18, 0.18]) s.shape.box([a - 0.022, 0, b - 0.022], [a + 0.022, b < 0 ? 0.95 : 0.42, b + 0.022], P.wood); } s.shape.box([-0.2, 0.62, -0.2], [0.2, 0.92, -0.17], P.wood); });
  s.shape.at([HALL.x0, F, z + 2.4], 90, () => { const at = 0.06; s.shape.tube([[0, 1.75, at - 0.06], [0, 1.75, at + 0.1]], 0.34, P.brass, 20); s.shape.tube([[0, 1.75, at + 0.1], [0, 1.75, at + 0.115]], 0.29, BOWL, 20); s.shape.box([-0.01, 1.75, at + 0.115], [0.015, 1.99, at + 0.125], P.black); s.shape.lamp({ at: [0, 2.6, at + 0.9], colour: WARM, power: 9, reach: 6, kind: 'lamp' }); });
}
/** the telephone that only rings, on the far wall; the drain with the rice; the front door's bronze leaves and the name over them */
export function ends(s: Set4): void {
  const { x, z } = PHONE; s.shape.box([x - 0.35, F + 0.9, z - 0.08], [x + 0.35, F + 2, z], P.wood, { bevel: 0.03 }); s.shape.box([x - 0.17, F + 1.25, z - 0.2], [x + 0.17, F + 1.65, z - 0.08], RUBBER, { bevel: 0.04 }); s.shape.tube([[x - 0.24, F + 1.72, z - 0.2], [x + 0.24, F + 1.72, z - 0.2]], 0.035, RUBBER, 8); for (const e of [-0.1, 0.1]) s.shape.tube([[x + e, F + 1.86, z - 0.14], [x + e, F + 1.92, z - 0.14]], 0.06, P.brass, 10); s.shape.lamp({ at: [x, F + 2.7, z - 0.9], colour: WARM, power: 11, reach: 6, kind: 'lamp' });
  s.shape.tube([[-61.5, F + 1, 6.86], [-61.5, F + 1, 6.7]], 0.85, P.iron, 20); s.shape.tube([[-61.5, F + 1, 6.7], [-61.5, F + 1, 6.69]], 0.72, RUBBER, 20);
  s.solids.push({ x: -61.4, y: F + 0.4, z: 4.2, hx: 1.75, hy: 0.45, hz: 0.42, tone: 'wall' });
  for (const [a, b] of [[-77.45, -77.3], [-72.7, -72.55]] as const) { s.shape.box([a, 10.1, 8.1], [b, 15.5, 10.5], BRONZE, { bevel: 0.03 }); for (const y of [11.4, 13, 14.6]) s.shape.box([a - 0.05, y, 8.2], [b + 0.05, y + 0.14, 10.4], P.brass); } s.shape.box([-77.5, 12.9, 11.45], [-72.5, 15.6, 11.85], { ...P.iron, tint: [0.4, 0.24, 0.16] }, { bevel: 0.03 }); s.shape.box([-77.7, 15.6, 6.8], [-72.3, 16, 12], STONE);
  // (the tablet for the station's name: its plate is in dressing.ts)
  s.shape.box([-77.7, 16.5, 6.6], [-72.3, 17.9, 6.8], { ...STONE, tint: [1, 0.88, 0.7] }, { bevel: 0.05 }); s.shape.lamp({ at: [-75, 14.4, 5.4], colour: WARM, power: 20, reach: 10, kind: 'lamp' });
  s.shape.at([-58, F, 7.1], 180, () => door(s.shape, { open: false, tint: [0.7, 0.5, 0.4], lamp: WARM }));
}
/** The station's full light, when the water gate opens: white, high on every pier, dark until then. `whiteness` says how bright each of them is when the whole
 *  stands at `k`, 0 (amber, only the bulbs) to 1: it runs from the wooden doors down to the front steps */
export const WHITE: readonly Lamp[] = [-51.75, ...PIERS].flatMap((z) => (z < HALL.z0 - 4 ? [-64, -53] : [-71.2, -63.8]).map((x): Lamp => ({ at: [x, F + 9.5, z + (z < HALL.z0 - 4 ? 0 : HALF + 0.6)], colour: [1, 0.95, 0.86], power: 90, reach: 22, kind: 'lamp' })));
export const whiteness = (k: number, { at: [, , z] }: Lamp): number => { const [a, b] = [-51.75, PIERS[PIERS.length - 1]! + HALF + 0.6], t = (z - a) / (b - a), q = Math.min(1, Math.max(0, k * 1.25 - t) / 0.25); return q * q * (3 - 2 * q); };
/** all of the hall, in the order of building. `shut`: the way to the wheels is boarded up */
export const parts = (alone = false, shut = false): readonly ((s: Set4) => void)[] => [(s) => stone(s, alone), dress, tables, bulbs, homes, bunks, switchboard, cable, ends, life, mended, ...(alone ? [sacks] : []), ...(shut ? [lines, screen, WARM_WALL_OPEN ? stair : warmDoor] : [])];
