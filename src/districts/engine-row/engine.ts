// A wind engine: four iron legs with their lattice, a head, a tail with its number, and a wheel of ten blades that is a shape of its own because it turns.
// One is drawn as the other, about the middle between its feet: +x across, +z the way its wind blows.
import type { Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import { BEFORE, DECK, HUB, LIFT, RADIUS, ROAD } from './where';
import { BLADES, STEP } from './beat';

export const RED: Paint = { scan: 'metal-flaking', tint: [1.35, .42, .26], grime: .5, wet: .1 }, IRON: Paint = { scan: 'metal-flaking', tint: [.55, .52, .5], grime: .7, wet: .1 }, PALE: Paint = { scan: 'metal-sheet', tint: [1.25, 1.16, .98], grime: .45, wet: .1 }, OCHRE: Paint = { scan: 'metal-flaking', tint: [1.5, 1.08, .4], grime: .5, wet: .1 }, WOOD: Paint = { scan: 'wood-planks', tint: [1.05, .8, .58], grime: .55, wet: .1 }, BLACK: Paint = { scan: 'plain', tint: [.03, .03, .035] };
/** the legs are old and dark; the orange is left to edges, lattice and rivets */
const LEG: Paint = { scan: 'metal-flaking', tint: [.44, .165, .11], grime: .8, wet: .1 };
const FOOTING: Paint = { scan: 'concrete-stained', tint: [.95, .88, .78], grime: .8, wet: .15 };
const H = HUB - ROAD, FOOT = 3.2, HEAD = .8;
/** half the mast's width so high over the street */
export const halfAt = (y: number): number => FOOT + (HEAD - FOOT) * Math.min(1, Math.max(0, y / (H - 1)));

/** strokes of the numbers 0 to 9 on a field of 2 x 3 */
const STROKES: Record<string, readonly (readonly [number, number])[]> = { 0: [[0, 0], [2, 0], [2, 3], [0, 3], [0, 0]], 1: [[.4, 2.3], [1.2, 3], [1.2, 0]], 3: [[0, 3], [2, 3], [2, 0], [0, 0]], 5: [[2, 3], [0, 3], [0, 1.6], [2, 1.6], [2, 0], [0, 0]], 6: [[2, 3], [0, 3], [0, 0], [2, 0], [2, 1.6], [0, 1.6]] };
export function number(s: Shape, n: string, x: number, z0: number, y: number, size: number): void {
  const wide = 2 * size + .32, from = z0 - ((n.length - 1) * wide) / 2 - size;
  // (on both sides of the tail, and to be read from each)
  for (const side of [-1, 1]) [...n].forEach((c, i) => {
    const line = STROKES[c]!, at = (p: readonly [number, number]): V3 => { const w = from + i * wide + p[0] * size; return [x + side * .1, y + p[1] * size, side > 0 ? 2 * z0 - w : w]; };
    for (let k = 1; k < line.length; k++) s.tube([at(line[k - 1]!), at(line[k]!)], .13, BLACK, 5, true);
    if (c === '3') s.tube([at([.3, 1.6]), at([2, 1.6])], .13, BLACK, 5, true);
  });
}

/** The box the shaft ends in: riveted plates of worn green, a gauge and a hand wheel on the side that looks west, and stripes along its foot */
function housing(s: Shape): void {
  const PLATE: Paint = { scan: 'metal-green', tint: [.33, .66, .56], grime: .45, wet: .25 }, EDGE: Paint = { scan: 'metal-flaking', tint: [.3, .27, .2], grime: .8, wet: .1 }, FACE: Paint = { scan: 'plain', tint: [.62, .56, .43], grime: .35 };
  s.box([-.7, 0, -.6], [.7, 1.5, .6], PLATE, { bevel: .03 }); s.box([-.74, 1.44, -.64], [.74, 1.52, .64], PLATE, { bevel: .02 }); for (const x of [-.7, .7]) for (const z of [-.6, .6]) s.box([x - .035, 0, z - .035], [x + .035, 1.45, z + .035], EDGE, { bevel: .008 });
  for (const [half, out, side] of [[.7, .6, 0], [.6, .7, 90]] as const) for (const back of [0, 180]) s.at([0, 0, 0], side + back, () => {
    // (each face as one looks at it: +z towards him)
    const n = side ? 5 : 6; for (let i = 0; i < n; i++) for (const y of [.42, 1.36]) { const x = -half + .1 + (2 * half - .2) * i / (n - 1); s.tube([[x, y, out], [x, y, out + .012]], .013, EDGE, 6, true); } s.box([-.008, .36, out], [.008, 1.44, out + .006], EDGE);
    const w = .13; for (let i = 0, x = -half; x < half - .02; i++, x += w) { const c = Math.min(half, x + w), at = (u: number, y: number): V3 => [Math.max(-half, Math.min(half, u)), y, out + .007]; s.quad(at(x - .1, .05), at(c - .1, .05), at(c + .1, .3), at(x + .1, .3), i % 2 ? BLACK : { ...OCHRE, grime: .6 }); }
  });
  s.at([-.7, 0, 0], -90, () => {
    s.tube([[-.3, 1.1, 0], [-.3, 1.1, .07]], .19, IRON, 18, true); s.tube([[-.3, 1.1, .07], [-.3, 1.1, .075]], .16, FACE, 18, true); for (let i = 0; i < 7; i++) { const a = -2.1 + i * .7; s.tube([[-.3 + Math.sin(a) * .115, 1.1 + Math.cos(a) * .115, .078], [-.3 + Math.sin(a) * .145, 1.1 + Math.cos(a) * .145, .078]], .005, BLACK, 4); } s.tube([[-.27, .95, .082], [-.4, 1.05, .082]], .007, { scan: 'plain', tint: [.4, .03, .02] }, 4); s.tube([[-.3, .8, .03], [-.3, .66, .03], [-.3, .62, -.02]], .022, OCHRE, 6);
    const RIM: Paint = { scan: 'metal-flaking', tint: [1.1, .12, .08], grime: .4, wet: .2 }, r = .23; s.tube([[.27, .9, 0], [.27, .9, .13]], .03, IRON, 8, true); s.tube(Array.from({ length: 19 }, (_, i): V3 => [.27 + Math.cos(i / 18 * 2 * Math.PI) * r, .9 + Math.sin(i / 18 * 2 * Math.PI) * r, .12]), .022, RIM, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI + .3; s.tube([[.27, .9, .12], [.27 + Math.cos(a) * r, .9 + Math.sin(a) * r, .12]], .013, RIM, 5); } s.tube([[.27, .9, .1], [.27, .9, .15]], .05, RIM, 8, true);
  });
}
/** all of it that stands still. `deck`: engine five's, with the lift beside it */
export function mast(s: Shape, n: string, deck: boolean): void {
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const, at = (k: number, y: number): V3 => { const w = halfAt(y); return [legs[k % 4]![0] * w, y, legs[k % 4]![1] * w]; };
  for (let k = 0; k < 4; k++) { const a = at(k, .3), b = at(k, H - .8); s.sweep([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], [a, b], LEG, { closed: true, ends: true }); for (const e of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]] as const) s.tube([[a[0] + e[0], a[1], a[2] + e[1]], [b[0] + e[0], b[1], b[2] + e[1]]], .035, RED, 4); /* (a hand wider and higher than the city's own block, which goes down into the rock and is still drawn inside it) */ s.box([a[0] - 1.6, 0, a[2] - 1.6], [a[0] + 1.6, .365, a[2] + 1.6], FOOTING, { bevel: .04 }); s.box([a[0] - .85, .33, a[2] - .85], [a[0] + .85, .62, a[2] + .85], IRON, { bevel: .03 }); for (const e of [[-.65, -.65], [.65, -.65], [.65, .65], [-.65, .65]] as const) s.tube([[a[0] + e[0], .6, a[2] + e[1]], [a[0] + e[0], .74, a[2] + e[1]]], .07, IRON, 6, true); }
  const rows = [4.6, 9.2, 13.5, 17.4, 20.8, 23.4];
  rows.forEach((y, i) => { for (let k = 0; k < 4; k++) { s.tube([at(k, y), at(k + 1, y)], .13, RED, 6); if (i) { s.tube([at(k, rows[i - 1]!), at(k + 1, y)], .075, IRON, 5); s.tube([at(k + 1, rows[i - 1]!), at(k, y)], .075, IRON, 5); } } });
  // the head, its shaft, the tail with the number, and the red lamp
  s.box([-1.15, H - 1.05, BEFORE + .75], [1.15, H + 1.05, 2.1], RED, { bevel: .12 }); s.box([-.9, H + 1.05, -.9], [.9, H + 1.35, 1.6], IRON, { bevel: .05 }); s.tube([[0, H, 2], [0, H + .1, 6]], .2, RED, 8);
  s.box([-.09, H - 1.7, 5.4], [.09, H + 2.1, 10.2], OCHRE, { bevel: .02 }); for (const y of [H - 1.7, H + 2.1]) s.tube([[0, y, 5.3], [0, y, 10.3]], .11, RED, 6, true); number(s, n, 0, 7.8, H - .95, .78);
  s.tube([[0, H + 1.3, 0], [0, H + 2.5, 0]], .05, IRON, 6); s.tube([[0, H + 2.5, 0], [0, H + 2.85, 0]], .16, { scan: 'plain', tint: [1, .1, .05], glow: .9 }, 10, true); s.lamp({ at: [0, H + 2.7, 0], colour: [1, .16, .08], power: 60, reach: 14, kind: 'lamp' });
  // the shaft that brings its strength down, and the box from which the cable goes
  s.tube([[0, .6, 0], [0, H - 1, 0]], .14, IRON, 8); housing(s);
  if (!deck) return;
  const y = DECK.y - ROAD, { u0, u1, v0, v1 } = DECK; s.box([u0, y - .12, v0], [u1, y, v1], WOOD); for (const v of [v0 + .1, (v0 + v1) / 2, v1 - .1]) s.box([u0, y - .34, v - .07], [u1, y - .12, v + .07], IRON);
  const post = (u: number, v: number): void => s.tube([[u, y, v], [u, y + 1.1, v]], .035, OCHRE, 6), rail = (a: V2, b: V2): void => { for (const h of [.55, 1.1]) s.tube([[a[0], y + h, a[1]], [b[0], y + h, b[1]]], .03, OCHRE, 6); };
  for (const [a, b] of RAILS) { rail(a, b); post(...a); post(...b); }
  // the lift's two guides, up to the wheel over it, and the lip where one steps off
  for (const e of [-1, 1]) { const v = LIFT.v + e * (LIFT.half + .12), u = LIFT.u; s.tube([[u, 0, v], [u, y + 3.1, v]], .06, IRON, 6); for (const h of [4.6, 9.2]) s.tube([[u, h, v], [-halfAt(h), h, e * halfAt(h) * .9]], .05, IRON, 5); } s.tube([[LIFT.u, y + 3.1, LIFT.v - 1.1], [LIFT.u, y + 3.1, LIFT.v + 1.1]], .1, IRON, 8, true); s.tube([[LIFT.u, y + 3.1, LIFT.v], [0, y + 4.2, LIFT.v], [0, H - 1, .4]], .04, IRON, 5);
}
type V2 = readonly [number, number];
/** the deck's rails: open only where the lift stops */
export const RAILS: readonly (readonly [V2, V2])[] = [[[DECK.u0, DECK.v0], [DECK.u1, DECK.v0]], [[DECK.u1, DECK.v0], [DECK.u1, DECK.v1]], [[DECK.u1, DECK.v1], [DECK.u0, DECK.v1]], [[DECK.u0, DECK.v1], [DECK.u0, LIFT.v + LIFT.half + .15]], [[DECK.u0, LIFT.v - LIFT.half - .15], [DECK.u0, DECK.v0]]];

/** the wheel about its own middle, in the plane of x and y */
export function wheel(): Shape {
  const s = new Shape(), ring = (r: number, thick: number, by: Paint, z = 0): void => { const n = 40, line = Array.from({ length: n + 1 }, (_, i): V3 => [Math.cos(i / n * 2 * Math.PI) * r, Math.sin(i / n * 2 * Math.PI) * r, z]); s.tube(line, thick, by, 6); };
  ring(RADIUS, .2, RED); ring(RADIUS * .55, .1, IRON, .16);
  for (let i = 0; i < BLADES; i++) {
    const a = i * STEP + Math.PI / 2, c = Math.cos(a), d = Math.sin(a), at = (r: number, side: number, z: number): V3 => [c * r - d * side, d * r + c * side, z];
    s.tube([at(.5, 0, .1), at(RADIUS, 0, .06)], .085, IRON, 6);
    // a blade in five pieces of sheet iron, broad outside and turned a little less the further out; both its faces
    const n = 5, edge = (k: number, e: number): V3 => { const r = 1.9 + (RADIUS - 2.15) * k, w = .42 + .62 * k, lean = .62 - .3 * k; return at(r, e * w * Math.cos(lean), e * w * Math.sin(lean) + .02); };
    for (let k = 0; k < n; k++) { const p = [edge(k / n, -1), edge((k + 1) / n, -1), edge((k + 1) / n, 1), edge(k / n, 1)] as const, by = k === n - 1 ? RED : PALE; s.quad(p[0], p[1], p[2], p[3], by, { u0: i, v0: k }); s.quad(p[3], p[2], p[1], p[0], by, { u0: i, v0: k }); }
  }
  s.tube([[0, 0, -.55], [0, 0, .7]], .8, RED, 16, true); s.tube([[0, 0, -.85], [0, 0, -.5]], .42, OCHRE, 12, true); return s;
}
