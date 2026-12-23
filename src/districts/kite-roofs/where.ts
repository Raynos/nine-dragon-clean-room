// Where everything on the Kite Roofs' first piece stands, in the city's metres: the street on the cliff's lip, the fourteen small houses behind it with
// their roofs at three heights, and round them what one flies past. Measured on the city's own pieces, which stay solid.
import type { Vec } from '../../core/hook';

export const STREET = 395.07, /** the net along the cliff, a storey under the street */ NET = 390.45;
/** A house: the middle of its roof, how far it reaches along x and z from there, and how high the roof is. All stand on 395 and square to the city's axes */
export interface House { id: string; x: number; z: number; hx: number; hz: number; top: number }
const house = (id: string, x: number, z: number, hx: number, hz: number, top: number): House => ({ id, x, z, hx, hz, top });
export const HOUSES: readonly House[] = [
  // along the street, from the engine house to the south
  house('w1', 179, -154.5, 4, 4, 404.2), house('w2', 179.6, -145.5, 4, 5, 401.3), house('w3', 180.5, -135.5, 4, 3.5, 404.2), house('w4', 181.7, -126.5, 4, 4.5, 401.3), house('w5', 183.2, -118, 4, 4, 401.3), house('w6', 186.3, -102.8, 4, 3.5, 404.2),
  // the row behind them
  house('b1', 189.1, -164.5, 4.5, 3.5, 410), house('b2', 189.3, -154.5, 4.5, 4.5, 404.2), house('b3', 190.8, -135.5, 4.5, 5, 404.2), house('b4', 193.5, -118.1, 4.5, 4.5, 404.2), house('b5', 196.6, -103.3, 4.5, 3.5, 404.2),
  // and the last one, before the gardens
  house('e1', 199.7, -164.5, 4.3, 5, 404.2), house('e2', 199.9, -154.5, 4.3, 4.5, 404.2), house('e3', 200.5, -145.5, 4.3, 4, 410),
];
export const houseOf = (id: string): House => { const h = HOUSES.find((q) => q.id === id); if (!h) throw new Error(`no house ${id}`); return h; };
/** The city puts a gable with tubs and boards on every house; ours are flat, so that one lands on them. What is taken away over each: never as high as the
 *  red bridge where that passes, and nothing of the gardens */
export const GABLES = HOUSES.map(({ x, z, hx, hz, top }) => ({ min: { x: x - hx - 1.9, y: top - .06, z: z - hz - 1.5 }, max: { x: Math.min(205, x + hx + 1.9), y: Math.abs(z + 123.8) < hz + 5 ? Math.min(407.98, top + 6.4) : top + 6.4, z: z + hz + 1.5 } }));
/** and what it paints on their fronts and on the street: shops with walls between them, kerbs, lamps. Not on the stair, and not before the engine house */
export const PAINTED = [{ min: { x: 174, y: 395.05, z: -169.3 }, max: { x: 205, y: 407.3, z: -98.2 } }, { min: { x: 166, y: 395.08, z: -169 }, max: { x: 174, y: 399, z: -134.6 } }, { min: { x: 167, y: 395.08, z: -125 }, max: { x: 174, y: 399, z: -98.2 } },
  // the city's struts between the wind engine's feet: hidden, for shapes.ts draws the engine, they still had bodies, and nobody came through between the legs
  { min: { x: 175, y: 421.95, z: -179 }, max: { x: 184.6, y: 424.05, z: -169.4 } },
  // and its unseen parapet on the slab's side towards the footbridge: it stopped whoever ran the storm warning
  { min: { x: 183.4, y: 421.2, z: -172.2 }, max: { x: 183.8, y: 421.4, z: -171.7 } },
  // and its bare poles along the lip before the engine house
  { min: { x: 166, y: 396, z: -180 }, max: { x: 171.2, y: 397, z: -169 } },
  // a board over the landing of the stair up the cliff: under it he has no room to take the next step
  { min: { x: 166.9, y: 394.8, z: -126.8 }, max: { x: 167.5, y: 394.96, z: -126.2 } }];
/** the engine house at the street's north end, with the great wind engine on its roof */
export const HALL = { x: 179.8, z: -174.2, hx: 5.3, hz: 4.95, from: 395, to: 419.1 } as const;
export const ENGINE = { x: 179.8, z: -174.2, hx: 5.6, hz: 5.2, top: 419.7, /** the slab on it, between the engine's four legs */ deck: 420.8 } as const;
/** the wind engine: its slab and its four legs, where the city has them, from the foot to the head. The city's own are no longer drawn, for they take no lamp */
export const LEGS = [[[184.234, 421, -175.32], [180.945, 435.7, -174.481]], [[180.967, 421, -169.817], [180.128, 435.7, -173.105]], [[175.463, 421, -173.083], [178.752, 435.7, -173.922]], [[178.73, 421, -178.587], [179.569, 435.7, -175.298]]] as const;
export const TOWER = { min: { x: 173.2, y: 419.6, z: -180.9 }, max: { x: 186.5, y: 437.9, z: -167.5 } } as const;
/** the board at the engine's back that turns it into the wind: the city's is one bare plank as large as a room */
export const VANE = { min: { x: 169.9, y: 434.4, z: -181.4 }, max: { x: 176.2, y: 439.4, z: -175.2 } } as const;
/** the counter of the tea house on the street: the middle of its front, on w3 */
export const TEA = { x: 176.5, z: -136.45 } as const;
/** the counter of the tailor's shop, on w1 by the travel stop: she sews kites, and coats of the same cloth */
export const TAILOR = { x: 175, z: -155.8 } as const;
/** The street's middle line, 7 m wide: it bends inland towards the south */
export const LINE: readonly (readonly [x: number, z: number])[] = [[170.3, -178], [170.2, -167.9], [170.3, -160.3], [170.6, -152.2], [171.1, -144.2], [172.2, -136.2], [173.2, -128.3], [174.1, -121], [175.9, -114.3], [177.2, -107.7], [178.3, -101.4]];
export const HALF = 3.5;
/** the street's middle at that z; past its ends it stays where it ends */
export function middle(z: number): number { const n = LINE.findIndex(([, b]) => b >= z), i = n < 0 ? LINE.length - 2 : Math.max(0, n - 1), [x0, z0] = LINE[i]!, [x1, z1] = LINE[i + 1]!; return x0 + (x1 - x0) * Math.min(1, Math.max(0, (z - z0) / (z1 - z0))); }
/** the red bridge over it all, and the folding stair up to it: nobody flies through those */
export const BRIDGE = { z: -123.8, half: 2.2, from: 166.6, to: 213.7, low: 407.6, top: 412 } as const, STAIR = { x: 171.4, z: -130.7, hx: 1.9, hz: 4.4, top: 413.1 } as const;
/** the box that holds the whole stair, and the bridge's short piece to it */
export const FOLDS = { min: { x: 169.5, y: 394.75, z: -134.4 }, max: { x: 173.3, y: 413.4, z: -125.45 } } as const;
/** the last two flights of the stair up the cliff, through the net to the street's edge at z -132; what lies below them stays the city's */
export const CLIMB = { min: { x: 163.8, y: 389.1, z: -133 }, max: { x: 171.5, y: 395.3, z: -125.6 } } as const;
export const on = (x: number, y: number, z: number, degrees = 0): { at: Vec; facing: number } => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
/** The clock over the street's first houses: a turret of boards on w1's roof, by the corner over the travel stop. It has stood at five for as long as anybody can say. `sill`: under the small window in its east side */
export const CLOCK = { x: 176.45, y: 404.2, z: -157.25, half: .95, high: 4.1, face: 2.95, sill: 1.12 } as const;
/** Chimneys as broad as a man with his arms out, on the two roofs behind it: the middle of the foot, half its size along x and z */
export const STACKS = [{ x: 187, z: -156.2, hx: .42, hz: 1.2 }, { x: 191.9, z: -153.6, hx: .42, hz: 1.2 }, { x: 197.4, z: -154.7, hx: 1.2, hz: .42 }] as const, STACK = { y: 404.2, high: 2.1 } as const;
