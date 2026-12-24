// The Foundry's first street (D11): measures, in the city's metres, taken from the city's own pieces (54ab8281). If a new city moves the street, only this file changes.
//
//   The street is the lid over the river hall, at y 65. It begins at the gate in the flood wall and goes south; at the bend it turns to the south-west. A place is
//   `s` metres from the gate along the middle, and `q` metres out from it: east plus, west minus. The fronts of the workshops stand 7.5 to 8 m out.
import type { V3 } from '../../look/parts/shape';

/** the city's floor, and our paving on it */
export const DECK = 65, FLOOR = 65.03;
/** the middle, from north to south: the joints between the city's own floor pieces */
const LINE: readonly (readonly [x: number, z: number])[] = [[-75.6, 80.2], [-69.4, 86.6], [-66.9, 94.2], [-64.6, 101.8], [-62.7, 109.5], [-62, 117.4], [-62, 125.3], [-63.5, 133.1], [-67, 140.3], [-70.3, 147.5], [-73.5, 154.8], [-77, 162], [-81.5, 168.7],
  // (from here on: the rolling street, ../foundry-rolls)
  [-85.6, 175.5], [-89.4, 182.6], [-93.7, 189.4], [-98, 196.1], [-101.3, 203.4], [-104.5, 210.7], [-107.6, 218.1], [-110.9, 225.4],
  // (and here: the street's end, ../yard-stair)
  [-113.9, 232.8], [-117, 240.2], [-118.55, 243.88]];
const RUN = LINE.reduce<number[]>((all, p, i) => [...all, i ? all[i - 1]! + Math.hypot(p[0] - LINE[i - 1]![0], p[1] - LINE[i - 1]![1]) : 0], []);
export const LONG = RUN.at(-1)!;

/** the middle at `s`, and the way south along it, mixed from both sides of a bend so that what stands along it turns slowly */
export function road(s: number): { x: number; z: number; ax: number; az: number } {
  const d = Math.min(LONG - .01, Math.max(0, s)), i = RUN.findIndex((r) => r > d) - 1, a = LINE[i]!, b = LINE[i + 1]!, t = (d - RUN[i]!) / (RUN[i + 1]! - RUN[i]!);
  const own = (k: number): [number, number] => { const p = LINE[k]!, q = LINE[k + 1]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  const o = own(i), n = own(Math.min(LINE.length - 2, Math.max(0, t < .5 ? i - 1 : i + 1))), k = Math.abs(t - .5), x = o[0] * (1 - k) + n[0] * k, z = o[1] * (1 - k) + n[1] * k, l = Math.hypot(x, z);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, ax: x / l, az: z / l };
}
export function spot(s: number, q: number, up = 0): V3 { const r = road(s); return [r.x + r.az * q, FLOOR + up, r.z - r.ax * q]; }
/** degrees by which a thing is turned that looks south, down the street; east is + 90 */
export const south = (s: number): number => { const r = road(s); return Math.atan2(r.ax, r.az) * 180 / Math.PI; };
/** s of a place with this z on the middle */
export function sOf(z: number): number { let a = 0, b = LONG; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (road(m).z < z) a = m; else b = m; } return (a + b) / 2; }

export interface Shop { /** middle of the city's shell */ x: number; z: number; /** degrees its front is turned */ turn: number; wide: number; high: number; kind: Kind; /** a counter stands before its hearth */ sells?: true }
export type Kind = 'forge' | 'bars' | 'shut' | 'moulds' | 'bricked' | 'through';
/** the shells are as deep as this; their fronts stand half of it before the middle */
export const DEEP = 6.2;
/** The workshops, west and then east: the city's shells 5 to 15, which stay solid; the first three of the west and two of the east stand in the hall. In the east there are none at the bend: there the slag bank lies */
export const SHOPS: readonly Shop[] = [
  { x: -80.38, z: 90.22, turn: 108.8, wide: 7.2, high: 5.8, kind: 'moulds' }, { x: -77.74, z: 97.43, turn: 107.8, wide: 7.03, high: 5.8, kind: 'through' }, { x: -75.2, z: 104.18, turn: 103.3, wide: 6.1, high: 5.8, kind: 'shut' },
  { x: -56.3, z: 90.94, turn: -72.2, wide: 7.2, high: 8.6, kind: 'bars' }, { x: -53.35, z: 99.25, turn: -76.7, wide: 7.2, high: 8.6, kind: 'moulds' },
  { x: -73.13, z: 110.67, turn: 96.7, wide: 5.6, high: 5.8, kind: 'bars' }, { x: -73.2, z: 117.23, turn: 89.4, wide: 5.73, high: 5.8, kind: 'forge' }, { x: -73.07, z: 123.69, turn: 81.7, wide: 5.44, high: 8.6, kind: 'moulds' }, { x: -74.23, z: 130.08, turn: 73.3, wide: 5.6, high: 8.6, kind: 'forge' },
  { x: -77.24, z: 136.22, turn: 67.8, wide: 6.49, high: 5.8, kind: 'bricked' }, { x: -80.36, z: 142.85, turn: 64.3, wide: 7.12, high: 8.6, kind: 'moulds' }, { x: -83.53, z: 149.68, turn: 63, wide: 7.2, high: 8.6, kind: 'bars' }, { x: -86.99, z: 156.56, turn: 61, wide: 7.2, high: 5.8, kind: 'forge' },
  { x: -50.87, z: 108.12, turn: -83.3, wide: 7.2, high: 5.8, kind: 'through' }, { x: -50.8, z: 117.5, turn: -90.6, wide: 7.2, high: 5.8, kind: 'forge', sells: true }, { x: -50.92, z: 126.99, turn: -98.3, wide: 7.2, high: 8.6, kind: 'bars' },
  { x: -63.61, z: 159.91, turn: -117, wide: 7.2, high: 8.6, kind: 'forge' }, { x: -67.36, z: 167.36, turn: -119, wide: 7.2, high: 5.8, kind: 'shut' },
];
/** The one that is open to its back: there one goes out to the river bank. Half as wide as the passage, how high, and how far the deck goes on behind it */
export const PASSAGE = { shop: 13, half: 2, high: 3.6, out: 2 } as const;
/** and the one in the west, as wide and as high: behind it lies the slag road (../slag-road), whose own ground goes right up to it */
export const WEST = { shop: 1, out: 0 } as const;
/** a place in it, in the shop's own metres: +x along the front, +z out into the street, 0 at the front */
export function inPassage(x: number, z: number, up = 0, shop: number = PASSAGE.shop): V3 { const o = SHOPS[shop]!, a = o.turn * Math.PI / 180, d = DEEP / 2 + z; return [o.x + Math.cos(a) * x + Math.sin(a) * d, FLOOR + up, o.z - Math.sin(a) * x + Math.cos(a) * d]; }
/** what is built so far, along the street */
export const PIECE = { from: 25, to: 88 } as const;
/** the drop hammer before the shut workshop; and the crucible's hook under the hall's roof, in the hall's own metres */
export const HAMMER = { s: 29.6, q: 5.9 } as const, HOOK = { x: -1.4, z: 12.2, up: 7.7 } as const;
/** the bend's open side: a floor out to a railing, and behind that the slag bank under the rock (bend.ts) */
export const OPEN = { from: 55.2, to: 77.4, q: 13.3 } as const;
/** where the castings are laid out to cool: along, out, a turn. Each glows red, and the cutting crew works between them */
export const COOLING = [[60.5, -5, 6], [66.5, -5.4, -5], [77, -5.2, 8], [62.5, 9.6, 84], [73.5, 9.4, 96], [82.5, 5.4, 0]] as const;
/** the furnace, south of the yard that belongs to the gate */
export const FURNACE = { s: 28.6, q: -4.9, r: 1.55, high: 8.4 } as const;
/** the lever at the furnace's tap: whoever holds it opens it himself */
export const TAP = { s: 29.3, q: -2.75 } as const;
/** The channel: from the furnace's spout to the casting bed at the bend. `half` is the melt, `kerb` what it lies between. It keeps to the west, and leaves the middle free */
export const CHANNEL = { q: -2.6, from: 30.6, to: 50.4, half: .36, kerb: .24, high: .34, melt: .3 } as const;
/** iron plates over it to walk on: their middle along the street, and how wide */
export const PLATES = [36.2, 44.6] as const, PLATE = { half: 1.1, high: .4, over: 1.5 } as const;
/** an iron grate over it, the third way across: its middle along the street, half as long, half as wide, and how thick */
export const GRATE = { s: 40.4, half: 1.1, over: .65, thick: .07 } as const;
/** the bed at its end, where the melt stands in moulds: along the street and across */
export const BED = { from: 50.4, to: 54.6, q0: -4.3, q1: -.9 } as const;
/** the locked grille over the river, right above the middle of the Black Streets */
export const GRILLE = { s: sOf(118), q: .7, half: 1.15 } as const;
/** a place by name */
export const mark = (s: number, q: number, more = 0): { at: { x: number; y: number; z: number }; facing: number } => { const [x, y, z] = spot(s, q, .05); return { at: { x, y, z }, facing: (south(s) + more) * Math.PI / 180 }; };
/** The lamps of the melt, the first of the street's: over the channel every 3.3 m, and one over the bed. `u` is how far down the channel */
export const GLOWS: readonly { s: number; q: number; u: number; power: number }[] = [...[0, 1, 2, 3, 4, 5].map((i) => ({ s: 32 + i * 3.3, q: CHANNEL.q, u: 1.4 + i * 3.3, power: 46 })), /* (the bed's: weak, or the floor before it outshines the iron) */ { s: 52.5, q: -2.6, u: 21.5, power: 36 }];
/** where on the street a place of the city lies */
export function outOf(x: number, z: number): { s: number; q: number } { let s = sOf(z); for (let i = 0; i < 4; i++) { const r = road(s); s = Math.min(LONG, Math.max(0, s + (x - r.x) * r.ax + (z - r.z) * r.az)); } const r = road(s); return { s, q: (x - r.x) * r.az - (z - r.z) * r.ax }; }
