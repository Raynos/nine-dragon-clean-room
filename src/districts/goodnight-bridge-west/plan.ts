// The western third of Goodnight Bridge as the street kit takes it, and its solids: the railings, the drums, wheel and derrick, and the stair to the ledge.
import type { Solid } from '../../core/place';
import type { Front, StreetPlan, WayPoint } from '../../look/street/plan';
import { deckStops } from '../goodnight-bridge/deck';
import { DECK, MID } from '../goodnight-bridge/where';
import { BENCH, DERRICK, DRUMS, FROM, HEAD, HOMES, LEDGE, LEVELS, onSpan, RAILS, ROW, SPAN, STAIR, step, TERRACE, TO, WHEEL } from './where';

type Flat = readonly [x: number, z: number];
/** who trades here; all others are front rooms */
const SELLS: Readonly<Record<string, NonNullable<Front['sells']>>> = { 'rope s2': ['noodles'], 'rope s3': ['hardware'], 'rope n2': ['coats'], 'rope n4': ['hardware'], 'rope s6': ['tea'], 'rope n5': ['herbs', 'cakes'], 'rope s7': ['tailor'] };
const way = (x: number, over?: number): WayPoint => ({ at: [x, DECK, MID], free: 6, ...(over ? { over } : {}) }), floor = [DECK, DECK] as const;
export const PLAN: StreetPlan = {
  id: 'goodnight-bridge-west', seed: 3371, bare: true, yard: 6,
  way: [way(TO), way(-124), way(-144), way(-158), way(FROM)],
  fronts: HOMES.map((h): Front => ({ id: h.id, left: h.side > 0 ? [h.x1, MID + h.from] : [h.x0, MID - h.from], right: h.side > 0 ? [h.x0, MID + h.from] : [h.x1, MID - h.from], foot: floor, top: h.top, deep: h.to - h.from, doors: [], ground: SELLS[h.id] ? 'shops' : 'homes', ...(SELLS[h.id] && { sells: SELLS[h.id]! }) })),
};

const spin = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) });
const RAIL = 1.16;
const wall = ([ax, az]: Flat, [bx, bz]: Flat, low: number, high: number, thick = .06): Solid => ({ tone: 'wall', x: (ax + bx) / 2, y: (low + high) / 2, z: (az + bz) / 2, hx: Math.abs(bx - ax) / 2 + thick, hy: (high - low) / 2, hz: Math.abs(bz - az) / 2 + thick });
const slab = (x0: number, x1: number, z0: number, z1: number, y: number, deep = .12): Solid => ({ tone: 'floor', floor: 'metal', x: (x0 + x1) / 2, y: y - deep / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: deep / 2, hz: (z1 - z0) / 2 });
/** both flights: a slab for each tread, and beside them, on both sides, a railing that goes down with it every fifth tread */
function stair(): Solid[] {
  const out: Solid[] = []; for (const low of [false, true]) { const [z0, z1] = low ? STAIR.lower : STAIR.upper; for (let i = 0; i < STAIR.n; i++) { const { y, x0, x1 } = step(low, i); out.push(slab(x0 - .01, x1 + .01, z0, z1, y, .14)); }
    for (let i = 0; i < STAIR.n; i += 5) { const a = step(low, i), b = step(low, i + 4), x0 = Math.min(a.x0, b.x0), x1 = Math.max(a.x1, b.x1); for (const z of [z0 + .06, z1 - .06]) out.push(wall([x0, z], [x1, z], b.y - .1, a.y + RAIL - .15)); } }
  return out;
}
/** the hanging bridge: a slab for each half metre, and on both sides ropes that hold him, as they are drawn */
function span(): Solid[] {
  const out: Solid[] = [slab(TERRACE.x0, TERRACE.x1, TERRACE.z0, TERRACE.z1, ROW, .1)], n = 29; for (let i = 0; i < n; i++) { const [x, y] = onSpan((i + .5) / n), [, , z0] = onSpan(i / n), [, , z1] = onSpan((i + 1) / n); out.push(slab(x - SPAN.half, x + SPAN.half, z0 - .02, z1 + .02, y, .1)); }
  for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const [x0, y0, z0] = onSpan(i / 9, e * SPAN.half), [x1, y1, z1] = onSpan((i + 1) / 9, e * SPAN.half); out.push(wall([x0, z0], [x1, z1], Math.min(y0, y1) - .1, Math.max(y0, y1) + 1.05, .04)); }
  return out;
}
/** the feet the stair stands on: x, z, from, to */
export const LEGS: readonly (readonly [number, number, number, number])[] = [[-191.2, -70.2, LEDGE - .2, STAIR.half], [-191.2, -64.2, LEDGE - .2, STAIR.half], [-189.15, -61.35, LEDGE - .2, STAIR.half], [-186, -70.3, LEDGE - .2, step(false, 24).y - .3], [-179.05, -70.3, LEDGE - .2, DECK - .2]];
export function solidsOf(): Solid[] {
  const block = (x: number, q: number, hx: number, hy: number, hz: number, turn = 0): Solid => ({ tone: 'wall', x, y: DECK + hy, z: MID + q, hx, hy, hz, ...(turn ? { rot: spin(turn) } : {}) });
  return [
    ...deckStops(RAILS, [], []).map((q): Solid => ({ tone: 'wall', ...q })), ...LEVELS.map(({ from, to, y }) => wall(from, to, y, y + RAIL)),
    slab(HEAD.x0, HEAD.x1 + .05, HEAD.z0, HEAD.z1, DECK, .24), slab(STAIR.end, STAIR.turn, STAIR.upper[0], STAIR.lower[1], STAIR.half, .24), ...stair(), ...span(), ...LEGS.map(([x, z, low, high]) => wall([x, z], [x, z], low, high, .11)),
    ...DRUMS.map(([x, q, r, half, , turn]) => (turn === undefined ? block(x, q, r * .86, half, r * .86) : block(x, q, r * .86, r, half, turn))),
    block(WHEEL.x, WHEEL.q, .34, (WHEEL.axle + WHEEL.r) / 2, WHEEL.r), block(BENCH.x, BENCH.q, 1, .47, .36), block(DERRICK.x, DERRICK.q, .3, DERRICK.high / 2, .3),
  ];
}
