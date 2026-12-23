// The rolling street, second piece of the Foundry (D11): measures. It is the same street, so a place is `s` metres from the gate and `q` out from its middle
// (../foundry/where.ts); this piece goes from 88 to 145.
import { south, spot, type Shop } from '../foundry/where';

export const PIECE = { from: 88, to: 145 } as const;
/** The workshops, west and then east: the city's shells 16 to 22, which stay solid */
export const SHOPS: readonly Shop[] = [
  { x: -90.99, z: 163.22, turn: 60, wide: 7.2, high: 8.6, kind: 'bars' }, { x: -95.02, z: 169.95, turn: 59, wide: 7.2, high: 8.6, kind: 'forge' }, { x: -99.1, z: 176.8, turn: 59, wide: 7.2, high: 8.6, kind: 'moulds' }, { x: -103.33, z: 183.82, turn: 60, wide: 7.2, high: 8.6, kind: 'shut' },
  { x: -107.6, z: 190.97, turn: 62, wide: 7.2, high: 5.8, kind: 'forge' }, { x: -111.46, z: 198.52, turn: 64, wide: 7.2, high: 8.6, kind: 'bars' }, { x: -114.79, z: 206.2, turn: 66, wide: 7.2, high: 8.6, kind: 'shut' },
  { x: -71.6, z: 174.43, turn: -120, wide: 7.2, high: 8.6, kind: 'moulds' }, { x: -75.84, z: 181.4, turn: -121, wide: 7.2, high: 5.8, kind: 'bars' }, { x: -79.92, z: 188.23, turn: -121, wide: 7.2, high: 8.6, kind: 'shut' }, { x: -83.94, z: 194.92, turn: -120, wide: 7.2, high: 8.6, kind: 'bars' },
  { x: -87.88, z: 201.45, turn: -118, wide: 7.2, high: 5.8, kind: 'forge' }, { x: -91.26, z: 208.17, turn: -116, wide: 7.2, high: 8.6, kind: 'moulds' }, { x: -94.3, z: 215.35, turn: -114, wide: 7.2, high: 8.6, kind: 'bars' },
];
/** The table on which the bars are rolled: its middle, half as long and half as wide, how high. In its middle stand the rolls. It has a frame of its own: +z south along the street, +x east */
export const TABLE = { s: 110, q: 3.3, half: 11.6, wide: .48, high: .66 } as const, ROLLS = { half: .55, wide: .95, high: 2.35 } as const, WHEEL = { x: 1.75, r: 1.25 } as const;
export const AT = spot(TABLE.s, TABLE.q), TURN = south(TABLE.s);
/** a place about the table in the city */
export function byTable(x: number, z: number, up = 0): [number, number, number] { const a = TURN * Math.PI / 180; return [AT[0] + Math.cos(a) * x + Math.sin(a) * z, AT[1] + up, AT[2] - Math.sin(a) * x + Math.cos(a) * z]; }
/** Bars in bundles, and bed frames, forty thousand of them, in stacks up to a man's chest, so that one sees the bar over them: along, out, a turn, and how many. Between them the street is a crooked lane */
export const STACKS = [[93.6, -5.3, 6, 7], [93.9, 5.6, -4, 5], [98.6, -5.2, -8, 6], [104.6, -2.1, 84, 5], [111.4, -5.4, 5, 7], [118.2, -2.9, 78, 6], [124.4, 5, -6, 7], [125.2, -5.3, 4, 5], [139.6, -3.4, 92, 7], [140, 4.4, 86, 6]] as const;
/** where bars that are done lie and cool, still red: along, out, a turn */
export const COOLING = [[104.6, -5.2, 5], [118.4, -5.3, -4], [133.6, -5.6, 6]] as const;
/** half as long and half as wide a stack, and how high each frame lies on the one below */
export const FRAME = { long: .98, wide: .5, step: .16 } as const;
/** the lamps that go with the bar along the table (z), the first of this piece's */
export const GLOWS = [-9, -5.4, -1.8, 1.8, 5.4, 9] as const;
