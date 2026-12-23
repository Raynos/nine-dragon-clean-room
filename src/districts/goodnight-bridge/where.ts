// Where everything on Goodnight Bridge stands, in the city's metres: the steel deck over the gorge, 20 m wide and 88 m above the start square, its two
// open edges, the red gate house, the gap without a house, and the thirteen steel frames that carry the studio. Measured on the city's own pieces.
// x runs along the bridge, west to east. `q` is metres from its middle line: plus towards the square (+z), minus towards the White Wards.
type V3 = [number, number, number];
export const DECK = 337.75, MID = -61, /** half the deck */ HALF = 10;
/** the first piece: from the gate house's west side to the last frame of the hall */
export const FROM = -66.8, TO = 34;
export const GATE = { x: -62, half: 4.8, /** the ends of its two feet across the bridge */ from: 3.35, to: 9.45, ceiling: 344.25, over: 345.05, roof: 354.05, top: 359.45 } as const;
/** the homes between the gate house and the gap; `side` 1 is towards the square */
export interface Home { id: string; x0: number; x1: number; side: 1 | -1; from: number; to: number; top: number }
export const HOMES: readonly Home[] = [{ id: 'home south', x0: -56.1, x1: -50.8, side: 1, from: 3.25, to: 9.55, top: 344.25 }, { id: 'home north', x0: -56.4, x1: -51.1, side: -1, from: 3.25, to: 9.55, top: 353.25 }];
/** no house on either side */
export const GAP = { x0: -50.8, x1: -33.8 } as const;
/** the studio's frames: a fin on each side from `from` to `to` metres off the middle line, and a beam across */
export const FRAMES: readonly number[] = Array.from({ length: 13 }, (_, i) => -33.6 + i * 5.6);
export const FIN = { from: 3.9, to: 8.2, beam: 343, ceiling: 344.98, floor: 345.28 } as const;
/** a stall between two frames. Free on the side of the square at -8.4 and -2.8: the hall's window */
export const STALL = { half: 2.25, from: 3.85, to: 8.45, top: 341.25 } as const;
export const WINDOW: readonly number[] = [-8.4, -2.8];
export const BAYS = FRAMES.slice(1).map((x) => Math.round((x - 2.8) * 10) / 10).flatMap((x) => ([1, -1] as const).filter((side) => side < 0 || !WINDOW.includes(x)).map((side) => ({ x, side })));
/** the covered way to the White Wards leaves the walk behind the stalls */
export const WARDS = { x: -3.9, half: 2.12, q: -10.6 } as const;
/** inside its walls, from the White Wards' first metre to the deck, and how high it is */
export const COVERED = { x0: -6.05, x1: -1.76, z0: -108, z1: -71.05, high: 3.34 } as const;
/** the studio over the hall, and the round office on it */
export const STUDIO = { x0: -30.6, x1: 33, half: 8.5, from: 345.28, to: 357, roof: 357.3, office: { x: 0, r: 9.8, top: 378 } } as const;
/** Shing's giant screen on the side of the square, below the deck: the middle of its picture, and its size */
export const SCREEN = { x: 36, y: 321.7, z: -49.55, wide: 38, tall: 23.4 } as const;
/** where a railing stands: on which side, from x to x. Everywhere on this piece where no house reaches the edge */
export interface Rail { side: 1 | -1; x0: number; x1: number }
const EDGE = 9.82;
export const RAILS: readonly Rail[] = [
  { side: 1, x0: GAP.x0 + .05, x1: 34.7 },
  { side: -1, x0: HOMES[1]!.x1 + .05, x1: WARDS.x - WARDS.half }, { side: -1, x0: WARDS.x + WARDS.half, x1: 33.7 },
  // the slot between the gate house and the home beside it
  { side: 1, x0: -57.2, x1: -56.1 }, { side: -1, x0: -57.2, x1: -56.4 },
];
export const railAt = ({ side, x0, x1 }: Rail): { x: number; z: number; long: number } => ({ x: (x0 + x1) / 2, z: MID + side * EDGE, long: x1 - x0 });
export const RAIL_HIGH = 1.16;
/** The net under the edge: what the wind takes from the street lands there, and whoever steps through an opening in the railing. `down` under the deck, from
 *  the edge to `out` metres off the middle line, and its rim is as high as a railing. Not where the screen hangs, nor under the way to the White Wards */
export const NET = { down: 1.3, from: HALF, out: 12.5, rim: 1.1 } as const;
export const NETS: readonly Rail[] = [{ side: 1, x0: GAP.x0 - .2, x1: 15.4 }, { side: -1, x0: HOMES[1]!.x1 - .2, x1: -6.6 }];
/** the openings in the railing, each with three steps down to the net: the middle of each, and half its width */
export const HATCH = 0.7;
export const HATCHES: readonly { side: 1 | -1; x: number }[] = [{ side: 1, x: -39 }, { side: -1, x: -45 }, { side: 1, x: 9.8 }, { side: -1, x: -11.4 }];
/** the railing in its pieces, without the openings */
export const RAIL_PIECES: readonly Rail[] = RAILS.flatMap((r) => { const cut = HATCHES.filter((h) => h.side === r.side && h.x > r.x0 && h.x < r.x1).sort((a, b) => a.x - b.x), out: Rail[] = []; let x = r.x0; for (const h of cut) { out.push({ side: r.side, x0: x, x1: h.x - HATCH }); x = h.x + HATCH; } return [...out, { side: r.side, x0: x, x1: r.x1 }]; });
/** a place on the deck */
export const spot = (x: number, q: number, up = 0): V3 => [x, DECK + up, MID + q];
/** degrees: what looks towards the square, the White Wards, and along the bridge */
export const SQUARE = 0, WARD = 180, EAST = 90, WEST = -90;
/** the studio's stair in the gap, the city's own: four flights up to a porch. The studio is shut, so its foot is boarded round up to `top` (stair.ts) */
export const STAIR = { x0: -40.6, x1: -34.95, z0: -64.62, z1: -60.98, top: 341.24 } as const;
