// The signal box: a cabin of cream boards and glass on four iron legs, with a stair along the west rim. Its walls end at the sill, for the frames are pushed up under
// the roof: so one sees the whole line from the desk, and the lens has room.
import type { Shape, V3 } from '../../look/parts/shape';
import { rail } from '../../look/parts/parts';
import { can, turned } from '../../look/things/make';
import { BLACK, BULB, CREAM, DARKWOOD, GREEN, IRON, RUST, STEEL, STONE, TINRED, WARM, WHITE, WOOD, strokes } from './paint';
import { BOX, DESK, LEVERS, STAIR, STOVE, YARD } from './where';

export function box(s: Shape): void {
  const { west: w, east: e, north: n, south: o, floor: f, sill, eaves } = BOX, top = f + eaves, t = .1, mid = (n + o) / 2;
  for (const x of [w + .15, e - .15]) for (const z of [n + .15, o - .15]) { s.box([x - .11, YARD, z - .11], [x + .11, f - .2, z + .11], IRON, { bevel: .02 }); s.box([x - .22, YARD, z - .22], [x + .22, YARD + .16, z + .22], STONE, { bevel: .03 }); }
  for (const [a, b] of [[w + .15, e - .15], [e - .15, w + .15]] as const) s.tube([[a, YARD + 1.9, o - .15], [b, f - .35, o - .15]], .035, IRON, 5); s.tube([[e - .15, YARD + 2.2, n + .15], [e - .15, f - .35, o - .15]], .035, IRON, 5);
  s.box([w, f - .28, n], [e, f - .06, o], IRON, { bevel: .02 }); s.box([w, f - .06, n], [e, f, o], WOOD);
  // breast high boards all round, but not where the stair comes in; over them the sill, the posts, and the frames up under the eaves
  const wall = (x0: number, z0: number, x1: number, z1: number): void => { s.box([x0, f, z0], [x1, f + sill, z1], CREAM, { bevel: .01 }); s.box([x0 - .05, f + sill, z0 - .05], [x1 + .05, f + sill + .05, z1 + .05], GREEN, { bevel: .01 }); }; wall(w, n + t, w + t, o); wall(e - t, n, e, o); wall(w, o - t, e, o); wall(STAIR.east, n, e, n + t);
  for (const [x, z] of [[w, n], [e - t, n], [w, o - t], [e - t, o - t], [(w + e) / 2, o - t], [STAIR.east, n], [w, mid], [e - t, mid]] as const) s.box([x, f, z], [x + t, top, z + t], GREEN, { bevel: .01 });
  const glass = (x0: number, z0: number, x1: number, z1: number): void => s.box([x0, top - .42, z0], [x1, top - .04, z1], { scan: 'plain', tint: [.05, .075, .08], wet: .95, grime: .4 }); glass(w + t, n + .1, w + t + .03, o - .1); glass(e - t - .03, n + .1, e - t, o - .1); glass(STAIR.east + .1, n + t, e - .1, n + t + .03); glass(w + .1, o - t - .03, e - .1, o - t);
  // the roof
  s.box([w - .1, top, n - .1], [e + .1, top + .12, o + .1], GREEN, { bevel: .02 }); const ridge = top + 1, low = top - .02; s.quad([w - .55, low, o + .6], [e + .55, low, o + .6], [e + .55, ridge, mid], [w - .55, ridge, mid], TINRED); s.quad([e + .55, low, n - .6], [w - .55, low, n - .6], [w - .55, ridge, mid], [e + .55, ridge, mid], TINRED); s.quad([w - .55, low - .03, n - .6], [e + .55, low - .03, n - .6], [e + .55, low - .03, o + .6], [w - .55, low - .03, o + .6], DARKWOOD); s.tube([[w - .6, ridge + .03, mid], [e + .6, ridge + .03, mid]], .07, RUST, 6, true);
  for (const side of [-1, 1]) { const x = side < 0 ? w - .3 : e + .3, all: V3[] = [[x, low, side < 0 ? n - .5 : o + .5], [x, low, side < 0 ? o + .5 : n - .5], [x, ridge - .04, mid]], [a, b, c] = all.map((v) => s.point(v, [side, 0, 0], v[2], v[1], CREAM)); s.tri(a!, b!, c!); }
  // inside: the desk under the west window with its lamp, the levers, the stove with its pipe, the clock
  const d = DESK, h = f + d.high; s.box([d.x - .5, h - .05, d.z - .95], [d.x + .32, h, d.z + .95], WOOD, { bevel: .012 }); for (const z of [-.86, .86]) for (const x of [-.4, .24]) s.box([d.x + x - .03, f, d.z + z - .03], [d.x + x + .03, h - .05, d.z + z + .03], DARKWOOD); s.box([d.x - .4, f + .42, d.z + .45], [d.x + .26, h - .05, d.z + .88], DARKWOOD, { bevel: .01 });
  hung(s, d.x - .16, f + 1.95, d.z - .1, top, .18, 17);
  s.box([LEVERS.x - .95, f, LEVERS.z - .22], [LEVERS.x + .85, f + .3, LEVERS.z + .22], IRON, { bevel: .02 }); for (let i = 0; i < 5; i++) { const x = LEVERS.x - .82 + i * .24, back = i % 3 ? .1 : -.12; s.tube([[x, f + .25, LEVERS.z], [x, f + 1.12, LEVERS.z + back]], .022, STEEL, 6, true); s.tube([[x, f + 1.12, LEVERS.z + back], [x, f + 1.3, LEVERS.z + back * 1.2]], .032, i % 2 ? GREEN : RUST, 8, true); }
  can(s, [STOVE.x, f + .12, STOVE.z], .22, .62, IRON, 14); s.box([STOVE.x - .28, f, STOVE.z - .28], [STOVE.x + .28, f + .05, STOVE.z + .28], STONE); s.tube([[STOVE.x, f + .7, STOVE.z], [STOVE.x, top + 1.3, STOVE.z]], .06, IRON, 8, true); s.box([STOVE.x - .12, f + .26, STOVE.z + .2], [STOVE.x + .12, f + .42, STOVE.z + .235], { scan: 'plain', tint: [1, .34, .08], glow: .35 }); can(s, [STOVE.x, f + .74, STOVE.z], .12, .15, { scan: 'plain', tint: [.04, .16, .12], wet: .8 }, 12);
  // (a quarter to three: seen from the front one hand points left, the other right)
  s.at([e - t - .02, f + 1.72, 244.6], -90, () => { s.tube([[0, 0, 0], [0, 0, .06]], .17, DARKWOOD, 20, true); s.tube([[0, 0, .06], [0, 0, .064]], .15, WHITE, 20, true); strokes(s, [[0, 0, -.62, 0], [0, 0, .4, -.05]], [0, 0, .07], .19, .014, BLACK); });
  // a light under its floor, for whoever comes to the foot of the stair
  hung(s, STAIR.east + .7, YARD + 3.42, n + .4, f - .28, .15, 8);
}
/** a lamp with a green shade on its cord */
function hung(s: Shape, x: number, y: number, z: number, from: number, r: number, power: number): void { s.tube([[x, from, z], [x, y + r * .8, z]], .008, BLACK, 4); turned(s, [x, y, z], [[r, 0], [r * .9, r * .25], [r * .25, r * .85], [0, r * .9]], GREEN, 14); s.tube([[x, y - .01, z], [x, y + .04, z]], r * .25, BULB, 8, true); s.lamp({ at: [x, y - .13, z], colour: WARM, power, reach: 6, kind: 'lamp' }); }
export function stair(s: Shape): void {
  const { west: w, east: e, foot, head } = STAIR, n = 22, rise = (BOX.floor - YARD) / n, run = (head - foot) / n; for (let i = 0; i < n; i++) s.box([w + .06, YARD + (i + 1) * rise - .045, foot + i * run - .02], [e - .06, YARD + (i + 1) * rise, foot + (i + 1) * run + .03], WOOD, { bevel: .008 });
  for (const x of [w + .03, e - .03]) { s.sweep([[-.03, -.24], [.03, -.24], [.03, .04], [-.03, .04]], [[x, YARD + .05, foot], [x, BOX.floor - .02, head]], IRON, { ends: true }); rail(s, [[x, YARD + .02, foot], [x, BOX.floor, head]], { high: 1.02, paint: IRON }); }
}
