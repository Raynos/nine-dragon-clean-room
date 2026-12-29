// Hum Street's first street in the city's own metres: the rib at 215 m, five decks hung on steel needles before a bare cliff, one behind
// the other, 45 m from the Gauge's bridge in the north to the stair street in the south. A place on it is `s` metres on from the bridge
// and `out` metres from the workshops' front towards the drop.
import { card as steps } from '../hum-stair/card';

type V3 = [number, number, number];

/** the deck's floor, and where s and out are 0 */
export const FLOOR = 215, FRONT = 75.72, FROM = -159.9;
/** the outer edge of the decks */
export const EDGE = 3.7;
/** the turn that lays +x along the street and +z out over the drop */
export const TURN = -90;
/** the two halves of the rib and what is under the next one above them; between them one looks up and down between the decks */
export const HALVES = [{ from: 0, to: 25, over: 6.9 }, { from: 28.7, to: 45.3, over: 7.38 }] as const;
/** the way over the gap: its two sides */
export const LINK = { from: 25, to: 28.7, near: .5, far: 3.1 } as const;
/** The landing in the north, 8 cm above the street, where the bridge from the Gauge comes in (city metres x 66 to 80.9), and the grating from it to the street */
export const LANDING = { from: -10.87, to: -3.85, near: -5.19, far: 9.71, up: .08 } as const, IN = { from: -3.85, to: 0, near: .5, far: 3.1 } as const;
/** the south end, where the switch hall's door is */
export const END = 45.3;
/** the steel needles that hold the decks; a strut comes down beside each from the rib above. The walls between the workshops stand here */
export const NEEDLES = [2, 6.3, 10.4, 14.65, 18.8, 23.1, 30.7, 35, 39, 43.3] as const;

export type Trade = 'battery' | 'radio' | 'fan' | 'lamp' | 'food' | 'meter' | 'cable' | 'iron' | 'motor' | 'sets' | 'boards' | 'wu';
/** the twelve open fronts from the bridge to the stair: from, to, what is done there, and how far its shutter hangs down (m) */
export const BAYS: readonly { from: number; to: number; trade: Trade; shutter: number }[] = [
  { from: 0, to: 2, trade: 'battery', shutter: .1 }, { from: 2, to: 6.3, trade: 'radio', shutter: .16 }, { from: 6.3, to: 10.4, trade: 'fan', shutter: .1 }, { from: 10.4, to: 14.65, trade: 'lamp', shutter: .08 },
  { from: 14.65, to: 18.8, trade: 'food', shutter: .1 }, { from: 18.8, to: 23.1, trade: 'meter', shutter: .34 }, { from: 23.1, to: 25, trade: 'cable', shutter: .12 },
  { from: 28.7, to: 30.7, trade: 'iron', shutter: .3 }, { from: 30.7, to: 35, trade: 'motor', shutter: .1 }, { from: 35, to: 39, trade: 'sets', shutter: .14 }, { from: 39, to: 43.3, trade: 'boards', shutter: .1 }, { from: 43.3, to: 45.3, trade: 'wu', shutter: 0 },
];
/** a place on the street in the city's metres */
export const spot = (s: number, out: number, up = 0): V3 => [FRONT - out, FLOOR + up, FROM + s];
/** a box given along the street, up and out, in the city's metres */
export const boxAt = (s0: number, s1: number, y0: number, y1: number, out0: number, out1: number) => { const [x, y, z] = spot((s0 + s1) / 2, (out0 + out1) / 2, (y0 + y1) / 2); return { x, y, z, hx: Math.abs(out1 - out0) / 2, hy: (y1 - y0) / 2, hz: (s1 - s0) / 2 }; };
/** the street's own frame in the city: turned by TURN about this */
export const ORIGIN: readonly [number, number, number] = [FRONT, FLOOR, FROM];
/** The small gate in the rail at the street's end, over the Hum stair down to the public way. `open`: as soon as that way is, which its own card says */
export const STEPS = { from: 43.45, to: 44.85, open: !!steps.open } as const;
/** the rail on the drop side, in lengths: `from`, `to` */
export const SPOOLS = [{ centre: 9.1, width: 2.1, level: 0 }, { centre: 19.9, width: 2.1, level: 1 }] as const;
const continuous = HALVES.flatMap((h): { from: number; to: number }[] => (h.to > STEPS.to ? [{ from: h.from, to: STEPS.from }, { from: STEPS.to, to: h.to }] : [{ from: h.from, to: h.to }]));
export const RAILS = continuous.flatMap((h, i) => {
  const out: { from: number; to: number; seed: number }[] = [];
  const seed = [1, 4, 6][i]!;
  let from = h.from;
  for (const { centre, width } of SPOOLS) if (centre > h.from && centre < h.to) {
    out.push({ from, to: centre - width / 2, seed });
    from = centre + width / 2;
  }
  out.push({ from, to: h.to, seed });
  return out;
});
