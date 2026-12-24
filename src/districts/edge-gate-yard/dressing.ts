// What stands still in the freight yard, all of it drawn by hand: the deck with its three tracks, the two sheds, the piles to hide behind, the gate house and the lift in
// the corner. The signal box is in box.ts, the line beyond the west rim in line.ts.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { rail } from '../../look/parts/parts';
import { dice } from '../../look/stand/street';
import { can, turned, wire } from '../../look/things/make';
import { BLACK, BULB, COLD, DARKWOOD, GRAVEL, GREEN, IRON, PALEBULB, RUST, SEVEN, SLAB, STEEL, STONE, TIN, TINRED, WARM, WATER, WHITE, WOOD, YELLOW, figure, strokes } from './paint';
import { BOX, GAP, HOUSE, LIFT, PILES, RIM, SEATS, SHED, SLATE, TABLE, TRACKS, YARD, ZERO } from './where';

type Four = [V3, V3, V3, V3];
/** rails with their sleepers along z */
export function track(s: Shape, x: number, z0: number, z1: number, y: number, long = 2.4): void {
  const n = Math.round((z1 - z0) / .72), r = dice(Math.abs(Math.round(x * 7 + z0))); for (let i = 0; i <= n; i++) { const z = z0 + .12 + (z1 - z0 - .24) * i / n, k = .8 + r() * .4; s.box([x - long / 2 + r() * .06, y, z - .12], [x + long / 2 - r() * .06, y + .09, z + .12], { ...DARKWOOD, tint: [k, k * .74, k * .56] }, { skip: 'y' }); }
  for (const u of [-.72, .72]) { s.box([x + u - .06, y + .09, z0], [x + u + .06, y + .11, z1], RUST, { skip: 'y' }); s.box([x + u - .035, y + .11, z0], [x + u + .035, y + .2, z1], RUST, { skip: 'y', top: STEEL }); }
}
/** the ground: slabs at the sides, gravel along the tracks */
export function paving(wet: Shape): void {
  const r = dice(1907), cell = 1.8, y = YARD + .012; for (let x = RIM.west as number; x < RIM.east - .05; x += cell) for (let z = RIM.north - .5; z < RIM.south + .3; z += cell) {
    const x1 = Math.min(x + cell, RIM.east), z1 = Math.min(z + cell, RIM.south + .4), mid = (x + x1) / 2, by = TRACKS.some((t) => Math.abs(mid - t) < 1.75) ? GRAVEL : SLAB, k = .8 + r() * .35, t = by.tint!; wet.quad([x, y, z1], [x1, y, z1], [x1, y, z], [x, y, z], { ...by, tint: [t[0] * k, t[1] * k, t[2] * k], wet: (by.wet ?? 0) * (.5 + r()) }, { u0: Math.floor(r() * 5), v0: Math.floor(r() * 5) });
  }
}
/** the three tracks from shed to shed, and boards to walk over them */
function tracks(s: Shape): void { for (const x of TRACKS) { track(s, x, RIM.north - SHED.deep, RIM.south + SHED.south, YARD + .01); for (const z of [231.6, 240.2]) for (const [u, half] of [[-1.05, .28], [0, .6], [1.05, .28]] as const) s.box([x + u - half, YARD + .1, z - .7], [x + u + half, YARD + .19, z + .7], WOOD, { bevel: .01, skip: 'y' }); } }

/** a shed across all three tracks. `out`: where it lies from its front, 1 to the south. The cars go in through curtains of old belts */
function shed(s: Shape, front: number, out: 1 | -1): void {
  const { west, east, high, hole, top } = SHED, deep = out > 0 ? SHED.south : SHED.deep, y = YARD, mine = out > 0 ? TIN : TINRED, z = (d: number): number => front + d * out, part = (x0: number, x1: number, y0: number, y1: number, d0: number, d1: number, by: Paint, bevel = 0): void => s.box([x0, y0, Math.min(z(d0), z(d1))], [x1, y1, Math.max(z(d0), z(d1))], by, { bevel });
  /** a face that looks into the yard, or up: corners from the lower left as one sees them */ const face = (x0: number, x1: number, y0: number, y1: number, d0: number, d1: number, by: Paint): void => { const all: Four = out > 0 ? [[x1, y0, z(d0)], [x0, y0, z(d0)], [x0, y1, z(d1)], [x1, y1, z(d1)]] : [[x0, y0, z(d0)], [x1, y0, z(d0)], [x1, y1, z(d1)], [x0, y1, z(d1)]]; s.quad(...all, by); };
  let x = west as number; for (const t of TRACKS) { part(x, t - hole, y, y + high, 0, .16, mine); part(t - hole, t + hole, y + top, y + high, 0, .16, mine); x = t + hole; } part(x, east, y, y + high, 0, .16, mine);
  part(west - .12, west, y - .3, y + high, 0, deep, mine); part(east, east + .12, y - .3, y + high, 0, deep, mine); part(west, east, y - .3, y + high, deep, deep + .12, mine); part(west, east, y - .3, y - .02, .3, deep, IRON);
  // a roof that falls away from the yard, its eaves, and the struts that hold it where there is no deck
  face(west - .4, east + .4, y + high + .14, y + high + .74, -.45, deep * .5, { ...TIN, turn: false }); part(west - .4, east + .4, y + high, y + high + .16, -.45, -.36, RUST); part(west - .2, east + .2, y + high, y + high + .14, -.36, deep * .5, DARKWOOD); part(west - .4, east + .4, y + high, y + high + .12, deep * .5, deep + .4, TIN);
  for (let q = west + .4; q < east; q += 4.1) { s.tube([[q, y - .3, z(deep - .3)], [q, y - 5.4, z(.6)]], .11, IRON, 6); s.tube([[q, y - .3, z(deep * .5)], [q, y - 2.9, z(.6)]], .07, IRON, 5); }
  for (const t of TRACKS) {
    for (const u of [-1, 1]) { const p = t + u * (hole + .09); part(p - .09, p + .09, y, y + top + .18, -.1, .2, RUST, .015); for (let i = 0; i < 4; i++) face(p - .09, p + .09, y + .05 + i * .28, y + .33 + i * .28, -.105, -.105, i % 2 ? BLACK : YELLOW); } part(t - hole - .18, t + hole + .18, y + top, y + top + .22, -.1, .2, RUST, .015);
    const n = 9, w = hole * 2 / n; for (let i = 0; i < n; i++) { const a = t - hole + i * w, k = .8 + (i * 37 % 10) / 25; face(a - .02, a + w + .02, y + .22 + (i * 53 % 7) / 40, y + top, .1 + (i % 2) * .05, .1 + (i % 2) * .05, { scan: 'concrete-dark', tint: [.34 * k, .3 * k, .27 * k], grime: .9, wet: .2 }); } face(t - hole, t + hole, y, y + top, .3, .3, BLACK);
    // its number over the hole, and a lamp beside that
    s.at([t, y + top + .3, z(-.02)], out > 0 ? 180 : 0, () => { strokes(s, figure(TRACKS.indexOf(t) + 1), [-.2, 0, .015], .46, .07, WHITE); s.tube([[.9, .35, 0], [.9, .42, .5], [.9, .3, .62]], .02, IRON, 6); turned(s, [.9, .12, .62], [[.17, 0], [.14, .06], [.05, .16], [0, .17]], GREEN, 12); s.tube([[.9, .1, .62], [.9, .16, .62]], .045, out > 0 ? BULB : PALEBULB, 8, true); s.lamp({ at: [.9, -.05, .7], colour: out > 0 ? WARM : COLD, power: 9, reach: 6.5, kind: 'lamp' }); });
  }
}
/** a fence of old tin */
function fence(s: Shape, a: readonly [number, number], b: readonly [number, number], high = 2.4): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI, r = dice(Math.abs(Math.round(a[0] * 13 + b[1]))), posts = Math.max(1, Math.round(long / 2.6)); s.at([(a[0] + b[0]) / 2, YARD, (a[1] + b[1]) / 2], turn, () => {
    for (let x = -long / 2; x < long / 2 - .02; x += 1.02) { const x1 = Math.min(long / 2, x + 1.04), q = r(), h = high - q * .22, out = q > .5 ? .02 : 0; s.box([x, .06 + q * .06, -.03 - out], [x1, h, .03 - out], q < .22 ? TINRED : q < .4 ? { ...GREEN, turn: true } : TIN, { skip: 'y' }); }
    for (let i = 0; i <= posts; i++) { const x = -long / 2 + long * i / posts; for (const u of [-.1, .06]) s.box([x - .05, 0, u], [x + .05, high + .1, u + .05], IRON); } for (const y of [.5, high - .4]) s.box([-long / 2, y, .035], [long / 2, y + .07, .07], IRON);
  });
}
/** a tall lamp of the yard */
export function lamp(s: Shape, x: number, z: number, turn: number, power: number): void {
  s.at([x, YARD, z], turn, () => { turned(s, [0, 0, 0], [[.16, 0], [.16, .3], [.09, .36], [.065, 5.4], [0, 5.42]], IRON, 10); s.tube([[0, 5.3, 0], [0, 5.62, .3], [0, 5.62, 1.02]], .035, IRON, 6); turned(s, [0, 5.34, 1.05], [[.3, 0], [.27, .07], [.09, .22], [0, .3]], GREEN, 14); s.tube([[0, 5.32, 1.05], [0, 5.38, 1.05]], .09, BULB, 10, true); s.lamp({ at: [0, 5.1, 1.1], colour: WARM, power, reach: 11, kind: 'lamp' }); });
}
/** crates, sleepers and drums: each pile as large as the game says */
function piles(s: Shape): void {
  PILES.forEach(([px, pz, hx, hz, high], i) => s.at([ZERO.x + px, YARD, ZERO.z + pz], 0, () => {
    if (i === 0 || i === 4) {
      const c = hx / 2, w = c * .96; for (const [x, z, y, k] of [[-c, -c, 0, 1], [c, -c, 0, .86], [-c, c, 0, .92], [c, c, 0, 1.06], [-c, -c, 1, .95], [c, -c, 1, 1.1], [0, c, 1, .9]] as const) { const half = y && z > 0 ? hx * .96 : w; s.box([x - half, y + .02, z - w], [x + half, y + .98, z + w], { ...WOOD, tint: [.95 * k, .72 * k, .5 * k] }, { bevel: .012 }); for (const q of [y + .05, y + .85]) s.box([x - half - .012, q, z - w - .012], [x + half + .012, q + .09, z + w + .012], DARKWOOD); } strokes(s, WATER, [-.75, 1.22, c * 2 + .002], .5, .05, BLACK);
    } else if (i === 2) { for (const x of [-.36, .36]) for (const [q, z] of [-.72, 0, .72].entries()) for (const y of [0, 1]) can(s, [x, y * .98 + .01, z], .33, .96, (x > 0 ? q + y : q + y + 1) % 2 ? RUST : { ...GREEN, tint: [.4, .62, .75] }, 14); }
    else { for (let k = 0; k < 9; k++) { const y = k * .215; if (k % 2) for (const z of [-hz + .16, -.36, .36, hz - .16]) s.box([-hx, y, z - .13], [hx, y + .205, z + .13], DARKWOOD, { bevel: .015 }); else for (const x of [-hx + .14, 0, hx - .14]) s.box([x - .13, y, -hz], [x + .13, y + .205, hz], { ...DARKWOOD, tint: [.9, .64, .5] }, { bevel: .015 }); } s.box([-hx - .03, high - .05, -hz - .03], [hx + .03, high, hz + .03], { scan: 'metal-green', tint: [.4, .5, .42], grime: .8 }, { bevel: .015 }); }
  }));
}

/** the gate house: brick and tin, one lit window towards the tracks, and behind it a table for four */
function house(s: Shape): void {
  const { west: w, east: e, north: n, south: o, high, from, to, sill, top } = HOUSE, y = YARD, t = .2, BRICK: Paint = { scan: 'paving-blocks', tint: [1.05, .62, .5], grime: .75, wet: .15 }, INSIDE: Paint = { scan: 'plaster-teal', tint: [.9, .95, .8], grime: .7 };
  s.box([w, y, n], [w + t, y + high, from], BRICK); s.box([w, y, to], [w + t, y + high, o], BRICK); s.box([w, y, from], [w + t, y + sill, to], BRICK); s.box([w, y + top, from], [w + t, y + high, to], BRICK); s.box([e - t, y, n], [e, y + high, o], BRICK); s.box([w, y, o - t], [e, y + high, o], BRICK); s.box([w, y, n], [e, y + high, n + t], BRICK);
  s.box([e - t - .02, y, n + t], [e - t, y + high, o - t], INSIDE); s.box([w + t, y, n + t], [e - t, y + high, n + t + .02], INSIDE); s.box([w + t, y, o - t - .02], [e - t, y + high, o - t], INSIDE); s.box([w + t, y, n + t], [w + t + .02, y + high, from], INSIDE); s.box([w + t, y, to], [w + t + .02, y + high, o - t], INSIDE); s.box([w + t, y, n + t], [e - t, y + .03, o - t], WOOD);
  s.box([w - .35, y + high, n - .35], [e + .35, y + high + .14, o + .35], TIN, { bevel: .02 }); s.box([w - .1, y + sill - .07, from - .1], [w + t + .1, y + sill, to + .1], STONE, { bevel: .015 }); s.box([w - .06, y + top, from - .12], [w + .02, y + top + .12, to + .12], GREEN); for (const z of [from, (from + to) / 2, to]) s.box([w + .04, y + sill, z - .03], [w + .12, y + top, z + .03], GREEN);
  // its door on the north side, shut; beside it the word that is on every tank here
  s.at([(w + e) / 2 + .8, y, n], 180, () => { s.box([-.5, 0, 0], [.5, 2.1, .05], GREEN, { bevel: .01 }); s.box([.32, .98, .05], [.42, 1.02, .1], STEEL); s.box([-.6, 2.1, 0], [.6, 2.2, .1], IRON); strokes(s, WATER, [1.25, 1.05, .012], .8, .09, WHITE); });
  s.at([w, y, (n + from) / 2 - .05], -90, () => { s.box([-.3, 1.2, 0], [.3, 1.8, .14], { scan: 'metal-green', tint: [.7, .3, .24], grime: .6 }, { bevel: .015 }); s.tube([[0, 1.8, .07], [0, high, .07]], .025, IRON, 6); });
  // inside: the table with their game on it, four tins to sit on, a lamp, and the slate where the orders go
  const { x, z } = TABLE; s.box([x - .5, y + .68, z - .5], [x + .5, y + .72, z + .5], WOOD, { bevel: .01 }); for (const u of [-.42, .42]) for (const v of [-.42, .42]) s.box([x + u - .03, y, z + v - .03], [x + u + .03, y + .68, z + v + .03], DARKWOOD); for (const [u, v] of SEATS) s.box([x + u - .19, y + .03, z + v - .19], [x + u + .19, y + .45, z + v + .19], RUST, { bevel: .01 });
  const r = dice(28); for (let i = 0; i < 17; i++) s.at([x - .34 + r() * .68, y + .72, z - .34 + r() * .68], Math.round(r() * 4) * 90 + r() * 8, () => s.box([-.022, 0, -.045], [.022, .011, .045], i % 5 ? { scan: 'plain', tint: [.5, .47, .38], wet: .6 } : BLACK)); s.tube([[x, y + high, z], [x, y + 2.05, z]], .008, BLACK, 4); turned(s, [x, y + 1.9, z], [[.22, 0], [.2, .05], [.05, .17], [0, .18]], GREEN, 14); s.tube([[x, y + 1.89, z], [x, y + 1.95, z]], .055, BULB, 8, true); s.lamp({ at: [x, y + 1.75, z], colour: WARM, power: 17, reach: 6.5, kind: 'lamp' });
  s.at([SLATE.x, y + 1.28, SLATE.z], -90, () => { s.box([-.5, -.05, 0], [.5, .85, .02], DARKWOOD, { bevel: .008 }); s.box([-.45, 0, .02], [.45, .8, .026], { scan: 'plain', tint: [.02, .026, .024], wet: .1, grime: .5 }); strokes(s, SEVEN, [-.3, .1, .03], .6, .05, { scan: 'plain', tint: [.7, .7, .64], glow: .03 }); });
}
/** the lift one comes by: a cage in the corner with its gate shut, and the ropes that go up into the city */
function lift(s: Shape): void {
  const { x, z, half: h } = LIFT, y = YARD; for (const a of [-h, h]) for (const b of [-h, h]) s.box([x + a - .07, y, z + b - .07], [x + a + .07, y + 3.3, z + b + .07], IRON, { bevel: .015 }); s.box([x - h - .1, y + 3.3, z - h - .1], [x + h + .1, y + 3.55, z + h + .1], IRON, { bevel: .02 }); s.box([x - h, y + .01, z - h], [x + h, y + .06, z + h], { scan: 'metal-sheet', tint: [.7, .7, .7], grime: .8, wet: .2 });
  for (const [a, b] of [[[x - h, z + h], [x + h, z + h]], [[x - h, z - h], [x - h, z + h]]] as const) for (let i = 0; i <= 10; i++) { const u = a[0] + (b[0] - a[0]) * i / 10, v = a[1] + (b[1] - a[1]) * i / 10; s.tube([[u, y + .05, v], [u, y + 2.5, v]], .014, RUST, 4); } for (const q of [.1, 1.25, 2.5]) { s.box([x - h, y + q, z + h - .025], [x + h, y + q + .05, z + h + .025], RUST); s.box([x - h - .025, y + q, z - h], [x - h + .025, y + q + .05, z + h], RUST); }
  s.box([x - h, y, z - h - .06], [x + h, y + 3.3, z - h], TIN); s.box([x + h, y, z - h], [x + h + .06, y + 3.3, z + h], TIN); s.tube([[x, y + 3.2, z], [x, y + 3.28, z]], .1, PALEBULB, 10, true); s.lamp({ at: [x, y + 2.7, z], colour: COLD, power: 11, reach: 6.5, kind: 'lamp' }); for (const a of [-.3, .3]) s.tube([[x + a, y + 3.5, z], [x + a, y + 26, z - 1.5]], .02, BLACK, 4);
}

/** the deck and all that is on it, but for the signal box. `way`: one can come in on foot */
export function deck(s: Shape): void {
  tracks(s); shed(s, RIM.north, -1); shed(s, RIM.south, 1); piles(s); house(s); lift(s);
  fence(s, [RIM.west, RIM.north], [SHED.west, RIM.north]); fence(s, [SHED.east, RIM.north], [RIM.east, RIM.north]); fence(s, [RIM.east, RIM.north], [RIM.east, GAP.z - GAP.half]); fence(s, [RIM.east, GAP.z + GAP.half], [RIM.east, RIM.south]); /* the way out on foot: a gate of bars, pushed back into the yard: the iron stair comes up here */ s.at([RIM.east, YARD, GAP.z - GAP.half], 174, () => { for (let x = .1; x < GAP.half * 2; x += .2) s.tube([[x, .08, 0], [x, 2.2, 0]], .016, IRON, 5); for (const y of [.12, 1.1, 2.16]) s.box([0, y, -.03], [GAP.half * 2, y + .07, .03], IRON); }); fence(s, [RIM.east, RIM.south], [SHED.east, RIM.south]);
  rail(s, [[RIM.west, YARD, RIM.north], [RIM.west, YARD, RIM.south]], { high: 1.1, paint: RUST }); s.box([RIM.west - .12, YARD - .5, RIM.north - .4], [RIM.west - .02, YARD + .14, RIM.south + .3], STONE);
  lamp(s, -193.2, 226.1, 20, 30); lamp(s, -184.4, 245.2, 180, 26); lamp(s, -177.2, 227.4, -45, 26); wire(s, [-193.2, YARD + 5.5, 226.1], [-184.4, YARD + 5.5, 245.2], .9, .012); wire(s, [-184.4, YARD + 5.5, 245.2], [HOUSE.west, YARD + HOUSE.high + .1, 244], .5, .012); wire(s, [-193.2, YARD + 5.5, 226.1], [BOX.east, BOX.floor + 2.5, BOX.north], .7, .012);
  // a water crane between the second and the third track, and pipes along the east fence
  s.at([-184.2, YARD, 230], 0, () => { turned(s, [0, 0, 0], [[.3, 0], [.3, .2], [.16, .3], [.14, 3.3], [.2, 3.4], [0, 3.5]], GREEN, 14); s.tube([[0, 3.2, 0], [.5, 3.45, 0], [1.6, 3.4, 0], [1.75, 3.1, 0]], .09, GREEN, 8, true); s.tube([[1.75, 3.12, 0], [1.78, 2.5, 0]], .11, BLACK, 8, true); s.tube([[0, 1.2, .16], [0, 1.2, .3]], .2, RUST, 12, true); });
  for (const [x, z, n] of [[-169.6, 233.6, 3], [-169.6, 236.4, 2]] as const) for (let i = 0; i < n; i++) s.tube([[x, YARD + .13 + i * .24, z - 1.1], [x, YARD + .13 + i * .24, z + 1.1]], .11, i % 2 ? RUST : IRON, 10, true);
}
