// The roof of the house beside the theatre, 31 m over the terrace: four small homes on four levels round a yard, with washing between them, a stair house at
// its north end and the whole gorge before its western wall. From roof to roof one gets round the yard in seven jumps, none wider than 3 m: `RUN` says where.
// The floor itself is the city's. It stands before mission 6 and after it. Everything is in the house's own frame: x along it to the north, z to the lane.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import type { Placed } from '../../look/street/by-hand';
import { hut, hutSolids, type Hut } from '../../look/street/hut';
import type { Box } from '../../zone/city/district';
import type { Mark } from '../../../pages/one/types';

/** the middle of that roof in the city, and how the house is turned (degrees) */
export const ROOF = { at: [157.445, 223, 15.577], turn: 120.813 } as const;
const YAW = ROOF.turn * Math.PI / 180, COS = Math.cos(YAW), SIN = Math.sin(YAW);
/** a place on it, `up` over its floor */
export const onRoof = (x: number, z: number, up = 0): V3 => [ROOF.at[0] + COS * x + SIN * z, ROOF.at[1] + up, ROOF.at[2] - SIN * x + COS * z];
/** somebody who stands there and looks towards another place of it */
export const markOn = (x: number, z: number, tx: number, tz: number, up = .05): Mark => { const [a, y, b] = onRoof(x, z, up), [c, , d] = onRoof(tx, tz); return { at: { x: a, y, z: b }, facing: Math.atan2(c - a, d - b) }; };
/** its edges, in order round it: it is an L, the northern part 6.4 m wide */
const WEST = -10.1, EDGE = [[WEST, -7], [7.95, -7], [7.95, .6], [19.72, .6], [19.72, 7], [WEST, 7]] as const;
const FLOOR = .03;
/** how high the wall is on each: before the gorge it is a low one with a rail on it, for a lens behind him sees over that */
const wallOf = (i: number): number => (i === EDGE.length - 1 ? .42 : 1);

const WOOD: Paint = { scan: 'wood-planks', tint: [.56, .4, .28], grime: .5 }, IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .5, grime: .8 }, TAR: Paint = { scan: 'concrete-stained', tint: [.6, .57, .53], wet: .8, grime: .8 }, COPING: Paint = { scan: 'concrete-cast', tint: [.8, .76, .7], wet: .8, grime: .8 };
const TIN: Paint = { scan: 'roof-tin', tint: [.6, .5, .42], wet: .9, grime: .8 }, PLANKS: Paint = { scan: 'wood-planks', tint: [.62, .5, .38], wet: .6, grime: .7 }, SHADE: Paint = { scan: 'metal-green', tint: [.9, 1, .9], grime: .6, wet: .5 }, TILES: Paint = { scan: 'paving-slabs', tint: [.62, .56, .5], wet: .6, grime: .6 };
const inner = (r: number, g: number, b: number): Paint => ({ scan: 'plaster-teal', tint: [r, g, b], grime: .5 }), frame = (r: number, g: number, b: number): Paint => ({ scan: 'wood-dark', tint: [r, g, b], grime: .4 });
const home = (x: number, z: number, up: number, size: Hut['size'], openings: Hut['openings'], outer: Paint, wood: Paint, walls = inner(.9, .84, .7)): Hut => ({ at: onRoof(x, z, up), turn: ROOF.turn, size, openings, outer, inner: walls, floor: WOOD, roof: TIN, frame: wood });
const DOOR = { wide: 1.2, high: 2.27 } as const;
/** the mother of five; the one up the steps; the one over the workshop; and the last, open to the yard, with a man, a boy and two chairs */
export const HOMES = {
  five: home(6.4, 5, FLOOR, [4.4, 3.7, 2.83], [{ side: 'n', at: -1.1, ...DOOR }, { side: 'n', at: .95, wide: 1.5, low: .95, high: 2.1 }], { scan: 'metal-green', tint: [.8, .9, .82], wet: .6, grime: .8 }, frame(.5, .2, .13)),
  steps: home(-5.6, 4.95, 1.5, [4.3, 3.7, 2.86], [{ side: 'n', at: 1.2, ...DOOR }, { side: 'n', at: -.9, wide: 1.4, low: .95, high: 2.1 }], { scan: 'wood-planks', tint: [.5, .56, .5], wet: .5, grime: .7 }, frame(.2, .42, .36)),
  over: home(-5.6, -5, 2.96, [4.3, 3.6, 2.7], [{ side: 's', at: 1.2, ...DOOR }, { side: 's', at: -.8, wide: 1.5, low: .9, high: 2 }, { side: 'n', at: 0, wide: 2.4, low: .9, high: 2 }], { scan: 'metal-sheet', tint: [.72, .56, .44], wet: .6, grime: .85 }, frame(.42, .3, .12)),
  two: home(5.35, -4.7, FLOOR, [4.9, 4.2, 2.93], [{ side: 's', at: .3, wide: 2.6, high: 2.45 }, { side: 'n', at: .2, wide: 2.2, low: .95, high: 2.15 }], { scan: 'plaster-mossy', tint: [.86, .82, .74], wet: .5, grime: .7 }, frame(.24, .34, .42), inner(.95, .8, .6)),
} as const satisfies Record<string, Hut>;
/** where the stair comes up */
const STAIRS: Hut = { ...home(17.95, 3.6, FLOOR, [2.4, 3, 2.6], [{ side: 'w', at: 0, ...DOOR }], { scan: 'concrete-cast', tint: [.74, .7, .64], wet: .6, grime: .8 }, frame(.5, .2, .13)) };
/** what else one can stand on, by the middle, half its size and how high: a coal shed, and three frames of iron and boards */
const SHED = { x: 13.4, z: 5.35, hx: 1.7, hz: 1.45, top: 2.5 } as const, FRAMES = [{ x: .85, z: 5.1, hx: 1.35, hz: 1.5, top: 3.7 }, { x: -6.6, z: -.25, hx: 1.3, hz: 1.3, top: 5.1 }, { x: -.2, z: -5.2, hx: 1.25, hz: 1.4, top: 4.6 }] as const;
const topOf = (h: Hut, x: number, z: number): readonly [number, number, number, number, number] => [x, z, h.size[0] / 2, h.size[1] / 2, h.at[1] - ROOF.at[1] + h.size[2] + .14];
/** the way over the roofs, in its order: x, z, half its size, how high over the floor. The homes among them are 2, 4, 6 and 8 (from 1) */
export const RUN: readonly (readonly [x: number, z: number, hx: number, hz: number, high: number])[] = [
  [SHED.x, SHED.z, SHED.hx, SHED.hz, SHED.top], topOf(HOMES.five, 6.4, 5), ...FRAMES.slice(0, 1).map((f) => [f.x, f.z, f.hx, f.hz, f.top] as const), topOf(HOMES.steps, -5.6, 4.95),
  ...FRAMES.slice(1, 2).map((f) => [f.x, f.z, f.hx, f.hz, f.top] as const), topOf(HOMES.over, -5.6, -5), ...FRAMES.slice(2).map((f) => [f.x, f.z, f.hx, f.hz, f.top] as const), topOf(HOMES.two, 5.35, -4.7),
];
/** two crates beside the shed, the one step up to its roof */
const CRATES = { x: 15.76, z: 6.1, hx: .52, hz: .62, top: .95 } as const;
/** the steps up to the second home: x from, x to, z from, z to, how high */
const STEPS = [0, 1, 2, 3, 4].map((i) => [-5.05, -3.75, 3.1 - (5 - i) * .3, 3.1, .3 * (i + 1)] as const), PORCH = [-7.75, -3.45, 3.1, 6.8, 1.5] as const;

/** and an open iron stair along the third home's gallery, for whoever knocks up there: ten treads from its east end down to the yard */
const TREADS = Array.from({ length: 10 }, (_, i) => ({ x: -3.45 + .3 * (i + .5), top: 2.95 - .295 * (i + 1) + .03 })), FLIGHT = [-3.2, -2.36] as const;

/** the gallery before the third home, 3 m up: its house, the rail along it and the one across its far end */
const GALLERY = { west: -7.7, east: -3.5, house: -3.2, rail: -2.4, floor: 2.95, high: 1.12 } as const;

/** a lamp under an enamel shade, on a bent arm out of a wall: where, and which way the wall looks in the house's frame */
function lamp(b: Block, x: number, z: number, up: number, dx: number, dz: number, power = 30, reach = 8): void {
  const w = b.walls, X = x + dx * .5, Z = z + dz * .5; w.tube([[x, up + .3, z], [x + dx * .3, up + .42, z + dz * .3], [X, up + .22, Z]], .016, IRON, 5); w.tube([[X, up + .08, Z], [X, up + .22, Z]], .16, SHADE, 10, true); w.tube([[X, up + .01, Z], [X, up + .09, Z]], .05, { scan: 'plain', tint: [1, .76, .46], glow: .9 }, 8, true);
  w.lamp({ at: [X + dx * .1, up - .1, Z + dz * .1], colour: [1, .72, .42], power, reach, kind: 'lamp' });
}
/** four legs, braces and a floor of boards */
function stand(b: Block, { x, z, hx, hz, top }: { x: number; z: number; hx: number; hz: number; top: number }, seed: number): void {
  const w = b.walls, X = hx - .07, Z = hz - .07; for (const a of [-1, 1]) for (const c of [-1, 1]) w.box([x + a * X - .05, FLOOR, z + c * Z - .05], [x + a * X + .05, top - .1, z + c * Z + .05], IRON, { bevel: .01 });
  for (const c of [-1, 1]) { w.box([x - hx, top - .2, z + c * Z - .04], [x + hx, top - .06, z + c * Z + .04], IRON); w.box([x + c * X - .04, top - .2, z - hz], [x + c * X + .04, top - .06, z + hz], IRON); w.tube([[x - X, .35, z + c * Z], [x + X, top - .3, z + c * Z]], .02, IRON, 5); w.tube([[x + c * X, top - .3, z - Z], [x + c * X, .35, z + Z]], .02, IRON, 5); }
  const n = Math.round(hx * 2 / .24), wide = hx * 2 / n; for (let i = 0; i < n; i++) { const r = ((i * 37 + seed * 13) % 89) / 89; w.box([x - hx + i * wide + .008, top - .06, z - hz - r * .06], [x - hx + (i + 1) * wide - .008, top, z + hz + (1 - r) * .06], { ...PLANKS, tint: [.5 + r * .2, .42 + r * .14, .32 + r * .1] }, { bevel: .006, shift: i }); }
}
/** a sheet on a line from one place to another, and each end's pole down to where it stands */
const washing = (b: Block, from: V3, to: V3, seed: number): void => { b.draw('line', from, 0, { seed, to: [to[0] - from[0], to[1] - from[1], to[2] - from[2]] }); };
const pole = (b: Block, x: number, z: number, from: number, to: number): void => { b.walls.tube([[x, from, z], [x, to, z]], .035, IRON, 7, true); };

export function roofHomes(b: Block): void {
  for (const h of Object.values(HOMES)) hut(b, h); hut(b, STAIRS);
  b.at([...ROOF.at], ROOF.turn, () => {
    const w = b.walls;
    // the floor, in fields between seams of tar, and a low wall round it all
    w.box([WEST, -.01, -7], [7.95, FLOOR - .01, 7], TILES, { skip: 'y' }); w.box([7.95, -.01, .6], [19.72, FLOOR - .01, 7], TILES, { skip: 'y' }); for (const x of [-7.95, -2.6, 2.7]) w.box([x - .06, 0, -7], [x + .06, FLOOR, 7], TAR); for (const z of [-2.35, 2.35]) w.box([WEST, 0, z - .06], [z > 0 ? 19.72 : 7.95, FLOOR, z + .06], TAR);
    for (const [i, [x0, z0]] of EDGE.entries()) { const [x1, z1] = EDGE[(i + 1) % EDGE.length]!, long = Math.hypot(x1 - x0, z1 - z0); w.at([x0, 0, z0], Math.atan2(-(z1 - z0), x1 - x0) * 180 / Math.PI, () => { const high = wallOf(i); w.box([-.14, -.3, -.14], [long + .14, high - .08, .14], TAR); w.box([-.18, high - .08, -.18], [long + .18, high, .18], COPING, { bevel: .015 }); if (high < 1) { for (const up of [.7, 1]) w.tube([[0, up, 0], [long, up, 0]], .02, IRON, 6); for (let k = 0; k <= 8; k++) w.tube([[long * k / 8, high, 0], [long * k / 8, 1, 0]], .018, IRON, 6); } }); }
    // the coal shed, and what carries the second home and the third
    const { x, z, hx, hz, top } = SHED; w.box([x - hx + .1, FLOOR, z - hz + .1], [x + hx - .1, top - .08, z + hz - .1], { scan: 'metal-sheet', tint: [.5, .6, .56], grime: .9, wet: .5 }); w.box([x - hx, top - .08, z - hz], [x + hx, top, z + hz], TIN, { bevel: .01 }); b.draw('shutter', [x, FLOOR, z - hz + .1], 180, { seed: 5, wide: 2, high: 2.1 });
    { const { x, z, hx, hz, top } = CRATES, BOARD: Paint = { ...PLANKS, tint: [.6, .46, .3] }; for (const [z0, z1] of [[z - hz, z - .02], [z + .02, z + hz]] as const) { w.box([x - hx + .02, FLOOR, z0 + .02], [x + hx - .02, top - .02, z1 - .02], { ...WOOD, tint: [.3, .22, .15] }); for (let i = 0; i < 5; i++) w.box([x - hx, FLOOR + .02 + i * .184, z0], [x + hx, FLOOR + .18 + i * .184, z1], BOARD, { bevel: .006, shift: i }); for (const e of [x - hx + .02, x + hx - .1]) w.box([e, FLOOR, z0 - .015], [e + .08, top, z1 + .015], BOARD, { bevel: .006 }); } }
    { const [x0, x1, z0, z1, high] = PORCH; w.box([x0, FLOOR, z0], [x1, high, z1], { scan: 'concrete-dark', tint: [.95, .82, .7], grime: .7, wet: .5 }); for (const [a, c, e, f, up] of STEPS) w.box([a, FLOOR, e], [c, up, f], { scan: 'concrete-stained', tint: [.72, .68, .6], wet: .5, grime: .7 }, { bevel: .015 }); for (const e of [-5.09, -3.71]) w.tube([[e, .9, 1.7], [e, 2.3, 3.1], [e, 1.5, 3.1]], .022, IRON, 6); }
    { const g = HOMES.over.size, X = -5.6, Z = -5; w.box([X - g[0] / 2 + .06, FLOOR, Z - g[1] / 2 + .06], [X + g[0] / 2 - .06, 2.96, Z + g[1] / 2 - .06], { scan: 'concrete-stained', tint: [.66, .6, .52], wet: .5, grime: .85 }); b.draw('shutter', [X - .9, FLOOR, Z + g[1] / 2 - .05], 0, { seed: 11, wide: 2, high: 2.3 }); w.box([X - g[0] / 2, 2.84, Z + g[1] / 2], [X + g[0] / 2, 2.95, Z + g[1] / 2 + .85], PLANKS, { bevel: .01 });
      for (const e of [-1, 1]) w.tube([[X + e * 2, 1.9, Z + g[1] / 2], [X + e * 2, 2.84, Z + g[1] / 2 + .8]], .03, IRON, 6); b.draw('rail', [X, 2.95, Z + g[1] / 2 + .8], 0, { seed: 21, wide: 4.2 }); b.draw('rail', [GALLERY.west, 2.95, (GALLERY.house + GALLERY.rail) / 2], 90, { seed: 23, wide: GALLERY.rail - GALLERY.house });
      for (const t of TREADS) w.box([t.x - .15, t.top - .04, FLIGHT[0]], [t.x + .15, t.top, FLIGHT[1]], IRON, { bevel: .006 }); for (const z of FLIGHT) { w.tube([[-3.45, 2.88, z], [-.45, FLOOR, z]], .035, IRON, 6); w.tube([[-3.45, 3.85, z], [-.45, FLOOR + .95, z], [-.45, FLOOR, z]], .02, IRON, 6); } }
    for (const [i, f] of FRAMES.entries()) stand(b, f, i + 3);
    // panes with a light behind them, where a window looks out of a home that nobody goes into
    for (const [x0, up, z0, wide, tall, glow] of [[7.35, FLOOR + .95, 3.33, 1.5, 1.15, .5], [-6.5, 2.45, 3.28, 1.4, 1.15, .22], [-6.4, 3.86, -3.38, 1.5, 1.1, .4], [-5.6, 3.86, -6.62, 2.4, 1.1, .3]] as const) { w.box([x0 - wide / 2, up, z0 - .015], [x0 + wide / 2, up + tall, z0 + .015], { scan: 'plain', tint: [1, .66, .34], glow }); for (const k of [-.17, .17]) w.box([x0 + k * wide - .02, up, z0 - .04], [x0 + k * wide + .02, up + tall, z0 + .04], IRON); }
    // washing: over the yard from home to home, and across the longest jump
    for (const [px, pz, from, to] of [[4.6, 3.3, 3, 4.9], [4.6, -2.7, 3.1, 4.7], [8.3, 3.3, 3, 4.9], [7.6, -2.7, 3.1, 4.6], [-3.6, 6.6, 4.5, 6.6], [-3.6, 3.2, 4.5, 6.5], [11.2, 1, FLOOR, 2.9], [16.2, 1, FLOOR, 2.8]] as const) pole(b, px, pz, from, to);
    for (const [i, [x0, y0, z0, x1, y1, z1]] of ([[4.6, 4.8, 3.3, 4.6, 4.6, -2.7], [8.3, 4.8, 3.3, 7.6, 4.5, -2.7], [-3.6, 6.5, 6.6, -3.6, 6.4, 3.2], [11.2, 2.8, 1, 16.2, 2.7, 1], [-2.4, 3.1, -3.7, 2.8, 2.9, -3.2]] as const).entries()) washing(b, [x0, y0, z0], [x1, y1, z1], 41 + i * 7);
    // what each has before his door
    lamp(b, 4.45, 3.12, 2.45, 0, -1); lamp(b, -5.3, 3.08, 3.95, 0, -1, 26); lamp(b, -5.3, -3.16, 5.05, 0, 1, 26); lamp(b, 3.45, -2.56, 2.5, 0, 1, 34, 9); lamp(b, 16.7, 4.6, 2.3, -1, 0, 24); lamp(b, 13.4, 3.85, 2.2, 0, -1, 20, 7);
    w.lamp({ at: [5.4, 2.3, -4.6], colour: [1, .74, .46], power: 30, reach: 6, kind: 'room' }); w.tube([[5.4, 2.9, -4.6], [5.4, 2.55, -4.6]], .008, IRON, 4); w.tube([[5.4, 2.5, -4.6], [5.4, 2.57, -4.6]], .045, { scan: 'plain', tint: [1, .78, .5], glow: .9 }, 8, true);
    for (const [i, [px, pz]] of ([[-9.6, -3.6], [-9.6, .2], [-1.9, -6.55], [-1.2, -6.5], [2.3, -6.6], [8.5, 1.1], [9.1, 1.05], [9.8, 1.1], [12.2, 1.1], [19.2, 1.2], [19.2, 6.4], [9.2, 6.5], [-1.4, 6.5], [2.9, 6.6], [-3.1, 3.4]] as const).entries()) b.draw('pot', [px, FLOOR, pz], i * 71, { seed: 60 + i * 5, high: .45 + (i % 3) * .12 });
    b.draw('aerial', [19.2, FLOOR, 5.9], 40, { seed: 4 }); b.draw('aerial', [7.4, FLOOR, -6.5], 10, { seed: 9 }); b.draw('gas', [8.95, FLOOR, 3.5], 0, { seed: 3 }); b.draw('crate', [9.6, FLOOR, 3.4], 20, { seed: 8 }); b.draw('basket', [15.6, FLOOR, 4.2], 0, { seed: 15 }); b.draw('cooler', [8.62, 1.1, 5.4], 90, { seed: 6 }); b.draw('cooler', [2.88, 1.3, -5], -90, { seed: 13 }); b.draw('pipes', [-7.7, FLOOR, 1.35], 90, { seed: 3, high: 2.6 });
  });
}
/** the door of its stair: on the house's wall in the passage beside the theatre, on the terrace's level (31 m lower), which looks at the theatre */
const BELOW = { x: WEST - .08, z: -3 } as const;
export const ROOF_SPOTS = { 'roof-door': markOn(BELOW.x - .9, BELOW.z, BELOW.x - 4, BELOW.z, -31 + .05), roof: markOn(12, 2.25, 0, .9) } as const;
/** and its door up here: he comes out some steps before it, or the lens would stand behind the stair house */
export const ROOF_DOWN = markOn(16, 3.6, 0, 1.4).at;
/** what the art catalogue has for it (by-hand.ts): name, x, z, turn in the house's frame, how high; and whether nothing stops at it */
export const ROOF_PLAN = 'red-door-roof';
export const roofThings = (): Placed[] => ([
  ['front-door', 5.3, 3.24, 180, 0, true], ['front-door', -4.4, 3.19, 180, 1.5, true], ['front-door', -4.4, -3.29, 0, 2.96, true], ['front-door', 16.83, 3.6, -90, 0, true],
  ['water-tank', .85, 5.3, 0], ['pigeon-house', -.2, -5.3, 0], ['pigeon', .5, -4.7, 40, 4.6, true], ['pigeon', -.9, -5.9, 190, 4.6, true], ['bird-cages', 9.35, 6.3, 180], ['cart', 11.1, 6.2, 90], ['house-chest', 8.2, 2.4, 100], ['radio', 8.2, 2.4, 100, .61, true], ['sofa', -9.45, -1.9, 90],
  ['kumquat-pot', 3.75, 2.75, 0], ['bicycle', 18.3, 1.2, 0, 0, true], ['baskets', 11.9, 3.2, 10, 0, true], ['wood-stool', 7.4, 2.6, 30, 0, true],
  // the last home: a table, two chairs, and a lot of washing-up
  ['square-table', 5.5, -4.6, 0], ['wood-stool', 4.55, -4.45, 80, 0, true], ['wood-stool', 6.45, -4.7, -95, 0, true], ['cabinet', 6.85, -6.2, 0], ['stove', 7.1, -6.2, 0, 1.07, true], ['rice-cooker', 6.45, -6.15, 10, 1.07, true], ['teapot', 5.7, -4.85, 30, .82, true], ['bunk-bed', 3.55, -5.5, 0], ['alarm-clock', 5.15, -4.9, 20, .82, true],
  // and the door of its stair, below in the passage
  ['house-door', BELOW.x, BELOW.z, -90, -31 - FLOOR, true], ['door-lamp', BELOW.x, BELOW.z + .82, -90, -31 + 1.84, true],
] as const).map(([name, x, z, turn, up = 0, small]): Placed => ({ name, at: onRoof(x, z, FLOOR + up), turn: ROOF.turn + turn, ...(small && { small: true }) }));

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, more: Partial<Solid> = {}, turn = 0): Solid => { const [a, b, c] = onRoof(x, z, y), t = YAW + turn; return { x: a, y: b, z: c, hx, hy, hz, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall', ...more }; };
const { west, east, house, rail, floor, high: railing } = GALLERY, RAILS_UP = [box((west + east) / 2, floor + railing / 2, rail, (east - west) / 2, railing / 2, .05), box(west, floor + railing / 2, (house + rail) / 2, .05, railing / 2, (rail - house) / 2)];
export const roofHomeSolids = (): Solid[] => [
  ...[...Object.values(HOMES), STAIRS].flatMap(hutSolids), /* nobody goes into these */ ...[HOMES.five, HOMES.steps, HOMES.over, STAIRS].map(({ at: [x, y, z], size: [w, d, h] }): Solid => ({ x, y: y + h / 2, z, hx: w / 2 - .1, hy: h / 2, hz: d / 2 - .1, rot: { x: 0, y: Math.sin(YAW / 2), z: 0, w: Math.cos(YAW / 2) }, tone: 'wall' })), box(SHED.x, SHED.top / 2, SHED.z, SHED.hx, SHED.top / 2, SHED.hz), ...FRAMES.flatMap((f) => [box(f.x, f.top - .1, f.z, f.hx, .1, f.hz), ...[-1, 1].flatMap((a) => [-1, 1].map((c) => box(f.x + a * (f.hx - .07), f.top / 2, f.z + c * (f.hz - .07), .06, f.top / 2, .06)))]),
  box(CRATES.x, CRATES.top / 2, CRATES.z, CRATES.hx, CRATES.top / 2, CRATES.hz), ...[...STEPS, PORCH].map(([x0, x1, z0, z1, high]) => box((x0 + x1) / 2, high / 2, (z0 + z1) / 2, (x1 - x0) / 2, high / 2, (z1 - z0) / 2)), box(-5.6, 1.48, -5, 2.09, 1.48, 1.74), box(-5.6, 2.9, -2.78, 2.15, .06, .43), /* (its rails: he may climb over them, but nobody walks through) */ ...RAILS_UP, ...TREADS.map((t) => box(t.x, t.top / 2, -2.78, .15, t.top / 2, .42)),
  // the wall round it, and over it an edge that holds him on foot: rope and umbrella pass
  ...EDGE.flatMap(([x0, z0], i) => { const [x1, z1] = EDGE[(i + 1) % EDGE.length]!, long = Math.hypot(x1 - x0, z1 - z0) / 2, t = Math.atan2(-(z1 - z0), x1 - x0), x = (x0 + x1) / 2, z = (z0 + z1) / 2; const h = wallOf(i) / 2; return [box(x, h, z, long + .14, h, .14, {}, t), box(x, 6 + h, z, long + .1, 6 - h, .06, { edge: -1 }, t)]; }),
];

/** where he may be up here, in short boxes, because the house runs neither north nor east; and round the city's own shed and washing, which give way */
const AT = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): Box => { const c = [onRoof(x0, z0), onRoof(x0, z1), onRoof(x1, z0), onRoof(x1, z1)], x = c.map((p) => p[0]), z = c.map((p) => p[2]); return { min: { x: Math.min(...x), y: ROOF.at[1] + y0, z: Math.min(...z) }, max: { x: Math.max(...x), y: ROOF.at[1] + y1, z: Math.max(...z) } }; };
export const ROOF_WALK: readonly Box[] = Array.from({ length: 9 }, (_, i) => { const a = WEST + i * 3.32, z = Math.min(19.72, a + 3.32); return a > 7.9 ? AT(a, z, .6, 7, -.8, 14) : AT(a, z, -7, 7, -.8, 14); });
export const ROOF_PAINTED: readonly Box[] = [AT(3.5, 6.6, -2.3, 2.1, .2, 6)];
