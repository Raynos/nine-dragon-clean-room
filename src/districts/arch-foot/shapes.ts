// The medicine yard's shapes, for the worker (src/zone/city/shapes.ts), in the city's metres. The three blocks are the city's and stay as they are, for they carry the arch:
// here they get a ground, faces and rims, two stairs, the store with its balcony, and what a company leaves lying about.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { doorway } from '../../look/doors/doors';
import { neonSign, rail, window } from '../../look/parts/parts';
import { Green, type RGB } from '../../look/green/green';
import { hang, type Piece } from '../../look/green/washing';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { can, dyed, plain, turned, wire } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { BLACK, BULB, COLD, CREAM, DARKWOOD, GREEN, IRON, RUST, SLAB, STEEL, STONE, TIN, TINRED, WARM, WHITE, WOOD } from './paint';
import { over } from '../engine-row/edge';
import { BACK, BALCONY, BLOCKS, DOWN, FAR, GATE, LANDING, RIM, SHOE, SPIKELESS, STORE, TOP, YARD, ZERO } from './where';

const CAST: Paint = { scan: 'concrete-cast', tint: [.9, .88, .82], grime: .7, wet: .2 }, SOOT: Paint = { scan: 'concrete-dark', tint: [.8, .76, .7], grime: .9, wet: .3 }, MOSS: Paint = { scan: 'plaster-mossy', tint: [.86, .88, .78], grime: .8, wet: .2 }, BAND: Paint = { scan: 'concrete-stained', tint: [.17, .3, .24], grime: .9, wet: .25 }, CROSS: Paint = plain([.03, .3, .16], { grime: .3 });
const shade = (paint: Paint, k: number): Paint => { const [r, g, b] = paint.tint ?? [1, 1, 1]; return { ...paint, tint: [r * k, g * k, b * k] }; };
/** half a rail: what a hand lies on */ const BAR: Paint = { ...IRON, tint: [.7, .62, .56] };

// ---------------------------------------------------------------- the ground
/** slabs, each a little lighter or darker than its neighbour, one missing now and then */
function paves(s: Shape, x0: number, x1: number, z0: number, z1: number, y: number, cell: number, seed: number): void {
  for (let x = x0, i = 0; x < x1 - .05; x += cell, i++) for (let z = z0, k = 0; z < z1 - .05; z += cell, k++) {
    const h = hash2(i + seed, k), X = Math.min(x1, x + cell), Z = Math.min(z1, z + cell), by = h < .07 ? SOOT : SLAB; s.quad([x, y, Z], [X, y, Z], [X, y, z], [x, y, z], { ...shade(by, .74 + h * .4), wet: .15 + hash2(k, i + seed) * .5 }, { u0: Math.floor(h * 9) * .6, v0: Math.floor(h * 31) * .4 });
  }
}
/** a face of a block, from below to its rim: cast in lifts, black at the foot, with a rib every few metres. `z`: where it is, `out`: which way it looks */
function face(s: Shape, x0: number, x1: number, z: number, out: 1 | -1): void {
  const q = (d: number): number => z + d * out, box = (a: number, b: number, y0: number, y1: number, d: number, by: Paint, bevel = 0): void => s.box([a, y0, Math.min(q(0), q(d))], [b, y1, Math.max(q(0), q(d))], by, { bevel, skip: out > 0 ? 'z' : 'Z' });
  const n = Math.round((x1 - x0) / 3.5), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + i * w; box(x, x + w, YARD + .5, TOP - .2, .02, shade(i % 3 === 1 ? MOSS : CAST, .82 + hash2(i, 41) * .3)); if (i) box(x - .16, x + .16, YARD, TOP - .2, .1, STONE, .012); }
  box(x0, x1, YARD, YARD + .5, .035, SOOT); box(x0, x1, TOP - .24, TOP + .05, .16, STONE, .02);
}
/** the spikes on the north wall. Over the crates somebody has bent them down, one by one, long ago */
function spikes(s: Shape): void {
  s.tube([[RIM.west, TOP + .12, RIM.north], [RIM.east, TOP + .12, RIM.north]], .018, RUST, 5);
  for (let x = RIM.west + .1, i = 0; x < RIM.east; x += .19, i++) { const bent = x > SPIKELESS[0] && x < SPIKELESS[1], k = (hash2(i, 5) - .5) * .06; s.tube(bent ? [[x, TOP + .05, RIM.north], [x + k, TOP + .1, RIM.north + .1], [x + k * 2, TOP - .02, RIM.north + .2]] : [[x, TOP + .05, RIM.north], [x + k, TOP + .4 + k, RIM.north + .03]], .011, RUST, 4); }
}
/** a low wall along a rim, patched, with a bar over it */
function parapet(s: Shape, x: number, z0: number, z1: number, y: number): void {
  s.box([x, y, z0], [x + .26, y + .86, z1], CAST, { bevel: .015 }); s.box([x - .04, y + .86, z0], [x + .3, y + .95, z1], STONE, { bevel: .02 }); for (let z = z0 + .7; z < z1; z += 1.9) s.tube([[x + .13, y + .95, z], [x + .13, y + 1.12, z]], .022, IRON, 6);
  s.tube([[x + .13, y + 1.12, z0], [x + .13, y + 1.12, z1]], .03, BAR, 8);
}
/** sheets of tin side by side on a frame, along z */
function tins(s: Shape, x: number, z0: number, z1: number, y: number, high: number): void {
  for (const h of [.4, high - .4]) s.box([x + .03, y + h, z0], [x + .09, y + h + .07, z1], IRON); let n = 0; for (let z = z0; z < z1 - .02; n++) { const Z = Math.min(z1, z + .8 + hash2(n, 17) * .3); s.box([x - .02 - n % 2 * .02, y, z], [x + .01 - n % 2 * .02, y + high - hash2(n, 23) * .3, Z], n % 4 === 2 ? TINRED : shade(TIN, .8 + hash2(n, 3) * .35), { bevel: .004 }); z = Z; }
}

// ---------------------------------------------------------------- the stairs
/** down from the landing: boards on two beams, and under them a cupboard of planks for brooms */
const step = (i: number): { x: number; y: number } => ({ x: BACK.landing.west - (i + .5) * BACK.run, y: LANDING - (i + 1) * (LANDING - TOP) / BACK.steps }), stair = (i: number): { x: number; y: number } => ({ x: DOWN.landing.east + (i + .5) * DOWN.run, y: TOP - (i + 1) * (TOP - YARD) / DOWN.steps });
function back(s: Shape): void {
  const { landing: l, north: n, south: o, run, steps } = BACK, foot = l.west - steps * run;
  for (let z = l.north, i = 0; z < l.south - .02; z += .24, i++) s.box([l.west, LANDING - .05, z + .004], [l.east, LANDING + .004 * (i % 3), Math.min(l.south, z + .236)], shade(WOOD, .85 + hash2(i, 2) * .3), { bevel: .008 });
  for (const x of [l.west + .08, l.east - .2]) for (const z of [l.north + .06, l.south - .2]) s.box([x, TOP, z], [x + .14, LANDING - .05, z + .14], DARKWOOD, { bevel: .01 }); s.box([l.west, LANDING - .22, l.north + .06], [l.east, LANDING - .05, l.north + .2], DARKWOOD); s.box([l.west, LANDING - .22, l.south - .2], [l.east, LANDING - .05, l.south - .06], DARKWOOD);
  for (let i = 0; i < steps - 1; i++) { const { x, y } = step(i); s.box([x - run / 2 - .03, y - .045, n + .02], [x + run / 2, y, o - .02], shade(WOOD, .8 + hash2(i, 7) * .35), { bevel: .008, shift: i * .4 }); s.box([x + run / 2 - .02, y - .16, n + .04], [x + run / 2, y - .04, o - .04], DARKWOOD, { skip: 'yYxzZ' }); }
  // the planks that shut the room under it, to the south; one hangs by a nail
  for (let x = foot + 1.2, i = 0; x < l.west - .02; x += .27, i++) { const top = TOP + (x - foot) / (l.west - foot) * (LANDING - TOP) - .1; s.box([x + .006, TOP + .02, o - .05], [Math.min(l.west, x + .262), top, o - .025], shade(i % 6 === 4 ? TIN : DARKWOOD, .85 + hash2(i, 11) * .4), { bevel: .005 }); }
  for (const z of [o - .03, n + .05]) rail(s, [[l.west, LANDING, z], [foot + .1, TOP + .12, z]], { paint: BAR, every: 1.7 });
  rail(s, [[l.east - .05, LANDING, l.south - .05], [l.east - .05, LANDING, l.north + .06], [l.west, LANDING, l.north + .06]], { paint: BAR, every: 1.4 }); s.tube([[l.west + .02, LANDING, l.south - .04], [l.west + .02, LANDING + 1.12, l.south - .04]], .03, BAR, 8); s.tube([[l.west + .02, LANDING + 1.1, l.south - .04], [l.west + .02, LANDING + 1.1, o - .03]], .03, BAR, 6);
}
function down(s: Shape): void {
  const { landing: l, north: n, south: o, run, steps } = DOWN; s.box([l.west, YARD, n], [l.east, TOP + .012, o], CAST, { bevel: .015, skip: 'yZ', top: STONE });
  for (let i = 0; i < steps - 1; i++) { const { x, y } = stair(i); s.box([x - run / 2, YARD, n], [x + run / 2, y, o], shade(CAST, .85 + hash2(i, 19) * .2), { bevel: .012, skip: 'yZx', top: shade(STONE, .9 + hash2(i, 29) * .2) }); }
  const foot = l.east + steps * run; rail(s, [[l.west + .05, TOP, n + .05], [l.east, TOP, n + .05], [foot - .3, YARD + .12, n + .05]], { paint: BAR, every: 1.5 });
}
/** two posts, a lamp, and a gate of iron bars that stands open against the crates */
function gate(s: Shape): void {
  const { x, north, south } = GATE; for (const z of [north, south - .06]) { s.box([x - .08, YARD, z - .02], [x + .08, YARD + 2.5, z + .14], GREEN, { bevel: .012 }); } s.box([x - .06, YARD + 2.42, north], [x + .06, YARD + 2.56, south], GREEN, { bevel: .01 });
  s.at([x + .1, YARD, north - .02], 190, () => { for (const [a, b] of [[0, 1.5]] as const) { for (const y of [.12, 1.1, 2.1]) s.box([a, y, -.02], [b, y + .05, .02], GREEN); for (let q = a + .02; q <= b; q += .148) s.tube([[q, .12, 0], [q, 2.13, 0]], .011, GREEN, 5); } });
  s.at([x + .08, YARD + 2.6, (north + south) / 2], 90, () => { s.box([-.62, 0, -.03], [.62, .44, .03], WHITE, { bevel: .008 }); cross(s, -.36, .22, .032, .3); for (const [i, w] of [.5, .42, .5].entries()) s.box([-.1, .3 - i * .11, .031], [-.1 + w, .34 - i * .11, .034], BLACK); });
}
/** the green cross of the store */
function cross(s: Shape, x: number, y: number, z: number, size: number): void { const a = size / 2, b = size / 6; s.box([x - a, y - b, z], [x + a, y + b, z + .004], CROSS); s.box([x - b, y - a, z], [x + b, y + a, z + .0045], CROSS); }

// ---------------------------------------------------------------- the store
function store(s: Shape): void {
  const { west: w, east: e, north: n, south: o, floor: f, top: t, door: d } = STORE, HALF = 1.05, HIGH = 2.35, long = o - n;
  // the ground floor: concrete with a green band, and in it a steel door for a handcart
  s.box([w, YARD, n], [e, f, d - HALF], CAST, { skip: 'yYX' }); s.box([w, YARD, d + HALF], [e, f, o], CAST, { skip: 'yYX' }); s.box([w, YARD + HIGH, d - HALF], [e, f, d + HALF], CAST, { skip: 'yYXzZ' });
  for (const [a, b] of [[n, d - HALF], [d + HALF, o]] as const) { s.box([w - .012, YARD, a], [w, YARD + 1.05, b], BAND, { skip: 'yX' }); s.box([w - .03, YARD, a], [w, YARD + .22, b], SOOT, { skip: 'yX' }); }
  for (const z of [n, o]) s.box([w - .06, YARD, z - .1], [w + .2, f, z + .1], STONE, { bevel: .015 });
  s.at([w, YARD, d], -90, () => {
    s.box([-HALF, 0, -.2], [HALF, HIGH, -.14], BLACK); for (const q of [-1, 1]) { s.box([Math.min(0, q * HALF) + .01, .03, -.14], [Math.max(0, q * HALF) - .01, HIGH - .02, -.08], GREEN, { bevel: .008 }); for (const y of [.35, 1.2, 2.05]) s.box([Math.min(q * .1, q * (HALF - .08)), y, -.08], [Math.max(q * .1, q * (HALF - .08)), y + .07, -.055], IRON, { bevel: .006 }); s.box([q * HALF - .06, 0, -.16], [q * HALF + .06, HIGH + .06, .03], IRON, { bevel: .01 }); }
    s.box([-HALF - .06, HIGH, -.16], [HALF + .06, HIGH + .1, .04], IRON, { bevel: .01 }); s.box([-.5, 1.02, -.055], [.5, 1.1, -.015], RUST, { bevel: .008 }); s.box([-.07, .9, -.05], [.07, 1.08, .0], STEEL, { bevel: .02 }); cross(s, -.55, 1.72, -.077, .42); cross(s, .55, 1.72, -.077, .42); s.box([-HALF, 0, -.1], [HALF, .03, .5], STEEL, { bevel: .01 });
  });
  // small barred windows, cold behind: where the medicine stands it is never dark
  for (const z of [-64.9, -63.1]) s.at([w, YARD, z], -90, () => { window(s, { at: [-.5, 1.55], wide: 1, tall: .62, lit: .7, room: 2, panes: 2, sill: true }); for (let q = -.42; q < .5; q += .14) s.tube([[q, 1.5, .04], [q, 2.22, .04]], .012, IRON, 5); });
  // the room over it: boards painted cream once, a door to the balcony, two windows with somebody's lamp behind them
  s.box([w, f, n], [e, f + .14, o], STONE, { bevel: .02 }); s.box([w + .1, f + .14, n + .1], [e - .05, t, o - .1], CREAM, { skip: 'yY' }); for (let z = n + .1; z < o; z += long / 6) s.box([w + .06, f + .14, z - .05], [w + .1, t, z + .05], DARKWOOD); s.box([w + .05, t - .16, n + .05], [w + .1, t, o - .05], DARKWOOD);
  s.at([w + .1, f + .14, -61.9], -90, () => { s.box([-.46, 0, .0], [.46, 2.02, .035], GREEN, { bevel: .01 }); s.box([-.34, 1.1, .035], [.34, 1.8, .04], shade(BULB, .8)); s.box([-.02, 1.08, .04], [.02, 1.82, .05], GREEN); s.tube([[.34, .95, .04], [.34, .95, .09], [.24, .95, .09]], .012, STEEL, 6); });
  for (const z of [-64.6, -59.3]) s.at([w + .1, f, z], -90, () => window(s, { at: [-.6, .95], wide: 1.2, tall: 1.05, lit: .9, room: 3, sill: true }));
  // tin over all of it, sloping to the yard; the tank, a bent pipe, and the sign that can be read from the Row
  s.quad([w - .5, t - .1, n - .35], [w - .5, t - .1, o + .35], [e + .05, t + .75, o + .35], [e + .05, t + .75, n - .35], TINRED); s.quad([w - .5, t - .13, o + .35], [w - .5, t - .13, n - .35], [e + .05, t + .72, n - .35], [e + .05, t + .72, o + .35], DARKWOOD); s.tube([[w - .52, t - .12, n - .36], [w - .52, t - .12, o + .36]], .05, STEEL, 8); for (const z of [n + .1, o - .1]) s.quad(...(z < -62 ? [[e, t, z], [w + .1, t, z], [w + .1, t + .02, z], [e, t + .74, z]] : [[w + .1, t, z], [e, t, z], [e, t + .74, z], [w + .1, t + .02, z]]) as [V3, V3, V3, V3], CREAM);
  can(s, [e - 1.5, t + .5, n + 1.6], .62, 1.1, STEEL, 18, IRON); s.tube([[w - .52, t - .15, n - .3], [w - .1, t - .6, n - .12], [w - .1, YARD + .1, n - .12]], .045, STEEL, 8);
  s.at([w - .2, t + .16, -57.9], -90, () => { neonSign(s, '藥', { size: 1.25, colour: [.06, 1, .5], power: 16, glow: .7 }); }); for (const z of [-58.5, -57.3]) s.box([w - .16, t - .1, z - .03], [w - .1, t + .3, z + .03], IRON);
}
/** where the sergeant stands with his lamp */
function balcony(s: Shape): void {
  const { west: w, north: n, south: o } = BALCONY, f = STORE.floor, e = STORE.west; s.box([w, f - .1, n], [e + .05, f + .02, o], STONE, { bevel: .02 }); for (const z of [n + .25, (n + o) / 2, o - .25]) { s.box([w + .1, f - .22, z - .06], [e, f - .1, z + .06], IRON); s.tube([[w + .25, f - .2, z], [e, f - 1.1, z]], .03, IRON, 6); }
  rail(s, [[e, f + .02, n + .05], [w + .05, f + .02, n + .05], [w + .05, f + .02, o - .05], [e, f + .02, o - .05]], { paint: BAR, every: 1.1 }); for (const [z, h] of [[n + .5, .5], [n + .9, .36]] as const) can(s, [e - .25, f + .02, z], .14, h, RUST, 12);
}

// ---------------------------------------------------------------- what stands about
/** one crate between two corners: planks with gaps, battens round it, a stencil on the side that is looked at */
function crate(s: Shape, x: number, z: number, y: number, w: number, d: number, h: number, seed: number): void {
  const by = shade(WOOD, .8 + hash2(seed, 1) * .4), n = Math.max(2, Math.round(h / .2)); s.box([x - w + .02, y + .02, z - d + .02], [x + w - .02, y + h - .03, z + d - .02], BLACK, { skip: 'y' });
  for (let i = 0; i < n; i++) s.box([x - w, y + i * h / n + .006, z - d], [x + w, y + (i + 1) * h / n - .006, z + d], shade(by, .9 + hash2(seed, i + 3) * .2), { bevel: .005, shift: seed + i * .3, skip: i === n - 1 ? 'y' : 'yY' });
  for (const q of [-1, 1]) for (const k of [-1, 1]) s.box([x + q * (w - .07) - .05, y, z + k * d - .018], [x + q * (w - .07) + .05, y + h, z + k * d + .018], DARKWOOD, { bevel: .005 }); if (w > .45) for (const k of [0, 180]) s.at([x, y + h / 2, z], k, () => cross(s, -.1, 0, d + .003, Math.min(.34, h * .5)));
}
function goods(s: Shape): void {
  for (const [i, [lx, lz, hx, hz, high]] of BLOCKS.entries()) {
    const x = ZERO[0] + lx, z = ZERO[1] + lz, across = hx > 1.2 ? 3 : hx > .85 || hx < .6 ? 1 : 1, along = hz > .85 && hx < .7 ? 2 : 1, up = high > 1.5 ? 2 : 1;
    if (i === 3) { for (const [k, q] of [[-.42, .4], [.42, .4]] as const) turned(s, [x, YARD, z + k], [[q - .03, 0], [q, .03], [q - .015, .38], [q, .4], [q - .015, .75], [q, .78], [q - .02, high - .02], [q - .06, high - .02], [q - .06, high - .06], [0, high - .06]], k < 0 ? TINRED : shade(GREEN, 1.1), 18); continue; }
    for (let v = 0; v < up; v++) for (let a = 0; a < across; a++) for (let b = 0; b < along; b++) { const w = hx / across, d = hz / along; crate(s, x - hx + w * (2 * a + 1), z - hz + d * (2 * b + 1), YARD + .01 + v * high / up, w - .03, d - .03, high / up - .01, i * 11 + v * 5 + a * 3 + b); }
    if (i === 0) { const cover = dyed([.05, .085, .07], { grime: .7 }); s.box([x - .62, YARD + high + .005, z - hz - .03], [x + 1.74, YARD + high + .025, z + hz + .03], cover, { bevel: .008 }); for (const k of [-1, 1]) s.box([x - .62, YARD + high - .62, z + k * (hz + .02) - .012], [x + 1.74, YARD + high + .01, z + k * (hz + .02) + .012], cover, { bevel: .008 }); for (const q of [-.2, 1.1]) s.tube([[x + q, YARD + .1, z + hz + .045], [x + q, YARD + high + .04, z + hz + .045], [x + q, YARD + high + .04, z - hz - .045], [x + q, YARD + .1, z - hz - .045]], .012, RUST, 5); }
  }
  // the hat's nail, on the gate's post; a bench, a broom, a drain with its grid
  s.tube([[GATE.x + .08, YARD + 1.72, GATE.north + .06], [GATE.x + .19, YARD + 1.75, GATE.north + .06]], .006, STEEL, 5); s.box([-135.2, YARD + .42, -54.95], [-133.6, YARD + .47, -54.6], WOOD, { bevel: .01 }); for (const x of [-135, -133.8]) s.box([x - .04, YARD, -54.9], [x + .04, YARD + .42, -54.65], IRON);
  s.box([-129.4, YARD + .013, -58.8], [-128.8, YARD + .02, -58.2], BLACK); for (let i = 0; i < 6; i++) s.box([-129.37 + i * .1, YARD + .014, -58.8], [-129.32 + i * .1, YARD + .03, -58.2], IRON);
  s.tube([[-137.2, YARD + .02, -55.2], [-137.35, YARD + 1.5, -54.8]], .014, WOOD, 6); s.box([-137.3, YARD, -55.4], [-137.05, YARD + .2, -55.05], dyed([.2, .16, .07]), { bevel: .03 });
}
/** the guards' cloth */ const DRAB: RGB = [.2, .3, .2];
/** the forecourt under the public stair: the guards live in the arch's shoe. A door, a window, a stove, their shirts on a line */
function court(s: Shape, washing: Green): void {
  s.at([SHOE.west, TOP, -47.7], -90, () => { doorway(s, { seed: 342, open: false }); }); s.at([SHOE.west, TOP, -45.3], -90, () => window(s, { at: [-.55, 1.1], wide: 1.1, tall: 1.15, lit: 1, room: 3, cage: true }));
  for (const z of [SHOE.south[0], SHOE.south[1]]) s.box([SHOE.west - .07, TOP, z - .09], [SHOE.west + .08, LANDING, z + .09], STONE, { bevel: .012 }); s.box([SHOE.west - .012, TOP, SHOE.south[0]], [SHOE.west, TOP + .9, SHOE.south[1]], BAND, { skip: 'yX' });
  const a: V3 = [SHOE.west - .05, TOP + 2.65, -49.2], b: V3 = [-137.3, TOP + 2.5, -49.6]; wire(s, a, b, .22, .008); s.box([b[0] - .05, TOP, b[2] - .05], [b[0] + .05, TOP + 2.6, b[2] + .05], IRON, { bevel: .01 });
  // (two guards' green shirts and trousers, a vest, two towels, and the red shirt of whoever has the day off: each by its shoulders or its band, pegged)
  for (const [i, [x, piece, dye]] of ([[-127.5, 'shirt', DRAB], [-128.45, 'shirt', DRAB], [-129.45, 'trousers', null], [-130.3, 'vest', null], [-131.2, 'shirt', DRAB], [-132.6, 'towel', [.95, .9, .8]], [-133.4, 'towel', [.5, .62, .78]], [-135.1, 'shirt', [.52, .1, .07]]] as const).entries()) {
    const wide = piece === 'shirt' ? .62 : .45, t = (x - a[0]) / (b[0] - a[0]), y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * .22; hang(washing, piece as Piece, [x - wide / 2, y, a[2] + (b[2] - a[2]) * t], { seed: 40 + i, near: 1, shoulders: piece === 'shirt', dye: dye ?? undefined, hem: .02, pegs: { to: s, size: 2 } }); }
  s.at([-128.2, TOP, -52.2], 0, () => { can(s, [0, 0, 0], .24, .52, RUST, 14, BLACK); can(s, [0, .53, 0], .17, .2, STEEL, 14); s.tube([[-.17, .66, 0], [-.3, .72, 0]], .015, STEEL, 6); }); s.box([-129.7, TOP + .4, -52.45], [-128.8, TOP + .44, -52.05], WOOD, { bevel: .008 }); for (const x of [-129.62, -128.88]) s.box([x - .03, TOP, -52.4], [x + .03, TOP + .4, -52.1], DARKWOOD);
  for (const [x, z, r, h] of [[-137, -44, .2, .34], [-137.1, -44.7, .16, .3], [-136.9, -45.3, .22, .36]] as const) { can(s, [x, TOP, z], r, h, TINRED, 12, SOOT); for (let i = 0; i < 5; i++) { const g = i * 1.26, l = .3 + hash2(i, x) * .25; s.tube([[x, TOP + h, z], [x + Math.cos(g) * l * .4, TOP + h + l * .7, z + Math.sin(g) * l * .4], [x + Math.cos(g) * l, TOP + h + l * .8, z + Math.sin(g) * l]], .012, plain([.05, .13, .04]), 4); } }
}
/** a lamp under a tin hat on an arm: at, and which way the arm points */
function lamp(s: Shape, at: V3, turn: number, power: number, reach: number, colour: V3 = WARM): void { s.at(at, turn, () => { s.tube([[0, 0, 0], [0, .22, .16], [0, .22, .5]], .018, IRON, 6); turned(s, [0, .06, .5], [[.05, .16], [.2, 0], [.18, -.012], [.04, .13]], GREEN, 14); s.box([-.035, .0, .465], [.035, .09, .535], BULB, { bevel: .02 }); s.lamp({ at: [0, -.08, .56], colour, power, reach, kind: 'lamp' }); }); }

function draws(s: Shape, wet: Shape, washing: Green): void {
  paves(wet, RIM.west, RIM.east, RIM.north, RIM.south, YARD + .012, 1.2, 1); paves(wet, RIM.west, SHOE.west, RIM.south, FAR.south, TOP + .012, 1.2, 40); paves(wet, SHOE.west, RIM.east, RIM.south, SHOE.south[0], TOP + .012, 1.2, 60); paves(s, RIM.west, SHOE.west, FAR.north, RIM.north, TOP + .012, 1.7, 80);
  face(s, RIM.west, RIM.east, RIM.north, 1); face(s, RIM.west, RIM.east, RIM.south, -1); spikes(s); parapet(s, RIM.west, RIM.north, DOWN.north, YARD); parapet(s, RIM.west, RIM.south, FAR.south, TOP); /* and past the head of the yard's stair, which stood open to the drop */ parapet(s, RIM.west, DOWN.north, RIM.south, TOP); tins(s, RIM.east - .12, RIM.north, STORE.north, YARD, 2.7); tins(s, RIM.east - .12, STORE.south, RIM.south, YARD, 2.7);
  rail(s, [[DOWN.landing.east, TOP, RIM.south + .08], [RIM.east - .1, TOP, RIM.south + .08], [RIM.east - .1, TOP, SHOE.south[0]]], { paint: BAR, every: 1.8 }); rail(s, [[RIM.west + .15, TOP, FAR.south - .1], [RIM.east - .1, TOP, FAR.south - .1]], { paint: BAR, every: 1.8 });
  back(s); down(s); gate(s); store(s); balcony(s); goods(s); court(s, washing);
  lamp(s, [GATE.x, YARD + 2.55, GATE.north], 180, 9, 8); lamp(s, [STORE.west, YARD + 2.62, STORE.door + 1.3], -90, 8, 8); lamp(s, [STORE.west + .1, STORE.top - .35, -63.3], -90, 5, 6); lamp(s, [SHOE.west, TOP + 2.6, -46.4], -90, 8, 8); lamp(s, [RIM.west + 1.2, TOP - .5, RIM.south - .02], 180, 6, 7);
  // (the wall they come over has the only light that somebody forgot to mend: cold, and far to the side)
  lamp(s, [RIM.west + 2.4, TOP - .55, RIM.north + .02], 0, 5, 7, COLD); s.lamp({ at: [STORE.west - .5, YARD + 1.9, -64], colour: COLD, power: 2.5, reach: 4.5, kind: 'room' });
}

// ---------------------------------------------------------------- what is firm
const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
export function solids(): Solid[] {
  const l = BACK.landing, d = DOWN.landing, foot = l.west - BACK.steps * BACK.run, end = d.east + DOWN.steps * DOWN.run, thin = .05;
  return [
    block(l.west, l.east, LANDING - .22, LANDING, l.north, l.south), ...Array.from({ length: BACK.steps - 1 }, (_, i) => { const { x, y } = step(i); return block(x - BACK.run / 2, x + BACK.run / 2, TOP, y, BACK.north, BACK.south); }),
    block(d.west, d.east, YARD, TOP, DOWN.north, DOWN.south), ...Array.from({ length: DOWN.steps - 1 }, (_, i) => { const { x, y } = stair(i); return block(x - DOWN.run / 2, x + DOWN.run / 2, YARD, y, DOWN.north, DOWN.south); }),
    block(STORE.west, STORE.east, YARD, STORE.top, STORE.north, STORE.south), /* its tin roof, .75 m higher at the back, where the ledge at 180 passes: in five strips */ ...Array.from({ length: 5 }, (_, i) => { const wide = (STORE.east + .05 - STORE.west) / 5, x = STORE.west + i * wide; return block(x, x + wide, STORE.top - .1, STORE.top + .02 + .73 * (i + .5) / 5, STORE.north - .1, STORE.south + .1); }), block(BALCONY.west, STORE.west, STORE.floor - .1, STORE.floor + .02, BALCONY.north, BALCONY.south),
    ...BLOCKS.map(([x, z, hx, hz, high]) => block(ZERO[0] + x - hx, ZERO[0] + x + hx, YARD, YARD + high, ZERO[1] + z - hz, ZERO[1] + z + hz)),
    // low walls, tin, and the bars of the railings
    block(RIM.west, RIM.west + .26, YARD, YARD + 1.12, RIM.north, DOWN.north), block(RIM.west, RIM.west + .26, TOP, TOP + 1.12, DOWN.north, FAR.south), block(RIM.east - .16, RIM.east, YARD, YARD + 2.6, RIM.north, STORE.north), block(RIM.east - .16, RIM.east, YARD, YARD + 2.6, STORE.south, RIM.south),
    block(d.east, RIM.east, TOP, TOP + 1.12, RIM.south + .03, RIM.south + .13), block(RIM.east - .15, RIM.east - .05, TOP, TOP + 1.12, RIM.south, SHOE.south[0]), block(RIM.west, RIM.east, TOP, TOP + 1.12, FAR.south - .15, FAR.south - .05),
    block(d.west, d.east, TOP, TOP + 1.12, DOWN.north, DOWN.north + thin * 2), block(l.east - .1, l.east, LANDING, LANDING + 1.12, l.north, l.south), block(l.west, l.east, LANDING, LANDING + 1.12, l.north, l.north + .1), block(l.west, l.west + .06, LANDING, LANDING + 1.12, BACK.south - .03, l.south),
    // (along the stairs a bar for each three steps)
    ...[BACK.north + .02, BACK.south - .08].flatMap((z) => Array.from({ length: BACK.steps / 3 }, (_, i) => { const { y } = step(i * 3 + 1), x1 = l.west - i * 3 * BACK.run; return block(x1 - 3 * BACK.run, x1, y, y + 1.15, z, z + .06); })),
    ...Array.from({ length: DOWN.steps / 3 }, (_, i) => { const { y } = stair(i * 3 + 1), x0 = d.east + i * 3 * DOWN.run; return block(x0, x0 + 3 * DOWN.run, y, y + 1.15, DOWN.north + .02, DOWN.north + .08); }),
    block(GATE.x - .08, GATE.x + .08, YARD, YARD + 2.5, GATE.north - .02, GATE.north + .12), ...edges(foot, end),
  ];
}
/** Nobody falls off by a jump: over every outer rim stands an unseen edge that holds him on foot, and him alone */
function edges(foot: number, _end: number): Solid[] {
  const HIGH = LANDING + 6, /** right under the public stair, whose people it must not meet */ UNDER = LANDING - .6, l = BACK.landing;
  return [
    over([RIM.west + .05, FAR.north], [RIM.west + .05, RIM.north], TOP, 1, HIGH), over([RIM.west + .1, RIM.north], [RIM.west + .1, RIM.south], YARD + 1.1, 1, HIGH), over([RIM.west + .1, RIM.south], [RIM.west + .1, FAR.south], TOP + 1.1, 1, HIGH),
    over([RIM.east - .05, FAR.north], [RIM.east - .05, RIM.north], TOP, -1, HIGH), over([RIM.east - .05, RIM.north], [RIM.east - .05, RIM.south], YARD + 2.6, -1, HIGH), over([RIM.east - .1, RIM.south], [RIM.east - .1, SHOE.south[0]], TOP + 1.1, -1, HIGH), over([RIM.west, FAR.north + .05], [RIM.east, FAR.north + .05], TOP, -1, HIGH),
    over([RIM.west, FAR.south - .1], [RIM.east, FAR.south - .1], TOP + 1.1, 1, UNDER), over([foot + 2, BACK.south - .05], [l.west, BACK.south - .05], TOP + 2, 1, HIGH), over([l.west + .03, BACK.south], [l.west + .03, l.south], LANDING + 1.1, 1, HIGH), over([l.east - .05, l.north], [l.east - .05, l.south], LANDING + 1.1, -1, HIGH), over([l.west, l.north + .05], [l.east, l.north + .05], LANDING + 1.1, -1, HIGH),
  ];
}

export const shapes: Shapes = () => { const all = new Shape(), wet = new Shape(), washing = new Green(); draws(all, wet, washing); return { look: { shapes: { 'medicine-yard': all }, wet, cloth: washing }, lamps: all.lamps, prints: [], solids: [], ground: { solids: solids() } }; };
