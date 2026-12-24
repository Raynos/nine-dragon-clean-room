// The Dyers' Hall, the storey under the Night Market's great floor: 62 by 50 m between the same columns, 14 m high. In its middle the great vat with a wheel of beams over it, along the gorge the
// long cloths that dry in the wind, in the north the shops. One comes down to it by a stair that hangs outside the hall's eastern edge. City metres.
import type { Solid } from '../../core/place';
import { GAP as SHAFT, STANDS as LIFT } from '../gorge-lift/where';
import { GAP } from './stands';

/** the great floor, this one, and the ceiling's beams */ export const UPPER = 226, Y = 211, BEAM = 223.6;
/** its floor: The Well's strip lies north of it, whose houses turn their backs to it */ export const HALL = { x0: -30.2, x1: 32.2, z0: 95, z1: 145.2 } as const;
/** the stair outside: the gap in the great floor's railing, and the flight down along the hall's edge to its lower landing */
export const STAIR = { x0: 32.2, x1: 36.4, gap: GAP, from: 101, to: 124.8, end: 129.2, steps: 84 } as const;
/** where the city's floor was open: borne now; the one in the south stays open, with a railing round it */ export const NEW = [[-9.4, 11.4, 103.6, 124.4], [-19, -10, 134.6, 143.4], [12, 21.4, 134.6, 143.4], /* (south of the opening one gets by the city's column at (1, 144)) */ [-10, 12, 141.2, 143.4]] as const, WELL = [-7.4, 9.4, 135, 141.2] as const;
/** the columns: x, z */ export const COLUMNS: readonly (readonly [number, number])[] = [...[-19, -9, 1, 11, 21].flatMap((x) => [104, 114, 124, 134].map((z) => [x, z] as const)).filter(([x, z]) => !(x > -10 && x < 12 && z === 114) && !(x === 1 && z < 130)), ...[-29, 31].flatMap((x) => [104, 114, 124, 134, 144].map((z) => [x, z] as const))];
export type Dye = 'red' | 'blue' | 'gold' | 'green' | 'plum';
/** the great vat in the middle, in four parts, a colour each */ export const GREAT = { x: 1, z: 114, r: 5.2, high: 1.15 } as const;
/** the other vats: x, z, its colour. 1.35 m from the middle to its rim */ export const VATS: readonly (readonly [x: number, z: number, dye: Dye])[] = [[-15, 100, 'blue'], [-14.6, 108.6, 'red'], [-14, 119, 'gold'], [-14.6, 129, 'plum'], [-4, 129.4, 'blue'], [6, 129.4, 'red'], [16, 119.4, 'green'], [16, 109, 'gold'], [16.4, 129, 'blue']], VAT = { r: 1.35, high: 0.95 } as const;
/** cloth that hangs to dry: x, z, turn (0 across the hall), wide, its lower edge over the floor, its dye. Under it one can walk */
export const CLOTHS: readonly (readonly [x: number, z: number, turn: number, wide: number, low: number, dye: Dye])[] = [
  /* (none before the lift at z 108.7) */ ...[98, 101, 105.2, 112.6, 116.6, 119.4, 126.6, 129.4, 136.6, 139.6].flatMap((z, i) => [[-26.7, z, 0, 3.4, 2.5 + (i % 3) * 0.4, (['red', 'gold', 'blue', 'plum', 'green'] as const)[i % 5]!] as const, [-22.6, z + 0.6, 0, 3.2, 2.9 + ((i + 1) % 3) * 0.5, (['gold', 'red', 'plum', 'blue', 'red'] as const)[(i * 2) % 5]!] as const]),
  ...[106, 111, 116, 121].flatMap((z, i) => [[-18.9, z, 90, 3.6, 4.6, (['blue', 'plum', 'red', 'gold'] as const)[i]!] as const, [21.1, z, 90, 3.6, 4.6, (['green', 'gold', 'blue', 'red'] as const)[i]!] as const]), [-4, 134.2, 0, 4.4, 5, 'gold'], [6, 134.2, 0, 4.4, 5.6, 'red'],
];
/** the wheel over the great vat: so many cloths hang from it, all the way down to just over the rim */ export const WHEEL = { many: 12, r: 3.9, low: 3.1 } as const;
/** the shops in the north: x of its middle, how wide, what it sells, and whether one can buy there */ export const FRONTS = [[-24.6, 5.4, 'hardware', null], [-2.4, 4.6, 'cakes', null], [5.4, 4.6, 'tailor', 'trader'], [15.4, 5, 'tea', 'tea'], [24.6, 5.4, 'electric', null]] as const;
/** the wash tables, x, z */ export const TABLES: readonly (readonly [number, number])[] = [[25.4, 109.4], [25.4, 113], [25.4, 118.6]];
/** the foreman's scaffold, up which one climbs to the catwalk under the beams: three decks of bamboo */ export const CLIMB = [[8.6, 101.6, 2.4], [5.6, 101.4, 4.8], [2.2, 101.4, 7.2]] as const;
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: Math.abs(x1 - x0) / 2, hy: (y1 - y0) / 2, hz: Math.abs(z1 - z0) / 2 });
export type Run = readonly (readonly [x: number, y: number, z: number])[];
/** its railings: round the hall where it is open, round the opening, and at the stair */
export function rails(): Run[] {
  const { x0, x1, z1 } = HALL, s = STAIR, [a, b, c, d] = WELL; return [/* (open in the west where the lift down to the river stands) */ ...(LIFT ? [[[x0 + 0.2, Y, HALL.z0], [x0 + 0.2, Y, SHAFT[0]]]] as const : []), [[x0 + 0.2, Y, LIFT ? SHAFT[1] : HALL.z0], [x0 + 0.2, Y, z1 - 0.2], [x1 - 0.2, Y, z1 - 0.2], [x1 - 0.2, Y, s.end]], [[x1 - 0.2, Y, s.to], [x1 - 0.2, Y, HALL.z0]], [[a, Y, c], [b, Y, c], [b, Y, d], [a, Y, d], [a, Y, c]],
    [[s.x0, UPPER, s.gap[0]], [s.x1, UPPER, s.gap[0]], [s.x1, UPPER, s.from], [s.x1, Y, s.to], [s.x1, Y, s.end], [x1, Y, s.end]], [[s.x0 + 0.1, UPPER, s.gap[1] + 0.2], [s.x0 + 0.1, Y, s.to]]];
}
export function solids(): Solid[] {
  const s = STAIR, out: Solid[] = [box(HALL.x0, HALL.x1, Y - 0.4, Y, HALL.z0 - 0.4, 103.6, 'floor'), box(HALL.x0, HALL.x1, Y - 0.4, Y, 124.4, 134.6, 'floor'), box(HALL.x0, HALL.x1, Y - 0.4, Y, 143.4, HALL.z1, 'floor'), ...NEW.map(([a, b, c, d]) => box(a, b, Y - 0.4, Y, c, d, 'floor')), box(HALL.x0, -9.4, Y - 0.4, Y, 103.6, 124.4, 'floor'), box(11.4, HALL.x1, Y - 0.4, Y, 103.6, 124.4, 'floor'), box(HALL.x0, WELL[0], Y - 0.4, Y, 134.6, 143.4, 'floor'), box(WELL[1], HALL.x1, Y - 0.4, Y, 134.6, 143.4, 'floor'),
    box(s.x0, s.x1, UPPER - 0.4, UPPER, s.gap[0], s.from, 'floor'), box(s.x0 - 0.2, s.x1, Y - 0.4, Y, s.to, s.end, 'floor')];
  const long = Math.hypot(s.to - s.from, UPPER - Y), a = Math.atan2(UPPER - Y, s.to - s.from), flight = (over: number, thick: number, x0: number, x1: number, tone: Solid['tone']): Solid => ({ tone, x: (x0 + x1) / 2, y: (UPPER + Y) / 2 + over - thick / 2 / Math.cos(a), z: (s.from + s.to) / 2, hx: (x1 - x0) / 2, hy: thick / 2, hz: long / 2, rot: { x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) } }); out.push(flight(0, 0.3, s.x0, s.x1, 'floor'));
  for (const run of rails()) run.slice(1).forEach(([bx, by, bz], i) => { const [ax, ay, az] = run[i]!, w = 0.07; if (Math.abs(by - ay) > 1) { const f = flight(1.05, 1.4, ax - w, ax + w, 'wall'); /* (in pieces: over one box of 28 m aslant he was lifted by the step he takes) */ for (let k = 0; k < 12; k++) { const t = (k + 0.5) / 12 - 0.5; out.push({ ...f, y: f.y - t * (UPPER - Y), z: f.z + t * (s.to - s.from), hz: f.hz / 12 + 0.02 }); } } else out.push(box(Math.min(ax, bx) - w, Math.max(ax, bx) + w, ay - 0.3, ay + 1.05, Math.min(az, bz) - w, Math.max(az, bz) + w)); });
  for (const [x, z] of COLUMNS) out.push(box(x - 0.8, x + 0.8, Y, Y + 14, z - 0.8, z + 0.8)); for (const [x, z] of VATS) out.push(box(x - 1.2, x + 1.2, Y, Y + VAT.high, z - 1.2, z + 1.2)); const g = GREAT; for (const [hx, hz] of [[g.r, g.r * 0.41], [g.r * 0.76, g.r * 0.76], [g.r * 0.41, g.r]] as const) out.push(box(g.x - hx, g.x + hx, Y, Y + g.high, g.z - hz, g.z + hz));
  /* (the sampled edges, src/zone/city/edges, leave this piece out for the lift: so long as that is shut, this holds him) */ if (!LIFT) out.push(box(HALL.x0 + 0.13, HALL.x0 + 0.27, Y + 1, Y + 4.6, SHAFT[0], SHAFT[1]));
  out.push(box(HALL.x0, HALL.x1, Y, UPPER - 0.5, HALL.z0 - 0.4, HALL.z0)); for (const [x, wide] of FRONTS) out.push(box(x - wide / 2, x + wide / 2, Y, Y + 1, HALL.z0, HALL.z0 + 0.75)); for (const [x, z] of TABLES) out.push(box(x - 1, x + 1, Y, Y + 0.85, z - 0.5, z + 0.5));
  // the scaffold, each deck to be jumped on from the one before; the first from a stack of bales
  for (const [x, z, up] of CLIMB) out.push(box(x - 1.3, x + 1.3, Y + up - 0.12, Y + up, z - 1, z + 1, 'floor')); out.push(box(10.2, 11.8, Y, Y + 1.1, 100.8, 102.4, 'floor'), box(-9, 0.6, Y + 9.2, Y + 9.35, 100.6, 102.2, 'floor'));
  return out;
}
