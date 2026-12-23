// The two ends of Hum Street's first street, in its own frame (where.ts). North: the landing where the Gauge's bridge comes in, open to the sky, with
// Auntie Kiu's umbrellas beside a dark stair, the transformers that feed the street, and a grating over to it. South: the street door of the switch
// hall, shut, where all the cables go in.
import * as THREE from 'three/webgpu';
import type { HumStreetName } from '../../look/catalogue/hum-street';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { facade } from '../../look/street/dress';
import { silkUmbrella } from '../../look/things/lived';
import { BLACK, BRASS, COLD, DARK, GREEN, GREY, INOX, IRON, PLANK, RUBBER, RUST, STEEL, WARM, WOOD, WORN_INOX, YELLOW, bulb, can, dyed, edgeRail, leads, live, p, pick, plain, trough, turned, wire, workLamp } from './made';
import { EDGE, END, IN, LANDING } from './where';

const SLAB: Paint = p('concrete-dark', [.72, .74, .76], { wet: .3, grime: .9 }), WORN: Paint = p('concrete-stained', [.62, .63, .64], { wet: .75, grime: .7 }), LIME: Paint = p('plaster-pink', [.86, .8, .7], { grime: .75 }), INSIDE: Paint = p('plaster-mossy', [.9, .78, .6], { grime: .6 }), NIGHT: Paint = plain([.004, .004, .005]);
const { from: S0, to: S1, near: Q0, far: Q1, up: UP } = LANDING;
/** Auntie Kiu's house against the cliff (whose rock begins some 4.2 m in): its front and back, its shop from and to, and the open house door beside it */
export const KIU = { front: -1.1, back: -4.05, from: -10.55, shop: -7.05, door: [-6.45, -5.35], to: -4.6, high: 3.1, top: 6.5 } as const;

/** The hoist's beam over the gap, bolted under both ribs, and where the two rings for his line hang on it (their own chain is the ring's: src/zone/open/hooks.ts) */
export const BEAM = { from: 23.1, to: 30.7, out: 3.2, up: 5.6, ring: 5, south: 25.7, north: 28.1 } as const;
function beam(s: Shape): void {
  const { from, to, out, up } = BEAM; for (const [y0, y1, w] of [[0, .035, .1], [.035, .185, .012], [.185, .22, .1]] as const) s.box([from - .5, up + y0, out - w], [to + .5, up + y1, out + w], RUST);
  for (const [x, top] of [[from - .35, 6.95], [from + .9, 6.95], [to - .9, 7.4], [to + .35, 7.4]] as const) { s.box([x - .06, up + .22, out - .06], [x + .06, top, out + .06], IRON); s.box([x - .14, up + .2, out - .14], [x + .14, up + .24, out + .14], IRON); }
  // the trolley with its chain, run up out of the way
  s.box([24.05, up - .2, out - .16], [24.45, up + .1, out + .16], YELLOW, { bevel: .015 }); can(s, [24.25, up - .42, out], .12, .22, GREY, 12); s.tube([[24.25, up - .42, out], [24.27, up - .8, out], [24.3, up - .95, out + .06], [24.24, up - 1, out + .02]], .018, IRON, 6);
}

/** a grating on two beams with a rail on either side, and the rails that close the decks beside it as far as `edges` */
export function grating(s: Shape, g: { from: number; to: number; near: number; far: number }, seed: number, edges: readonly number[]): void {
  const n = Math.round((g.to - g.from) / .925), step = (g.to - g.from) / n; for (const z of [g.near + .05, g.far - .05]) s.box([g.from - .3, -.34, z - .07], [g.to + .3, -.03, z + .07], RUST);
  for (let i = 0; i < n; i++) { const x = g.from + i * step; s.box([x + .01, -.03, g.near], [x + .05, .015, g.far], IRON); s.box([x + step - .05, -.03, g.near], [x + step - .01, .015, g.far], IRON); for (let z = g.near + .06; z < g.far; z += .075) s.box([x + .05, -.025, z], [x + step - .05, .012, z + .012], WORN_INOX, { skip: 'xXy' }); }
  for (const z of [g.near, g.far]) s.at([g.from, 0, z], 0, () => edgeRail(s, g.to - g.from, seed)); for (const x of edges) s.at([x, 0, g.far], -90, () => edgeRail(s, EDGE - .05 - g.far, 3));
}

const SILK: readonly (readonly [number, number, number])[] = [[.42, .05, .04], [.5, .3, .06], [.06, .22, .24], [.16, .24, .08], [.36, .12, .2], [.5, .42, .28]];
/** an umbrella of oiled paper, open: its tip at `at`, eight ribs under it; `lean` turns it over (degrees) */
function open(s: Shape, at: V3, q: number, k: number, lean: number, turn: number): void {
  const c = SILK[k % SILK.length]!, silk = plain(c, { wet: .5, grime: .35, glow: .05 }), dim = plain([c[0] * .55, c[1] * .55, c[2] * .55], { wet: .3, grime: .4 });
  s.at(at, turn, () => s.at([0, 0, 0], 0, () => {
    turned(s, [0, -q * .42, 0], [[q, 0], [q * .72, q * .2], [q * .36, q * .36], [.02, q * .42], [0, q * .5]], silk, 16); turned(s, [0, -q * .43, 0], [[.02, q * .4], [q * .36, q * .34], [q * .72, q * .18], [q * .99, 0]], dim, 16);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s.tube([[0, -q * .06, 0], [Math.cos(a) * q * .5, -q * .15, Math.sin(a) * q * .5], [Math.cos(a) * q, -q * .43, Math.sin(a) * q]], .006, WOOD, 4); } s.tube([[0, 0, 0], [0, -q * 1.25, 0]], .012, WOOD, 6);
  }, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), lean * Math.PI / 180)));
}

type Put = readonly [name: HumStreetName, at: V3, turn: number, lean?: number];
const inHall = (across: number, up: number, deep: number): V3 => [END + .5 - deep, up, 1.85 + across];
/** what stands here out of the art helper's set (look.ts puts it): her umbrellas, the transformers, a drum of cable, and the steel door, whose leaves are pieces of their own because mission 5 opens them */
export const SET: readonly Put[] = [
  ...([['umbrella-plum', .6, 2.9, -.45, 14], ['umbrella-wave', 1.75, 2.78, -.5, -12], ['umbrella-swallow', 2.85, 2.9, -.45, 9], ['umbrella-crane', 1.15, 2.85, -1.5, -14], ['umbrella-plum', 2.35, 2.72, -1.6, 12]] as const).map(([name, x, y, q, lean], i): Put => [name, [KIU.from + x, UP + y, KIU.front + q], i * 73, lean]),
  ...[0, 1, 2, 3, 4, 5, 6].map((i): Put => ['folded-umbrella', [KIU.from + .5 + i * .4, UP + 1.42, KIU.back + .34], i * 47]),
  ['mending-frame', [KIU.from + 2.3, UP + .8, KIU.front - 1.04], 15], ['umbrella-tub', [KIU.from + .55, UP, KIU.front + .32], 20], ['umbrella-tub', [KIU.shop - .5, UP, KIU.front + .34], 140],
  ['transformer', [-10.3, UP, 6.4], 90], ['transformer', [-10.3, UP, 8.1], 90], ['cable-drum', [-10.2, UP, 2.95], 0],
  ['hall-frame', inHall(0, 0, 0), -90], ['hall-leaf-left', inHall(-.6, .02, .3), -90], ['hall-leaf-right', inHall(.6, .02, .3), -90], ['hall-lever', inHall(0, 1, .32), -90],
];

/** the house: her open shop, the house door with the first steps of a dark stair, one floor of rooms over both */
function house(b: Block): void {
  const s = b.walls, r = dice(45), { front: z, from, shop, door: [d0, d1], to, high, top } = KIU, back = KIU.back, floor = .1;
  // walls, the shop's room, and the stair that goes up into the dark
  s.box([from, 0, back - .1], [to, high, back + .1], LIME); for (const x of [from, shop, to]) s.box([x - .11, 0, back], [x + .11, high, z], LIME, { bevel: .015 }); s.box([from, high - .1, back], [to, high + .15, z + .02], SLAB);
  s.box([shop, 0, z - .22], [d0, high, z], LIME, { bevel: .012 }); s.box([d1, 0, z - .22], [to, high, z], LIME, { bevel: .012 }); s.box([d0, 2.35, z - .22], [d1, high, z], LIME); for (const x of [d0, d1]) s.box([x - .05, 0, z - .24], [x + .05, 2.42, z + .05], RUST, { bevel: .01 }); s.box([d0 - .05, 2.35, z - .24], [d1 + .05, 2.45, z + .05], RUST, { bevel: .01 });
  for (let i = 0; i < 7; i++) s.box([d0, i * .19, back + .15 + (6 - i) * .28], [d1, (i + 1) * .19, back + .15 + (7 - i) * .28], i < 3 ? WORN : SLAB); s.box([d0 - .3, 1.55, back + .1], [d1 + .3, high - .1, back + 1.5], NIGHT); s.tube([[d1 - .06, .95, z - .3], [d1 - .06, 2.2, back + 1.5]], .02, IRON, 6);
  // the leaf stands open against the wall; letter boxes, a bell board, a dead lamp over it
  s.at([d1 + .04, 0, z + .03], -8, () => { s.box([0, .04, 0], [.62, 2.3, .045], GREEN, { bevel: .01 }); for (const y of [.3, 1.35]) s.box([.09, y, .045], [.53, y + .8, .055], p('metal-green', [.5, .62, .8], { grime: .7 }), { bevel: .006 }); can(s, [.54, 1.1, .05], .03, .05, BRASS, 8); });
  for (let i = 0; i < 6; i++) s.box([d0 - .5 + (i % 2) * .2, 1.25 + Math.floor(i / 2) * .2, z], [d0 - .32 + (i % 2) * .2, 1.42 + Math.floor(i / 2) * .2, z + .08], i % 3 ? GREY : RUST, { bevel: .008 }); s.box([d0 + .4, 2.55, z], [d0 + .68, 2.72, z + .1], IRON); bulb(s, [d0 + .54, 2.42, z + .07], .035, 0);
  // floor, bench, the drawers behind it
  s.quad([from + .1, floor, z], [shop - .1, floor, z], [shop - .1, floor, back + .1], [from + .1, floor, back + .1], p('tile-white', [.5, .42, .36], { grime: .8, wet: .4 })); s.box([from + .12, .1, back + .12], [shop - .12, high - .1, back + .13], INSIDE); for (const [x, e] of [[from + .11, .01], [shop - .12, .01]] as const) s.box([x, .1, back + .1], [x + e, high - .1, z - .02], INSIDE);
  s.box([from + .35, .1, back + .16], [shop - .3, 1.05, back + .56], WOOD, { bevel: .012 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const x = from + .42 + i * .53; s.box([x, .18 + j * .28, back + .56], [x + .47, .42 + j * .28, back + .585], PLANK, { bevel: .006 }); can(s, [x + .235, .3 + j * .28, back + .58], .018, .02, BRASS, 6); }
  s.box([from + 1.5, .72, z - 1.35], [shop - .35, .8, z - .72], PLANK, { bevel: .012 }); for (const x of [from + 1.58, shop - .43]) for (const q of [z - 1.28, z - .8]) s.box([x - .03, .1, q - .03], [x + .03, .72, q + .03], WOOD); // her bench
  for (let i = 0; i < 9; i++) s.tube([[from + 1.75 + i * .035, .815, z - .95], [from + 1.8 + i * .035, .815, z - .78]], .005, WOOD, 4); can(s, [from + 2.95, .8, z - 1.1], .05, .11, pick(r, [BRASS, STEEL]), 10); can(s, [from + 3.05, .8, z - .85], .04, .07, dyed([.3, .05, .04]), 10);
  // what she has mended and what waits: open ones under the ceiling, shut ones on their hooks and in two tubs
  s.tube([[from + .2, 2.35, back + .3], [shop - .2, 2.35, back + .3]], .014, BRASS, 6);
  s.at([from + .85, 2.98, z + .55], 0, () => silkUmbrella(s)); s.lamp({ at: [from + .85, 2.5, z + .55], colour: [1, .45, .2], power: 9, reach: 4, kind: 'sign' });
  // the great open one over the front is her sign
  s.tube([[(from + shop) / 2, high + .1, z], [(from + shop) / 2, high + .42, z + .5], [(from + shop) / 2, high + .4, z + .95]], .025, IRON, 6); open(s, [(from + shop) / 2, high + .5, z + .95], .95, 0, 16, 0); s.lamp({ at: [(from + shop) / 2, high - .25, z + .9], colour: WARM, power: 30, reach: 7, kind: 'lamp' }); bulb(s, [(from + shop) / 2, high - .42, z + .9], .05, .9);
  workLamp(s, [from + 2.2, high - .1, z - 1.05], .85, { power: 26, reach: 5, q: .2 }); trough(s, [from + 1.8, high - .16, back + .9], 1.4, 14, WARM);
  facade(b, { left: [from, z], right: [to, z], from: high + .15, top, seed: 73, reach: .7 }); s.box([from - .1, top, back - .1], [to + .1, top + .14, z + .35], RUST, { bevel: .02 });
  for (const x of [from, to]) s.box([x - .1, high, back], [x + .1, top, z - .05], LIME);
}

/** the landing itself: its deck, rails to three sides, transformers behind a yellow line, the roof where one waits, and the frame that carries the cables over */
function landing(b: Block, wet: Shape): void {
  const s = b.walls, r = dice(911), cols = 12, rows = 6, dx = (Q1 - Q0) / cols, dz = (S1 - S0) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = S0 + j * dz, z = Q0 + i * dx, k = .78 + r() * .4; wet.quad([x, .006, z + dx], [x + dz, .006, z + dx], [x + dz, .006, z], [x, .006, z], { ...WORN, tint: [.62 * k, .63 * k, .64 * k], wet: .55 + r() * .4 }, { u0: x, v0: z }); }
  s.box([S0, -.92, Q0], [S1, -.001, Q1], SLAB, { skip: 'Y' }); for (const [lo, hi] of [[[S0 - .1, -.55, Q0], [S0, -.05, Q1 + .1]], [[S1, -.55, Q0], [S1 + .1, -.05, Q1 + .1]], [[S0, -.55, Q1], [S1, -.05, Q1 + .1]]] as const) s.box(lo as unknown as V3, hi as unknown as V3, RUST, { bevel: .01 });
  s.at([S0 + .07, 0, Q1 - .05], 90, () => edgeRail(s, Q1 - KIU.front - .15, 2)); s.at([S1 - .07, 0, Q1 - .05], 90, () => edgeRail(s, Q1 - .05 - IN.far, 5)); s.at([S1 - .07, 0, IN.near], 90, () => edgeRail(s, IN.near - KIU.front, 1)); for (const [a, c] of [[S0 + .07, -9.95], [-4.8, S1 - .07]] as const) s.at([a, 0, Q1 - .07], 0, () => edgeRail(s, c - a, 1));
  // two transformers in the corner, a yellow line round them, a cabinet beside
  for (const z of [6.4, 8.1]) s.at([-10.3, 0, z], 90, () => leads(s, 5.2, -.25)); for (const [a, c] of [[[-9.62, 5.45], [-9.56, 9.1]], [[-10.75, 5.45], [-9.56, 5.51]], [[-10.75, 9.04], [-9.56, 9.1]]] as const) s.box([a[0], .007, a[1]], [c[0], .014, c[1]], YELLOW, { skip: 'y' });
  // the frame: two posts at the grating and one by the transformers; from there the cables sag over to the street
  const posts = [[S1 - .28, IN.near - .25], [S1 - .28, IN.far + .3], [-10.55, 4.9]] as const; for (const [x, z] of posts) { s.box([x - .1, 0, z - .1], [x + .1, 5.5, z + .1], RUST, { bevel: .015 }); s.box([x - .2, 0, z - .2], [x + .2, .03, z + .2], IRON); }
  s.box([S1 - .36, 5.2, IN.near - .4], [S1 - .2, 5.36, IN.far + .45], RUST, { bevel: .01 }); s.box([-10.63, 5.2, 4.6], [-10.47, 5.36, 8.6], RUST, { bevel: .01 }); s.box([-10.63, 0, 8.45], [-10.47, 5.36, 8.6], RUST, { bevel: .01 });
  for (let i = 0; i < 9; i++) { const q = i % 3 ? .03 : .045, to: V3 = [.3, i < 5 ? 4.84 : 5.14, (i < 5 ? .8 : 2.15) + (i % 5) * .11], over: V3 = [S1 - .28, 5.4, .55 + i * .27], from: V3 = [-10.55, 5.4, 5 + i * .4]; wire(s, from, over, .55 + (i % 4) * .13, q, RUBBER, 12); wire(s, over, to, .22 + (i % 3) * .05, q, RUBBER, 7); if (i % 3 === 0) wire(s, [-10.3, 2.7, 5.9 + i * .33], from, .1, .02, RUBBER, 5); }
  for (const z of [.7, 1.9, 3]) live(s, [S1 - .28, 5.36, z], z === 1.9);
  // where one waits for the train of carts over the bridge: a tin roof on four posts, a bench, a lamp
  s.at([S1 - .95, 0, 6.6], 0, () => { for (const x of [-.55, .55]) for (const z of [-1.5, 1.5]) s.box([x - .045, 0, z - .045], [x + .045, x < 0 ? 2.55 : 2.8, z + .045], IRON); s.sweep([[-.8, 0], [.8, .32], [.8, .37], [-.8, .05]], [[0, 2.52, -1.8], [0, 2.52, 1.8]], p('roof-tin', [.62, .72, .7], { grime: 1, wet: .5 }), { closed: true, ends: true }); s.box([.12, .42, -1.3], [.5, .48, 1.3], PLANK, { bevel: .012 }); for (const z of [-1.1, 1.1]) s.box([.16, 0, z - .04], [.46, .42, z + .04], IRON); });
  s.lamp({ at: [S1 - 1, 2.2, 6.6], colour: WARM, power: 24, reach: 6, kind: 'lamp' }); trough(s, [S1 - .95, 2.46, 6.6], .9, 0, WARM);
  for (const [x, z, cold] of [[S0 + .2, 2.3, false], [S1 - .2, 9.3, true]] as const) { const k = x < -8 ? 1 : -1; s.tube([[x, 0, z], [x, 3.3, z], [x + k * .15, 3.5, z], [x + k * .8, 3.52, z]], .035, IRON, 7); workLamp(s, [x + k * .8, 3.54, z], .3, { power: 34, reach: 8, q: .24, colour: cold ? COLD : WARM }); }
  // a lamp on the frame, for the grating and the bare end of the first workshop
  s.tube([[S1 - .28, 3.4, IN.near - .25], [S1 + .5, 3.55, IN.near - .25], [S1 + 1.3, 3.5, IN.near - .25]], .03, IRON, 7); workLamp(s, [S1 + 1.3, 3.52, IN.near - .25], .3, { power: 38, reach: 8, q: .24 });
  for (const [x, z, h, seed] of [[-10.45, .5, .7, 4], [-10.5, 1.1, .5, 6], [-4.3, -.2, .75, 9], [-10.45, 4.15, .6, 3], [-4.25, 8.9, .8, 12], [-4.35, 4.1, .55, 7]] as const) b.draw('pot', [x, 0, z], seed * 50, { seed, high: h }); b.draw('climber', [S0, 1.1, 3.3], 180, { seed: 6, wide: 2.6, high: 1.7 }); b.draw('climber', [S1, 1.1, 8.3], 0, { seed: 11, wide: 2.2, high: 1.6 });
}

/** the switch hall's street door across the south end: two leaves of steel in a deep frame, a blower over it, and every cable of the street going in above */
function hallDoor(b: Block): void {
  const s = b.walls, x = END, mid = 1.85, up = 7.36, wall: Paint = p('concrete-stained', [.7, .72, .7], { grime: 1, wet: .3 });
  // (drawn looking back along the street: -x is his way in)
  s.at([x, 0, 0], -90, () => {
    s.box([-.15, 0, -.5], [mid - 1.35, up, 0], wall, { bevel: .02 }); s.box([mid + 1.35, 0, -.5], [EDGE + .35, up, 0], wall, { bevel: .02 }); s.box([mid - 1.35, 3.1, -.5], [mid + 1.35, up, 0], wall);
    s.box([mid - 1.35, 0, -.52], [mid + 1.35, 3.1, -.505], DARK);
    // the blower and its bars, the row of lamps that says what is live behind the door
    s.box([mid - .8, 5.6, -.02], [mid + .8, 6.7, .08], IRON, { bevel: .015 }); s.box([mid - .7, 5.7, .06], [mid + .7, 6.6, .085], NIGHT); for (let i = 0; i < 9; i++) s.box([mid - .7, 5.74 + i * .1, .07], [mid + .7, 5.77 + i * .1, .12], WORN_INOX, { skip: 'xX' });
    for (let i = 0; i < 5; i++) live(s, [mid - .9 + i * .45, 3.2, 0], i === 2); trough(s, [mid, 3.42, .3], 1.6, 22, COLD);
    // sockets where the trays go in, and what comes down the wall beside the door
    for (const [z, y] of [[1.05, 4.75], [2.35, 5.05]] as const) { s.box([z - .48, y - .2, -.02], [z + .48, y + .34, .14], IRON, { bevel: .02 }); }
    for (let i = 0; i < 4; i++) s.tube([[mid + 1.55 + i * .1, 3.9 + i * .1, .06], [mid + 1.55 + i * .1, .5 + (i % 2) * .5, .06]], .025, i === 1 ? plain([.2, .045, .03], { wet: .4 }) : INOX, 6, true); s.box([mid + 1.48, .35, 0], [mid + 1.95, 1.05, .16], GREY, { bevel: .012 });
    s.box([mid - 1.78, 1.2, 0], [mid - 1.5, 1.6, .09], BLACK, { bevel: .01 }); live(s, [mid - 1.64, 1.6, .05], true);
  });
}
export function ends(b: Block, wet: Shape): void { const s = b.walls; b.at([0, UP, 0], 0, () => wet.at([0, UP, 0], 0, () => { landing(b, wet); house(b); })); grating(s, IN, 4, [0]); beam(s); hallDoor(b); }

type Stop = readonly [x0: number, x1: number, high: number, z0: number, z1: number];
/** how high her roof is over the street */
export const ROOF = UP + KIU.top + .14;
/** what stands in a walker's way there */
export const END_STOPS: readonly Stop[] = [
  // the house: the shop is his only as far as the bench, the stair is not his at all
  [KIU.from - .1, KIU.shop + .12, ROOF, Q0, KIU.front - .35], [KIU.shop, KIU.to + .1, ROOF, Q0, KIU.front],
  // the rails, with the bridge and the grating left open
  [S0, S0 + .12, 1.2, KIU.front, Q1], [S1 - .12, S1, 1.2, IN.far, Q1], [S1 - .12, S1, 1.2, KIU.front, IN.near], [S0, -9.95, 1.2, Q1 - .12, Q1], [-4.8, S1, 1.2, Q1 - .12, Q1], [KIU.to, S1, 3, Q0, KIU.front],
  [IN.from, IN.to, 1.12, IN.near - .05, IN.near + .02], [IN.from, IN.to, 1.12, IN.far - .02, IN.far + .05], [0, .05, 1.12, IN.far, EDGE],
  [S0, -9.6, 1.5, 5.4, 9.1], [-5.45, -4.2, .55, 5.25, 7.95], [-10.7, -10.4, 5.5, 4.75, 5.05], [S1 - .4, S1 - .16, 5.5, IN.near - .37, IN.near - .13], [S1 - .4, S1 - .16, 5.5, IN.far + .18, IN.far + .42],
  [KIU.from + .35, KIU.from + .75, .95, KIU.front, KIU.front + .52], [KIU.shop - .7, KIU.shop - .3, .95, KIU.front, KIU.front + .53],
  [-10.55, -9.85, 1, 2.35, 3.5],
  [END - .02, END + .5, 7.3, -.15, EDGE + .35],
];
