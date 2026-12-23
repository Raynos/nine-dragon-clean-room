// What of this street is solid beside the city's own pieces, without anything that needs a page: the bake of the enemies' floors reads it too (src/zone/city/bake.ts).
import type { Solid } from '../../core/place';
import { DECKS, GATE, HER, HERS, LONG, MASTS, OPEN_END, RAIL, ROAD, TABLES, on, type V2 } from './where';

interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
const RAD = Math.PI / 180, box = ([x, z]: V2, low: number, high: number, wide: number, deep: number, turn: number): Flat => ({ x, y: ROAD + (low + high) / 2, z, hx: wide / 2, hy: (high - low) / 2, hz: deep / 2, yaw: turn * RAD });
const between = (a: V2, b: V2): V2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], side = (x: number): V2 => { const a = GATE.turn * RAD; return [GATE.at[0] + x * Math.cos(a), GATE.at[1] - x * Math.sin(a)]; };
const along = (a: V2, b: V2, thick: number): Flat => { const [x, z] = between(a, b); return { x, y: 0, z, hx: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 0.05, hy: 0.55, hz: thick / 2, yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) }; };
/** what of ours one bumps into. The strip before her house is ours too: the city leaves a gap there */
export const solidsOf = (): Flat[] => [
  box(between(RAIL[0], RAIL[1]), 0, 1.1, 7.8, 0.1, 69.5), /* (the wall left and right of the gate, and over it) */ box(side(-1.5), 0, 3.4, 0.5, 0.4, GATE.turn), box(side(1.8), 0, 3.4, 1.1, 0.4, GATE.turn), box(side(0), GATE.high + 0.2, 3.4, 2.5, 0.4, GATE.turn), ...MASTS.map(([x, y, z]) => box([x, z], y - ROAD, y - ROAD + 3, 0.2, 0.2, 0)), ...TABLES.map(([l, w]) => box(on(l, w), 0, 0.76, 0.95, 0.95, 0)),
  ...DECKS.flatMap((y) => OPEN_END.slice(1).map((b, i) => ({ ...along(OPEN_END[i]!, b, 0.1), y: y + 0.55 }))),
];
const ends = OPEN_END.slice(1).map((b, i) => [OPEN_END[i]!, b] as const);
/** over the rails at the decks' open ends and over the one at the river, unseen: it holds him on foot, and him alone (src/core/physics.ts, `edge`) */
const over = (y: number, [a, b]: readonly [V2, V2], inside: V2, high = 5): Solid => { const s = solid({ ...along(a, b, 0.1), y: y + 1.1 + high / 2, hy: high / 2 }, 'wall'), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); return { ...s, edge: (s.x - inside[0]) * Math.sin(yaw) + (s.z - inside[1]) * Math.cos(yaw) > 0 ? 1 : -1 }; };
const guards = (): Solid[] => [...DECKS.flatMap((y) => ends.map((e) => over(y, e, [-83.7, -33.3], /* (it ends below the landing over it, or one leaps from there on to its top and walks off its end) */ y === ROAD ? 5 : 3.4))), over(ROAD, [on(LONG - 0.08, 4.7), on(LONG - 0.08, -6.6)], on(0, 0)), /* the stair's landings between two decks, towards the water: past the deck's corner lies the lane, 36 m down */ ...[84.44, 99.78].map((y) => over(y, [[-83.66, -36.42], [-85.44, -29.54]], [-88, -34], 3.4)), /* the parapet between the public stair and the river: one leaps on to it */ over(ROAD + 0.4, [[-90.8, -37.92], [-85.4, -36.52]], [-87.5, -33])];
const floor = (): Flat => box(on((HER[0] + LONG) / 2, (HERS - 4.6) / 2 - 0.5), -0.3, 0, LONG - HER[0], 2.3, -20.5);
const solid = ({ yaw, ...b }: Flat, tone: Solid['tone']): Solid => ({ tone, ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
export const floors = (): Solid[] => [...solidsOf().map((q) => solid(q, 'wall')), solid(floor(), 'floor'), ...guards()];
