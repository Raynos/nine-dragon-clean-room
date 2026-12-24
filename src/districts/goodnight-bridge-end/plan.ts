// The eastern end of Goodnight Bridge as the street kit takes it, and its solids: seven homes, the feet of the house over the street, railings with the unseen edges over them,
// and on the rock the boards and nets of the court, the stile, and the walls that shut the lanes nobody has dressed.
import { STANDS as KITES } from '../kite-fall/where';
import type { Solid } from '../../core/place';
import type { Front, StreetPlan, WayPoint } from '../../look/street/plan';
import type { Wall } from '../station-road/walls';
import { deckStops } from '../goodnight-bridge/deck';
import { overRails } from '../goodnight-bridge/edges';
import { DECK, MID } from '../goodnight-bridge/where';
import { COURT, east, ENDS, type Flat, FROM, GAPS, HOMES, LANTERNS, LOW, onStile, OVER, RAILS, STILE, TO, west } from './where';

const ends = (side: 1 | -1, x0: number, x1: number, q: number): { left: Flat; right: Flat } => (side > 0 ? { left: [x1, MID + q], right: [x0, MID + q] } : { left: [x0, MID - q], right: [x1, MID - q] });
/** who trades here; all others are front rooms */
const SELLS: Readonly<Record<string, NonNullable<Front['sells']>>> = { 'end s2': ['tea'], 'end n1': ['cakes'], 'end n3': ['hardware'] };
const way = (x: number, free: number, over?: number): WayPoint => ({ at: [x, DECK, MID], free, ...(over ? { over } : {}) }), floor = [DECK, DECK] as const;
export const PLAN: StreetPlan = {
  id: 'goodnight-bridge-end', seed: 2293, bare: true, yard: 6,
  way: [way(FROM, 6), way(OVER.x - OVER.half, 6, 6.4), way(OVER.x + OVER.half, 6, 6.4), way(134, 6), way(149, 6), way(TO, 6)],
  fronts: [
    ...HOMES.map((h): Front => ({ id: h.id, ...ends(h.side, h.x0, h.x1, h.from), foot: floor, top: h.top, deep: h.to - h.from, doors: [], ground: SELLS[h.id] ? 'shops' : 'homes', ...(SELLS[h.id] && { sells: SELLS[h.id]! }) })),
    ...([1, -1] as const).map((side): Front => ({ id: `over the street ${side}`, ...ends(side, OVER.x - OVER.half, OVER.x + OVER.half, OVER.from), foot: floor, top: OVER.ceiling, deep: 6, doors: [], lid: false, ground: 'homes' })),
  ],
};

/** The boards round the court, from place to place, and how high the net over them reaches. (The city has boards on all sides; those in the west are ours, for there the way goes out) */
export const NET = 336.3, BOARD = 1.12;
export const BOARDS: readonly (readonly [Flat, Flat])[] = [[west(10.6), west(GAPS.west[0])], [west(GAPS.west[1]), west(COURT.long)]];
export const NETS: readonly (readonly [Flat, Flat])[] = [[COURT.nw, COURT.ne], [COURT.sw, COURT.se], [west(0), west(GAPS.west[0])], [west(GAPS.west[1]), west(COURT.long)], [east(0), east(GAPS.east[0])], [east(GAPS.east[1]), east(COURT.long)]];
/** a step up to the court before each gap: its middle, and the turn of its long side */
export const SILLS: readonly { at: Flat; turn: number; long: number }[] = [{ at: [east(11.72)[0] + .26, east(11.72)[1] + .15], turn: 60, long: 1.8 }, { at: [west(17.1)[0] - .26, west(17.1)[1] - .15], turn: 60, long: 2.2 }];
/** Brick walls across the lanes between the towers, and the long one behind the last lane, with an iron gate in it where the road goes on */
export const WALLS: readonly Wall[] = [
  { from: [190.75, -81.8], to: [191.3, -80.7] }, { from: [193.85, -73.9], to: [191.8, -75.1] }, /* (open in its middle, 2.6 m, once the kite yard behind it is) */ ...(KITES ? [{ from: [183.3, -71.9], to: [182.6, -71.99] }, { from: [180, -72.31], to: [179.3, -72.4] }] as const : [{ from: [183.3, -71.9], to: [179.3, -72.4] }] as const), { from: [177.6, -71.6], to: [170, -71.2] }, { from: [161.2, -86.45], to: [162.6, -85.6] },
  { from: [150.1, -92.2], to: [131.6, -91.2], gates: 13.5 }, { from: [131.6, -91.1], to: [131.6, -96.4] },
];

const RAD = Math.PI / 180, spin = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
const line = ([ax, az]: Flat, [bx, bz]: Flat, low: number, high: number, thick: number, more = 0): Solid & { rot: NonNullable<Solid['rot']> } => ({ tone: 'wall', x: (ax + bx) / 2, y: (low + high) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (high - low) / 2, hz: thick, rot: spin(Math.atan2(-(bz - az), bx - ax) / RAD) });
const RAIL = 1.16, HOLDS = 24;
/** the railings at the deck's end, and over each the unseen edge that holds him on foot (src/core/physics.ts, `edge`) */
const atTheEnd = (): Solid[] => ENDS.flatMap(({ from, to, out }) => { const s = line(from, to, DECK + RAIL, DECK + HOLDS, .06, .1), t = 2 * Math.atan2(s.rot.y, s.rot.w), o = out * RAD; return [line(from, to, DECK, DECK + RAIL, .1), { ...s, edge: Math.sin(t) * Math.sin(o) + Math.cos(t) * Math.cos(o) > 0 ? 1 as const : -1 as const }]; });
/** over the stair's northern rail, from its head to where one could jump down: beyond it the ground is nobody's. In steps, so that one walks through under it */
const besideStair = (): Solid[] => ([[177.2, -72.1, 180.6, -73.47, 336.6], [180.6, -73.47, 184.4, -75, 334.4]] as const).map(([a, b, c, d, low]) => ({ ...line([a, b], [c, d], low, DECK + 8, .05, .1), edge: 1 as const }));
/** Unseen, and for him on foot alone: over the nets at the court's two short ends and its eastern side, and over the backs of the homes, whose roofs he gets on to by the wall. Beyond lies a drop of 230 m */
const overTheTop = (): Solid[] => {
  const holds = (a: Flat, b: Flat, low: number, inside: Flat): Solid => { const s = line(a, b, low, low + 16, .05, .15), t = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - inside[0]) * Math.sin(t) + (s.z - inside[1]) * Math.cos(t) > 0 ? 1 : -1 }; }, { nw, ne, sw, se } = COURT, mid: Flat = [(nw[0] + se[0]) / 2, (nw[1] + se[1]) / 2];
  return [holds(nw, ne, NET - .3, mid), holds(sw, se, NET - .3, mid), holds(ne, se, NET - .3, mid), ...HOMES.map((h) => holds([h.x0, MID + h.side * 9.95], [h.x1, MID + h.side * 9.95], h.top - 1.5, [(h.x0 + h.x1) / 2, MID]))];
};
/** the stile's steps on both sides, each from the court's floor up, and its flat top over the pipe */
export const TREADS: readonly { b0: number; b1: number; y: number }[] = ([-1, 1] as const).flatMap((k) => Array.from({ length: STILE.steps }, (_, i) => { const a = STILE.flat + i * STILE.tread, b = a + STILE.tread; return { b0: k > 0 ? a : -b, b1: k > 0 ? b : -a, y: STILE.top - (STILE.top - COURT.y) * (i + 1) / (STILE.steps + 1) }; }));
const tread = (b0: number, b1: number, y: number, deep: number): Solid => { const [x, z] = onStile(0, (b0 + b1) / 2); return { tone: 'floor', floor: 'wood', x, y: y - deep / 2, z, hx: STILE.half, hy: deep / 2, hz: (b1 - b0) / 2, rot: spin(STILE.turn) }; };
export const stile = (): Solid[] => [tread(-STILE.flat, STILE.flat, STILE.top, .1), ...TREADS.map(({ b0, b1, y }) => tread(b0 - .01, b1 + .01, y, .1)), ...([-1, 1] as const).map((k) => line(onStile(k * (STILE.half + .03), -STILE.flat), onStile(k * (STILE.half + .03), STILE.flat), STILE.top, STILE.top + 1, .04))];
export const POLES: readonly Flat[] = LANTERNS.xs.flatMap((x) => LANTERNS.qs.map((q): Flat => [x, MID + q]));
/** two planks to sit on, before the railing in the east: the middle (x, q), and how high one sits */
export const SEATS = [[173.9, 4.4], [173.9, -4.6]] as const, SEAT = { long: 1.3, half: .19, high: .45 } as const;
export function solidsOf(): Solid[] {
  const post = (x: number, z: number, y: number, high: number, half: number): Solid => ({ tone: 'wall', x, y: y + high / 2, z, hx: half, hy: high / 2, hz: half });
  return [
    ...deckStops(RAILS, [], []).map((q): Solid => ({ tone: 'wall', ...q })), ...overRails(RAILS, []).map(({ yaw = 0, ...q }): Solid => ({ tone: 'wall', ...q, rot: spin(yaw / RAD) })), ...atTheEnd(), ...besideStair(), ...overTheTop(),
    ...[-1, 1].flatMap((k) => [-1, 1].map((e): Solid => ({ tone: 'wall', x: OVER.x + e * (OVER.half + .1), y: DECK + 3.2, z: MID + k * (OVER.from - .12), hx: .26, hy: 3.2, hz: .26 }))),
    ...POLES.map(([x, z]) => post(x, z, DECK, LANTERNS.high, .09)), ...SEATS.map(([x, q]): Solid => ({ tone: 'wall', x, y: DECK + SEAT.high / 2, z: MID + q, hx: SEAT.half, hy: SEAT.high / 2, hz: SEAT.long })),
    ...BOARDS.map(([a, b]) => line(a, b, LOW, COURT.y + BOARD, .1)), ...NETS.map(([a, b]) => line(a, b, COURT.y, NET, .05)), ...stile(),
    ...SILLS.map(({ at: [x, z], turn, long }): Solid => ({ tone: 'floor', x, y: LOW + .1, z, hx: long / 2, hy: .13, hz: .24, rot: spin(turn) })),
  ];
}
