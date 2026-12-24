// What is drawn and what is solid of the Mill Roofs, for the shapes' worker (src/zone/city/shapes.ts): planks and slabs, railings, the stair, the bridge, huts with open fronts, the hoist's cage.
// The mills themselves, the towers and their walls stay the city's own; the lofts, tanks and awnings are the plain roofs' (src/zone/city/roof-shapes.ts), drawn once more here in full.
import type { Solid } from '../../core/place';
import { WEST_MARKET } from '../../look/catalogue/west-market';
import { lanterns } from '../../look/doors/fronts';
import { PARTS, type Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import { bodies, drawn } from '../../zone/city/roof-shapes';
import { KINDS, thing, type RoofRow } from '../../zone/city/roofs';
import type { Shapes } from '../../zone/city/shapes';
import { yardLamp } from '../station-road/along';
import { BENCHES, CAGE, DECKS, FEET, FILM, FOOT, GOODS, HANGS, HOIST, HUTS, IRON, LAMPS, LEDGE, LINES, LOFTS, MARKET, MILLS, NEST, PLANKS, PLINTH, RAILS, ROOM, ROOMS, SCREEN, SEATS, STEPS, THINGS, benchAt, block, on, pieces, slope, type Deck, type Link } from './plan';

const BOARD: Paint = { scan: 'wood-planks', tint: [2, 1.75, 1.6], wet: .25, grime: .55 }, OLD: Paint = { scan: 'wood-dark', tint: [1.7, 1.35, 1.1], wet: .3, grime: .6 }, RED: Paint = { scan: 'metal-flaking', tint: [1.9, .34, .18], wet: .5, grime: .45 }, IRONWORK: Paint = { scan: 'metal-flaking', tint: [.9, .85, .85], wet: .4, grime: .7 }, CAST: Paint = { scan: 'concrete-cast', tint: [1.4, 1.5, 1.8], wet: .35, grime: .7 }, SLAB: Paint = { scan: 'paving-slabs', tint: [.92, .82, .8], wet: .45, grime: .55 }, TIN: Paint = { scan: 'metal-sheet', tint: [.62, 1.1, 1], wet: .45, grime: .7 }, ROPE: Paint = { scan: 'plain', tint: [.32, .25, .15], grime: .5 };
const PLASTER: readonly Paint[] = [{ scan: 'plaster-teal', tint: [.9, .95, .9], wet: .3, grime: .7 }, { scan: 'plaster-pink', tint: [1.25, 1.3, 1.1], wet: .3, grime: .7 }, { scan: 'concrete-stained', tint: [2, 1.6, .85], wet: .3, grime: .7 }, { scan: 'plaster-mossy', tint: [1.1, 1.2, 1.4], wet: .3, grime: .7 }];
const WARM = [1, .62, .3] as const, HIGH = 1.08;
export const ROWS: readonly RoofRow[] = THINGS.map(([kind, d, x, z, turn, no]) => { const p = on(d, x, z), i = KINDS.findIndex((k) => k.name === kind); return [i, p[0], p[1], p[2], turn + d.turn, no, ...(KINDS[i]!.long ? [4.4] : [])] as unknown as RoofRow; });

/** a roof's floor: rows of slabs or boards that lie a finger over the city's own */
function deck(s: Shape, d: Deck, paint: Paint, across: number): void {
  s.at([d.x, d.y, d.z], d.turn, () => {
    const n = Math.round(d.hz * 2 / across); for (let i = 0; i < n; i++) { const a = -d.hz + i * 2 * d.hz / n, b = a + 2 * d.hz / n; s.quad([-d.hx, 0, b], [d.hx, 0, b], [d.hx, 0, a], [-d.hx, 0, a], paint, { normal: [0, 1, 0], uv: [[-d.hx, b], [d.hx, b], [d.hx, a], [-d.hx, a]] }); }
    for (const e of [-1, 1]) { s.box([-d.hx - .1, -.35, e * d.hz - .1], [d.hx + .1, .05, e * d.hz + .1], CAST, { bevel: .015 }); s.box([e * d.hx - .1, -.35, -d.hz - .1], [e * d.hx + .1, .05, d.hz + .1], CAST, { bevel: .015 }); }
  });
}
/** loose planks on two beams, seen from below as well */
function boards(s: Shape, d: Deck): void {
  s.at([d.x, d.y, d.z], d.turn, () => { const n = Math.round(d.hx * 2 / .3); for (let i = 0; i < n; i++) { const x = -d.hx + (i + .5) * 2 * d.hx / n, k = Math.sin(i * 5.7) * .06; s.box([x - .14, -.06, -d.hz + k], [x + .14, 0, d.hz + k], i % 6 === 2 ? OLD : BOARD, { bevel: .01 }); } for (const e of [-1, 1]) s.box([-d.hx - .15, -.24, e * (d.hz - .3) - .08], [d.hx + .15, -.06, e * (d.hz - .3) + .08], RED, { bevel: .015 }); });
}
/** a railing of iron posts, a red hand rail and two ropes, from a to b */
export function rail(s: Shape, a: V3, b: V3): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 1.7)), at = (k: number, up: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + up, a[2] + (b[2] - a[2]) * k];
  for (let i = 0; i <= n; i++) { s.tube([at(i / n, -.05), at(i / n, HIGH)], .028, IRONWORK, 6, true); s.tube([at(i / n, 0), at(i / n, .05)], .07, IRONWORK, 6, true); }
  s.tube([at(0, HIGH), at(1, HIGH)], .042, RED, 7, true); for (const up of [.38, .74]) for (let i = 0; i < n; i++) s.tube([at(i / n, up), at((i + .5) / n, up - .035), at((i + 1) / n, up)], .014, ROPE, 4);
}
export const railSolid = (a: V3, b: V3): Solid => { const flat = Math.hypot(b[0] - a[0], b[2] - a[2]), high = HIGH + .05, t = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 180 / Math.PI; return block([(a[0] + b[0]) / 2, Math.min(a[1], b[1]), (a[2] + b[2]) / 2], t, flat / 2, high + Math.abs(a[1] - b[1]), .05); };

/** steps up a plinth's side */
const upTo = ([mill, side, wide]: (typeof STEPS)[number]): { at: V3; turn: number; rise: number; wide: number } => { const m = MILLS[mill], d: Deck = { market: MARKET, huts: HUTS, film: FILM }[mill], turn = m.turn + side, t = turn * Math.PI / 180; return { at: [m.x + Math.sin(t) * PLINTH, d.y, m.z + Math.cos(t) * PLINTH], turn, rise: m.top - d.y, wide }; };
const N = 4, RUN = .34;
/** the side of a link: which way its right hand lies */
const aside = (l: Link): readonly [number, number] => { const dx = l.to[0] - l.from[0], dz = l.to[2] - l.from[2], n = Math.hypot(dx, dz); return [dz / n, -dx / n]; };
const off = (p: V3, [x, z]: readonly [number, number], k: number, up = 0): V3 => [p[0] + x * k, p[1] + up, p[2] + z * k];

function planks(s: Shape): void {
  const { from, to, wide } = PLANKS, steps = 20, side = aside(PLANKS), at = (k: number): V3 => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
  for (let i = 0; i < steps; i++) { const p = at((i + .5) / steps); s.box([p[0] - wide / 2, p[1] + .02, p[2] - .27], [p[0] + wide / 2, p[1] + .08, p[2] + .2], BOARD, { bevel: .012 }); }
  for (const e of [-1, 1]) { s.tube([off(at(-.02), side, e * wide / 2, -.12), off(at(1.02), side, e * wide / 2, -.12)], .1, RED, 6, true); rail(s, off(from, side, e * wide / 2), off(to, side, e * wide / 2)); }
  // struts down to the lower houses' roofs between the towers
  for (const k of [.25, .75]) for (const e of [-1, 1]) s.tube([off(at(k), side, e * wide / 2, -.2), off(at(k), side, e * .2, -5)], .06, IRONWORK, 6);
}
function hangs(s: Shape): void {
  const many = 34, line = pieces(HANGS, many), side = aside(HANGS), w = HANGS.wide / 2, turn = Math.atan2(HANGS.to[0] - HANGS.from[0], HANGS.to[2] - HANGS.from[2]) * 180 / Math.PI;
  for (let i = 0; i < many; i++) { const a = line[i]!, b = line[i + 1]!, k = Math.sin(i * 7.3) * .02; s.at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], turn, () => s.box([-w - .06 + k, -.05, -.195], [w + .06 + k, 0, .195], i % 7 === 3 ? OLD : BOARD, { bevel: .01 })); }
  for (const e of [-1, 1]) {
    const up = (q: V3, h: number): V3 => off(q, side, e * w, h); s.tube(line.filter((_, i) => i % 2 === 0).map((q) => up(q, -.05)), .035, IRONWORK, 6); s.tube(line.filter((_, i) => i % 2 === 0).map((q, i, l) => up(q, HIGH + .55 * (1 - Math.sin(i / (l.length - 1) * Math.PI)))), .035, IRONWORK, 6); s.tube(line.filter((_, i) => i % 2 === 0).map((q) => up(q, .55)), .016, ROPE, 4);
    for (let i = 0; i <= many; i += 2) s.tube([up(line[i]!, 0), up(line[i]!, HIGH + .55 * (1 - Math.sin(i / many * Math.PI)))], .012, ROPE, 4);
    for (const end of [line[0]!, line[many]!]) { s.tube([up(end, -.1), up(end, 2.5)], .085, RED, 8, true); s.lamp({ at: up(end, 2.3), colour: WARM, power: 9, reach: 6, kind: 'lamp' }); }
  }
}
/** the two flights of the iron stair, their landing, and the way off at its foot */
export const flights = (): readonly { a: V3; b: V3 }[] => [{ a: [IRON.x[0], HUTS.y, IRON.from], b: [IRON.x[0], IRON.mid, IRON.turn] }, { a: [IRON.x[1], IRON.mid, IRON.turn], b: [IRON.x[1], LOFTS.y, IRON.from] }];
const plates = (): readonly (readonly [x0: number, x1: number, z0: number, z1: number, y: number])[] => [[IRON.x[0] - .8, on(HUTS, -5.4, 0)[0] + .35, IRON.from - .02, IRON.from + 1.5, HUTS.y], [IRON.x[1] - IRON.half, IRON.x[0] + IRON.half, IRON.far, IRON.turn + .02, IRON.mid], [on(LOFTS, 5.4, 0)[0] - .1, IRON.x[1] + IRON.half, IRON.from - .02, IRON.from + 1.5, LOFTS.y]];
/** its railings: a to b */
const stairRails = (): readonly (readonly [V3, V3])[] => { const h = IRON.half, [p, q] = IRON.x, [, L] = flights(); return [
  [[p - h, HUTS.y, IRON.from], [p - h, IRON.mid, IRON.turn]], [[p + h, HUTS.y, IRON.from], [p + h, IRON.mid, IRON.turn]], [[q - h, IRON.mid, IRON.turn], [q - h, L!.b[1], IRON.from]], [[q + h - .02, IRON.mid, IRON.turn], [q + h - .02, L!.b[1], IRON.from]],
  [[q - h, IRON.mid, IRON.turn], [q - h, IRON.mid, IRON.far]], [[q - h, IRON.mid, IRON.far], [p + h, IRON.mid, IRON.far]], [[p + h, IRON.mid, IRON.far], [p + h, IRON.mid, IRON.turn]], [[p - .8, HUTS.y, IRON.from + 1.5], [p - .8, HUTS.y, IRON.from]], [[on(HUTS, -5.4, 0)[0] + .3, HUTS.y, IRON.from + 1.5], [p - .8, HUTS.y, IRON.from + 1.5]], [[q + h, LOFTS.y, IRON.from], [q + h, LOFTS.y, IRON.from + 1.5]], [[q + h, LOFTS.y, IRON.from + 1.5], [on(LOFTS, 5.4, 0)[0], LOFTS.y, IRON.from + 1.5]],
]; };
function ironStair(s: Shape): void {
  for (const { a, b } of flights()) { const n = Math.round(Math.abs(a[1] - b[1]) / .2); for (let i = 0; i < n; i++) { const k = (i + .5) / n, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k; s.box([a[0] - IRON.half, y - .02, z - .17], [a[0] + IRON.half, y + .02, z + .17], IRONWORK, {}); } for (const e of [-1, 1]) s.box([-.03, -.14, 0], [.03, .1, .01], RED, {}), s.tube([[a[0] + e * IRON.half, a[1] - .08, a[2]], [b[0] + e * IRON.half, b[1] - .08, b[2]]], .075, RED, 5, true); }
  for (const [x0, x1, z0, z1, y] of plates()) { s.box([x0, y - .08, z0], [x1, y, z1], IRONWORK, { bevel: .01 }); for (const e of [z0 + .1, z1 - .1]) s.tube([[x0, y - .13, e], [x1, y - .13, e]], .06, RED, 5, true); }
  for (const [a, b] of stairRails()) rail(s, a, b); s.lamp({ at: [IRON.x[1], IRON.mid + 2.3, IRON.far + .25], colour: WARM, power: 13, reach: 9, kind: 'lamp' }); s.box([IRON.x[1] - .1, IRON.mid + 2.3, IRON.far], [IRON.x[1] + .1, IRON.mid + 2.45, IRON.far + .3], IRONWORK, {});
}
/** a hut with an open front: its walls, its roof of ribbed tin, the shop in it */
export function room(b: Block, q: (typeof ROOMS)[number], i: number): void {
  const s = b.walls, w = q.wide / 2, { deep, high } = ROOM, wall = PLASTER[i % PLASTER.length]!, hole = q.wide - .5; b.at(on(q.deck, q.x, q.z), q.turn + q.deck.turn, () => {
    s.box([-w, 0, -deep], [w, high, -deep + .1], wall, { skip: 'y' }); for (const e of [-1, 1]) { s.box([e < 0 ? -w : w - .1, 0, -deep], [e < 0 ? -w + .1 : w, high, 0], wall, { skip: 'y' }); s.box([e < 0 ? -w : hole / 2, 0, -.12], [e < 0 ? -hole / 2 : w, high, .04], OLD, { skip: 'y', bevel: .015 }); }
    s.box([-w, 2.45, -.12], [w, high, .05], OLD, { bevel: .015 }); s.box([-w - .02, 0, -deep - .02], [w + .02, .16, -deep + .02], CAST, { skip: 'y' });
    // the roof falls to the back, and reaches out over whoever stands before it
    const waves = Math.round((q.wide + .5) / .17); for (const side of [1, -1]) { const ids: number[] = [], n = waves * 4; for (const [z, y] of [[.95, high + .32], [-deep - .3, high + .02]] as const) for (let k = 0; k <= n; k++) { const x = -w - .25 + k * (q.wide + .5) / n; ids.push(s.point([x, y + Math.cos(k / n * waves * 6.2832) * .02 + .03, z], [Math.sin(k / n * waves * 6.2832) * .45 * side, side, 0], x, z, side > 0 ? TIN : { ...TIN, tint: [.3, .5, .46] })); } for (let k = 0; k < n; k++) { const [a, c, d, e] = [ids[k]!, ids[k + 1]!, ids[k + n + 2]!, ids[k + n + 1]!]; if (side > 0) { s.tri(a, c, d); s.tri(a, d, e); } else { s.tri(a, d, c); s.tri(a, e, d); } } }
    for (const x of [-w + .1, w - .1]) { s.tube([[x, high + .28, .9], [x, high, -deep]], .035, OLD, 5); s.tube([[x, 2.1, .03], [x, high + .24, .8]], .022, IRONWORK, 5); }
    b.draw('shop', [0, .01, -.06], 0, { seed: q.seed, wide: hole, high: 2.4, trade: q.trade, open: true }); b.draw('board', [0, 2.48, .07], 0, { seed: q.seed + 3, wide: Math.min(2.6, hole), high: .52, sign: q.sign, open: true }); s.lamp({ at: [0, 2.35, .7], colour: WARM, power: 13, reach: 6, kind: 'lamp' });
  });
}
/** the water carriers' cage, its wheel and its rope, where it comes up beside the market's corner */
function hoist(s: Shape): void {
  const { x, z } = HOIST, Y = MARKET.y, w = 1; for (const [a, b] of [[-w, -w], [w, -w], [-w, w], [w, w]] as const) s.tube([[x + a, Y, z + b], [x + a, Y + 2.7, z + b]], .06, RED, 8, true); for (const y of [Y + 2.7, Y + .06]) for (const [a, b, c, d] of [[-w, -w, w, -w], [w, -w, w, w], [w, w, -w, w], [-w, w, -w, -w]] as const) s.tube([[x + a, y, z + b], [x + c, y, z + d]], .05, RED, 6, true);
  s.box([x - w, Y, z - w], [x + w, Y + .05, z + w], BOARD, { skip: 'y' }); for (const [a, b, c, d] of [[-w, w, w, w], [-w, -w, -w, w]] as const) for (let i = 1; i < 12; i++) { const k = i / 12; s.tube([[x + a + (c - a) * k, Y, z + b + (d - b) * k], [x + a + (c - a) * k, Y + 2.7, z + b + (d - b) * k]], .011, IRONWORK, 4); }
  // the beam over it, with the wheel, and jars of water that wait beside it
  s.tube([[x, Y + 4.1, z - 2], [x, Y + 4.1, z + 1.9]], .1, OLD, 8, true); for (const e of [-1, 1]) s.tube([[x + e * .8, Y, z - 1.9], [x, Y + 4.1, z - 1.7]], .07, OLD, 7); s.tube(Array.from({ length: 19 }, (_, i): V3 => { const a = i / 18 * 6.2832; return [x, Y + 3.55 + Math.sin(a) * .42, z + Math.cos(a) * .42]; }), .045, IRONWORK, 6); s.tube([[x, Y + 3.95, z], [x, Y + 2.7, z]], .025, ROPE, 5); for (let k = 0; k < 4; k++) { const a = k * .785; s.tube([[x, Y + 3.55 - Math.sin(a) * .42, z - Math.cos(a) * .42], [x, Y + 3.55 + Math.sin(a) * .42, z + Math.cos(a) * .42]], .02, IRONWORK, 4); }
  s.lamp({ at: [x, Y + 2.5, z], colour: WARM, power: 13, reach: 7, kind: 'lamp' }); s.box([x - .12, Y + 2.52, z - .12], [x + .12, Y + 2.66, z + .12], IRONWORK, {});
}
/** poles and a cloth: what is shown on it is in film.ts */
function screen(s: Shape): void {
  s.at([SEATS.x, SEATS.y, SEATS.z], SEATS.turn, () => { const { z, wide, high, up } = SCREEN, w = wide / 2, foot = FILM.y - SEATS.y; for (const e of [-1, 1]) { s.tube([[e * (w + .2), foot, z - .06], [e * (w + .2), up + high + .5, z - .06]], .09, OLD, 8, true); s.tube([[e * (w + .2), up + high, z - .06], [e * (w + .8), foot, z + .6]], .03, ROPE, 5); s.box([e * (w + .2) - .25, foot, z - .3], [e * (w + .2) + .25, foot + .3, z + .2], CAST, { skip: 'y', bevel: .02 }); } for (const y of [up - .12, up + high + .12]) s.tube([[-w - .35, y, z - .06], [w + .35, y, z - .06]], .06, OLD, 7, true); s.quad([w, up, z - .09], [-w, up, z - .09], [-w, up + high, z - .09], [w, up + high, z - .09], { scan: 'plain', tint: [.32, .3, .27], grime: .6 });
    for (let i = 0; i <= 10; i++) for (const y of [up - .06, up + high + .06]) s.tube([[-w + i * wide / 10, y - .06, z - .03], [-w + i * wide / 10, y + .06, z - .06]], .01, ROPE, 3);
    s.lamp({ at: [0, up + high * .5, z + 1.1], colour: [.62, .75, 1], power: 20, reach: 9, kind: 'lamp' }); });
}

const feet = (): { at: V3; turn: number }[] => Object.values(MILLS).flatMap((m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const t = m.turn * Math.PI / 180, x = a! * FEET, z = b! * FEET; return { at: [m.x + Math.cos(t) * x + Math.sin(t) * z, m.top - .05, m.z - Math.sin(t) * x + Math.cos(t) * z] as V3, turn: m.turn }; }));
/** all that holds him or stands in his way, but for the city's own */
export const stood = (): Solid[] => [
  ...ROWS.flatMap((r) => thing(r, () => 0)).map(({ paint: _, of: __, ...q }) => q as Solid), ...feet().map(({ at, turn }) => block(at, turn, FOOT, .4, FOOT)),
  ...GOODS.map(([part, d, x, z, turn]) => { const [w, deep, h] = PARTS[part].size, t = turn * Math.PI / 180, back = part === 'stall' ? deep! / 2 : 0; return block(on(d, x + Math.sin(t) * back, z + Math.cos(t) * back), turn + d.turn, w! * .46, h!, deep! * .46); }),
  ...BENCHES.map(([x, z]) => { const [w, deep, h] = WEST_MARKET['market-bench'].size; return block(benchAt([x, z]), SEATS.turn, w! * .46, h!, deep! * .46); }), ...CAGE.map(([x, z]) => block(on(FILM, x, z), FILM.turn, .15, 5.9, .15)), ...LAMPS.map(([d, x, z]) => block(on(d, x, z), d.turn, .12, 3.2, .12)),
  ...ROOMS.flatMap((q) => { const w = q.wide / 2, t = q.turn * Math.PI / 180, at = (x: number, z: number): V3 => on(q.deck, q.x + Math.cos(t) * x + Math.sin(t) * z, q.z - Math.sin(t) * x + Math.cos(t) * z), turn = q.turn + q.deck.turn; return [block(at(0, -ROOM.deep / 2), turn, w, ROOM.high, ROOM.deep / 2)]; }),
  ...[-1, 1].map((e) => block(on(SEATS, e * (SCREEN.wide / 2 + .2), SCREEN.z, FILM.y - SEATS.y), SEATS.turn, .2, 6, .2)), block(on(SEATS, 0, SCREEN.z - .08, SCREEN.up), SEATS.turn, SCREEN.wide / 2, SCREEN.high, .05),
  // the cage is open to the north and the east
  block([HOIST.x, MARKET.y, HOIST.z + 1], 0, 1.05, 2.75, .05), block([HOIST.x - 1, MARKET.y, HOIST.z], 0, .05, 2.75, 1.05),
];
export const ground = (): Solid[] => {
  const bridge = pieces(HANGS, 8), side = aside(HANGS), walk = aside(PLANKS), steps = STEPS.map(upTo);
  return [
    ...[...DECKS, LEDGE, NEST].map((d) => ({ ...block([d.x, d.y - .2, d.z], d.turn, d.hx, .2, d.hz, 'floor') })), /* (all three: the city's own under the huts' mill was no hindrance in the game, and he walked into it) */ ...Object.values(MILLS).map((m) => block([m.x, m.top - 1.18, m.z], m.turn, PLINTH, 1.18, PLINTH, 'floor')), slope(PLANKS.from, PLANKS.to, PLANKS.wide), ...[-1, 1].map((e) => railSolidUp(off(PLANKS.from, walk, e * PLANKS.wide / 2), off(PLANKS.to, walk, e * PLANKS.wide / 2))).flat(),
    ...bridge.slice(1).flatMap((b, i) => [slope(bridge[i]!, b, HANGS.wide), ...[-1, 1].map((e) => railSolid(off(bridge[i]!, side, e * HANGS.wide / 2), off(b, side, e * HANGS.wide / 2)))]),
    ...flights().map(({ a, b }) => slope(a, b, IRON.half * 2)), ...plates().map(([x0, x1, z0, z1, y]) => block([(x0 + x1) / 2, y - .1, (z0 + z1) / 2], 0, (x1 - x0) / 2, .1, (z1 - z0) / 2, 'floor')), ...stairRails().flatMap(([a, b]) => railSolidUp(a, b)),
    ...steps.map(({ at, turn, rise, wide }) => { const t = turn * Math.PI / 180, far = N * RUN; return slope([at[0] + Math.sin(t) * far, at[1], at[2] + Math.cos(t) * far], [at[0], at[1] + rise, at[2]], wide); }),
    ...RAILS.map(([d, ax, az, bx, bz]) => railSolid(on(d, ax, az), on(d, bx, bz))), ...stood(),
  ];
};
/** a railing that rises: in pieces, so that none is higher than a railing */
export function railSolidUp(a: V3, b: V3): Solid[] { const n = Math.max(1, Math.ceil(Math.abs(a[1] - b[1]) / .5)), at = (k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; return Array.from({ length: n }, (_, i) => railSolid(at(i / n), at((i + 1) / n))); }

export const PLAN: StreetPlan = { id: 'mill-roofs', seed: 1957, bare: true, way: [[153, MARKET.y, -146], [146, MARKET.y, -153], [152, MARKET.y, -160.6], [157, MARKET.y, -161.5], [157, HUTS.y, -171], [157, HUTS.y, -197], [154.5, FILM.y, -212.4], [150.6, FILM.y, -222]].map((at, i) => ({ at: at as [number, number, number], free: 2, ...(i === 3 || i === 5 ? { steps: 20 } : {}) })), yard: 5, fronts: [] };
export const shapes: Shapes = () => {
  const { look, solids: _, lamps, prints } = streetShapes(PLAN, (b) => {
    const s = b.walls; deck(s, MARKET, SLAB, 3); deck(s, HUTS, BOARD, 1.8); deck(s, LOFTS, BOARD, 1.8); deck(s, FILM, SLAB, 3); boards(s, LEDGE); boards(s, NEST); s.lamp({ at: on(NEST, 0, 0, 2.4), colour: WARM, power: 13, reach: 7, kind: 'lamp' });
    for (const m of Object.values(MILLS)) s.at([m.x, m.top, m.z], m.turn, () => { s.quad([-PLINTH, .012, PLINTH], [PLINTH, .012, PLINTH], [PLINTH, .012, -PLINTH], [-PLINTH, .012, -PLINTH], BOARD, { normal: [0, 1, 0], uv: [[-4.5, 4.5], [4.5, 4.5], [4.5, -4.5], [-4.5, -4.5]] }); for (const e of [-1, 1]) { s.box([-PLINTH - .06, -.22, e * PLINTH - .06], [PLINTH + .06, .05, e * PLINTH + .06], RED, { bevel: .015 }); s.box([e * PLINTH - .06, -.22, -PLINTH - .06], [e * PLINTH + .06, .05, PLINTH + .06], RED, { bevel: .015 }); } });
    for (const m of Object.values(MILLS)) s.at([m.x, m.top, m.z], m.turn, () => s.box([-PLINTH - .01, -1.13, -PLINTH - .01], [PLINTH + .01, -.02, PLINTH + .01], CAST, { skip: 'y' }));
    for (const { at, turn } of feet()) s.at(at, turn, () => s.box([-FOOT, 0, -FOOT], [FOOT, .4, FOOT], CAST, { skip: 'y', bevel: .03 }));
    for (const { at, turn, rise, wide } of STEPS.map(upTo)) s.at(at, turn, () => { for (let i = 0; i < N; i++) s.box([-wide / 2, 0, (N - 1 - i) * RUN - .06], [wide / 2, rise * (i + 1) / N, (N - i) * RUN], CAST, { skip: 'yz', bevel: .015 }); });
    for (const [d, ax, az, bx, bz] of RAILS) rail(s, on(d, ax, az), on(d, bx, bz)); planks(s); hangs(s); ironStair(s); hoist(s); screen(s);
    ROOMS.forEach((q, i) => { room(b, q, i); }); for (const r of ROWS) { bodies(s, r); drawn(s, r); }
    for (const [part, d, x, z, turn, seed] of GOODS) b.draw(part, on(d, x, z), turn + d.turn, { seed, ...(part === 'stall' ? { wide: 2.6, out: 1.05 } : part === 'pot' ? { high: .8 } : {}) });
    for (const [d, x, z, turn] of LAMPS) s.at(on(d, x, z), turn + d.turn, () => yardLamp(s)); LINES.forEach(([d, x, z, up, e, u, v, high], i) => { const a = on(d, x, z, up), c = on(e, u, v, high); lanterns(s, a, c, { seed: 320 + i, count: Math.max(3, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 1.4)) }); });
  });
  for (const l of lamps) if (l.kind === 'lamp' && l.power < 24) l.power *= .8; return { look, prints, solids: [], lamps, ground: { solids: ground() } };
};
