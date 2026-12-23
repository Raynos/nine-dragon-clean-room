// The three homes of the climb, drawn in the bay's own frame (climb.ts has their shape). Each wall has two faces: the inner ones are always there, the outer ones go while he is
// inside, so that the lens looks in from over the gorge. Below: a family at supper. Middle: a woman who mends for the whole row. Top, out over the drop: a night worker's bed.
import { cloth } from './cloth';
import { hash2 } from '../../core/rng';
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import { type Face, HOMES, LADDER, RISE, shells, STANDS } from './climb';

type RGB = readonly [number, number, number];
const plain = (tint: RGB, more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0, grime: .35, ...more }), wood = (tint: RGB, more: Partial<Paint> = {}): Paint => ({ scan: 'wood-planks', tint, wet: 0, grime: .4, ...more });
const DARK: Paint = { scan: 'wood-dark', tint: [1.8, 1.4, 1.05], wet: 0, grime: .45 }, IRON: Paint = { scan: 'metal-flaking', tint: [.55, .5, .48], wet: 0, grime: .5 }, TIN: Paint = { scan: 'roof-tin', tint: [.95, .62, .48], wet: .5, grime: .5 };
/** what each home is papered or painted with inside: old newspaper yellow, sea green, faded rose; and its boards outside */
const INSIDE: readonly Paint[] = [{ scan: 'plaster-pink', tint: [1.9, 1.6, 1.1], wet: 0, grime: .3 }, { scan: 'plaster-teal', tint: [1.6, 1.85, 1.6], wet: 0, grime: .3 }, { scan: 'plaster-pink', tint: [1.8, 1.35, 1.25], wet: 0, grime: .3 }];
const OUTSIDE: readonly Paint[] = [wood([1.8, 1.3, .95], { wet: .2 }), wood([1.05, 1.5, 1.35], { wet: .2 }), { scan: 'metal-sheet', tint: [.8, .92, .95], wet: .5, grime: .6 }];
const FLOOR = wood([1.6, 1.25, .95]);
export const WARM: RGB = [1, .68, .38];

function panel(s: Shape, f: Face): void {
  const [x, X] = f.x, [y, Y] = f.y, [z, Z] = f.z, [i, j, k] = f.out, by = f.inner ? (j > 0 ? FLOOR : INSIDE[f.home]!) : j > 0 ? TIN : OUTSIDE[f.home]!, o = { u0: f.home * 3 + x + z, v0: y };
  if (i) s.quad(...(i > 0 ? [[x, y, Z], [x, y, z], [x, Y, z], [x, Y, Z]] : [[x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z]]) as [V3, V3, V3, V3], by, o);
  else if (j) s.quad(...(j > 0 ? [[x, y, Z], [X, y, Z], [X, y, z], [x, y, z]] : [[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]]) as [V3, V3, V3, V3], by, o);
  else s.quad(...(k > 0 ? [[x, y, z], [X, y, z], [X, Y, z], [x, Y, z]] : [[X, y, z], [x, y, z], [x, Y, z], [X, Y, z]]) as [V3, V3, V3, V3], by, o);
}
/** a made bed on boards: mattress, a blanket folded back, a pillow at the end by the rock */
function bed(s: Shape, x: number, X: number, y: number, z: number, Z: number, blanket: RGB, pillow: RGB = [.8, .76, .66]): void {
  s.box([x + .03, y, z + .03], [X - .03, y + .07, Z - .03], plain([.62, .56, .46]), { bevel: .03 }); s.box([x + .01, y + .05, z + .5], [X - .01, y + .11, Z - .01], plain(blanket), { bevel: .035 }); s.box([x + .02, y + .1, z + .42], [X - .02, y + .13, z + .66], plain([blanket[0] * 1.35, blanket[1] * 1.35, blanket[2] * 1.35]), { bevel: .015 });
  s.box([(x + X) / 2 - .22, y + .06, z + .06], [(x + X) / 2 + .22, y + .16, z + .34], plain(pillow), { bevel: .045 });
}
/** a bulb on its wire under the ceiling, with the light it throws */
function bulb(s: Shape, at: V3, up: number, power: number, reach = 4.2): void {
  s.tube([[at[0], at[1] + up, at[2]], [at[0] + .01, at[1] + .1, at[2]]], .006, plain([.06, .05, .05]), 4); s.tube([[at[0], at[1] + .1, at[2]], [at[0], at[1] + .04, at[2]]], .02, IRON, 6, true);
  s.box([at[0] - .035, at[1] - .04, at[2] - .035], [at[0] + .035, at[1] + .045, at[2] + .035], plain(WARM, { glow: .8 }), { bevel: .03 }); /* (its light sits lower than the bulb and further out: right under a ceiling it burns a hole into it) */ s.lamp({ at: [at[0], at[1] - .45, at[2] + .35], colour: WARM, power, reach, kind: 'lamp' });
}
const bowl = (s: Shape, x: number, y: number, z: number, tint: RGB = [.75, .8, .82], r = .06): void => { s.tube([[x, y, z], [x, y + .05, z]], r, plain(tint, { wet: .6, grime: .1 }), 10, true); s.tube([[x, y + .046, z], [x, y + .056, z]], r * .82, plain([.82, .76, .62]), 10, true); };
function tins(s: Shape, x: number, X: number, y: number, z: number, deep: number, seed: number): void {
  let at = x + .03; for (let i = 0; at < X - .08; i++) { const w = .06 + .08 * hash2(i, seed), h = .07 + .15 * hash2(i, seed + 1), t = hash2(i, seed + 2), tint: RGB = t < .25 ? [.55, .16, .1] : t < .5 ? [.18, .34, .4] : t < .75 ? [.66, .52, .26] : [.4, .46, .3];
    if (at + w > X - .02) break; s.box([at, y, z + .02], [at + w, y + h, z + .02 + Math.min(deep - .03, w * 1.1)], plain(tint, { wet: .3 }), { bevel: .012 }); at += w + .015 + .05 * hash2(i, seed + 3); }
}
/** a cupboard as high as the room, its upper doors open, bundles on it */
function cupboard(s: Shape, [x, X]: readonly [number, number], [y, Y]: readonly [number, number], [z, Z]: readonly [number, number], tint: RGB, seed: number): void {
  const by = wood(tint), top = Y - .42, mid = y + (top - y) * .52; s.box([x, y, z], [X, mid, Z], by, { bevel: .012 }); for (const a of [x, X - .03]) s.box([a, mid, z], [a + .03, top, Z], by); s.box([x, top - .03, z], [X, top, Z], by, { bevel: .01 }); s.box([x, mid, z], [X, top, z + .03], DARK);
  const half = (mid + top) / 2; s.box([x + .03, half, z], [X - .03, half + .02, Z - .02], by); tins(s, x + .04, X - .04, mid, Z - .24, .2, seed); tins(s, x + .04, X - .04, half + .02, Z - .24, .2, seed + 7);
  s.box([(x + X) / 2 - .008, y + .05, Z], [(x + X) / 2 + .008, mid - .03, Z + .006], DARK); for (const k of [-.05, .05]) s.box([(x + X) / 2 + k - .012, (y + mid) / 2, Z], [(x + X) / 2 + k + .012, (y + mid) / 2 + .09, Z + .02], IRON);
  s.box([x + .05, top, z + .08], [X - .35, top + .26, Z - .08], plain([.24, .3, .46]), { bevel: .07 }); s.box([X - .42, top, z + .12], [X - .06, top + .19, Z - .1], plain([.56, .24, .2]), { bevel: .06 });
}
/** pictures and slips of paper on a wall that looks to +z */
function papers(s: Shape, x: number, X: number, y: number, Y: number, z: number, n: number, seed: number): void {
  for (let i = 0; i < n; i++) { const w = .1 + .13 * hash2(i, seed), h = w * (1 + .5 * hash2(i, seed + 1)), a = x + (X - x - w) * hash2(i, seed + 2), b = y + (Y - y - h) * hash2(i, seed + 3), t = hash2(i, seed + 4); s.box([a, b, z], [a + w, b + h, z + .004 + i * .0006], plain(t < .3 ? [.62, .2, .12] : t < .6 ? [.72, .64, .46] : [.4, .5, .5])); }
}

/** everything that is always there: inner walls, floors and what stands in the homes */
export function insides(s: Shape): void {
  for (const f of shells().faces) if (f.inner) panel(s, f);
  // the edges of the walls where he looks along them, and frames round the hatches
  for (const { cuts } of HOMES) for (const c of cuts) if (c.y[1] - c.y[0] < .4) { const y = c.y[1] - .1, [x, X] = c.x, [z, Z] = c.z; for (const [a, b, d, e] of [[x - .05, x, z - .05, Z + .05], [X, X + .05, z - .05, Z + .05], [x, X, z - .05, z], [x, X, Z, Z + .05]] as const) s.box([a, y - .04, d], [b, y + .115, e], DARK, { bevel: .008 }); }
  const of = (home: number, what: string) => STANDS.find((q) => q.home === home && q.what === what)!;
  // 1: supper for three round a low table; a bed along the wall where the hatch is, a rice cooker that steams
  { const b = of(0, 'bunk'), t = of(0, 'table'); s.box([b.x[0], b.y[0], b.z[0]], [b.x[1], b.y[1] - .02, b.z[1]], FLOOR, { bevel: .015 }); for (const z of [b.z[0] + .06, b.z[1] - .1]) s.box([b.x[1] - .07, .08, z], [b.x[1] - .02, b.y[0], z + .05], DARK); s.box([b.x[0] + .02, b.y[1] - .02, b.z[0] + .02], [b.x[1] - .02, b.y[1] + .015, b.z[1] - .02], plain([.42, .2, .16]), { bevel: .015 });
    for (const [x, tint] of [[-1.3, [.3, .36, .3]], [-.95, [.5, .4, .22]]] as const) s.box([x, .08, 1.7], [x + .28, .36, 2.3], plain(tint), { bevel: .03 });
    cupboard(s, of(0, 'cupboard').x, of(0, 'cupboard').y, of(0, 'cupboard').z, [1.2, .9, .62], 11);
    s.box([t.x[0], t.y[1] - .04, t.z[0]], [t.x[1], t.y[1], t.z[1]], wood([1.3, .75, .5], { wet: .3 }), { bevel: .015 }); for (const x of [t.x[0] + .04, t.x[1] - .09]) for (const z of [t.z[0] + .04, t.z[1] - .09]) s.box([x, .08, z], [x + .05, t.y[1] - .04, z + .05], DARK);
    for (const [x, z] of [[.36, .86], [.84, .9], [.4, 1.25]] as const) bowl(s, x, t.y[1], z); bowl(s, .62, t.y[1], 1.04, [.5, .18, .12], .11); bowl(s, .82, t.y[1], 1.22, [.3, .42, .3], .08); for (const x of [.47, .49]) s.tube([[x, t.y[1] + .012, 1.12], [x + .02, t.y[1] + .012, 1.33]], .005, plain([.6, .2, .1]), 4);
    s.tube([[1.02, .08, 1.75], [1.02, .3, 1.75]], .13, plain([.78, .76, .7], { wet: .7, grime: .2 }), 14, true); s.tube([[1.02, .3, 1.75], [1.02, .34, 1.75]], .1, plain([.6, .16, .12]), 12, true);
    papers(s, -.2, 1.1, 1.1, 2.1, .64, 9, 21); s.box([.1, 1.95, .63], [1.1, 1.98, .83], FLOOR); tins(s, .1, 1.1, 1.98, .63, .18, 31); bulb(s, [.55, 1.95, 1.3], .58, 15, 5); }
  // 2: she mends for the whole row. Bolts of cloth, a machine on a table, thread; her bed under it all
  { const b = of(1, 'bunk'); s.box([b.x[0], b.y[0], b.z[0]], [b.x[1], b.y[1], b.z[1]], FLOOR, { bevel: .012 }); bed(s, b.x[0], b.x[0] + 1.42, b.y[1], b.z[0], b.z[1], [.2, .3, .42]);
    for (let i = 0; i < 6; i++) { const y = 3.72 + (i > 2 ? .2 : 0), x = .22 + (i % 3) * .42, t = ([[.6, .16, .14], [.16, .36, .4], [.66, .5, .2], [.4, .2, .4], [.24, .4, .24], [.7, .64, .54]] as const)[i]!; s.tube([[x, y, .75], [x + .4, y, .75]], .085, plain(t), 9, true); }
    s.box([.12, 3.6, .63], [1.5, 3.63, .9], FLOOR); s.box([.95, 3.38, 1.32], [1.5, 3.41, 1.75], wood([1.2, .8, .55]), { bevel: .01 }); for (const z of [1.36, 1.68]) s.box([1.44, 2.7, z], [1.49, 3.38, z + .05], DARK); s.box([.97, 2.7, 1.68], [1.02, 3.38, 1.73], DARK);
    s.box([1.05, 3.41, 1.44], [1.42, 3.46, 1.6], plain([.05, .05, .06], { wet: .7 }), { bevel: .012 }); s.box([1.33, 3.46, 1.47], [1.42, 3.68, 1.57], plain([.05, .05, .06], { wet: .7 }), { bevel: .02 }); s.box([1.06, 3.6, 1.48], [1.42, 3.68, 1.56], plain([.05, .05, .06], { wet: .7 }), { bevel: .02 }); s.tube([[1.43, 3.58, 1.52], [1.47, 3.58, 1.52]], .07, IRON, 12, true);
    papers(s, -1.35, -.05, 3.6, 4.7, .64, 8, 41); bulb(s, [.3, 4.55, 1.9], .57, 17, 5); s.tube([[-1.4, 4.85, 2.2], [1.5, 4.8, 2.2]], .005, IRON, 4); for (let i = 0; i < 5; i++) { const x = -1.2 + i * .33, t = ([[.7, .68, .62], [.22, .3, .44], [.6, .22, .2], [.7, .62, .4], [.3, .42, .36]] as const)[i]!; s.box([x, 4.25 - .12 * (i % 2), 2.19], [x + .26, 4.83, 2.205], plain(t), { bevel: .003 }); } }
  // 3: out over the gorge. A night worker's: a chest to climb on, a mattress on the floor, a clock, boots side by side
  { const c = of(2, 'chest'), k = of(2, 'cupboard'); s.box([c.x[0], c.y[0] + .05, c.z[0]], [c.x[1], c.y[1] - .14, c.z[1]], wood([.95, .62, .4]), { bevel: .02 }); s.box([c.x[0] - .02, c.y[1] - .13, c.z[0]], [c.x[1] + .02, c.y[1], c.z[1] + .02], wood([1.1, .72, .46]), { bevel: .03 });
    for (const z of [c.z[0] + .25, c.z[1] - .32]) s.box([c.x[1] - .01, c.y[0] + .1, z], [c.x[1] + .025, c.y[1] - .02, z + .07], IRON); s.box([c.x[1] + .005, c.y[1] - .24, (c.z[0] + c.z[1]) / 2 - .06], [c.x[1] + .035, c.y[1] - .08, (c.z[0] + c.z[1]) / 2 + .06], IRON, { bevel: .01 });
    cupboard(s, k.x, k.y, k.z, [.8, .92, .84], 51); bed(s, -.2, 1.5, 5.32, 3.2, 4.02, [.5, .3, .16]); s.box([1.2, 5.32, 5.5], [1.5, 5.78, 5.95], wood([1.2, .85, .6]), { bevel: .015 }); s.tube([[1.35, 5.86, 5.66], [1.35, 5.86, 5.73]], .075, plain([.66, .5, .16], { wet: .7 }), 12, true); s.box([1.29, 5.78, 5.66], [1.41, 5.8, 5.73], IRON);
    for (const x of [.25, .4]) { s.box([x, 5.32, 5.72], [x + .11, 5.4, 6], plain([.09, .07, .06], { wet: .4 }), { bevel: .03 }); s.box([x + .005, 5.38, 5.72], [x + .105, 5.58, 5.84], plain([.09, .07, .06], { wet: .4 }), { bevel: .03 }); }
    papers(s, .1, 1.45, 6, 7.1, 3.19, 7, 61); s.box([.9, 6.15, 3.19], [1.5, 6.18, 3.36], FLOOR); tins(s, .9, 1.5, 6.18, 3.19, .16, 71); bulb(s, [.75, 6.95, 4.75], .47, 26, 5.5); }
}
/** what is seen of them from the road and from over the gorge, and goes while he is inside: walls, tin roofs, a sill with pots, sockets of light in the doors */
export function outsides(s: Shape): void {
  for (const f of shells().faces) if (!f.inner) panel(s, f);
  for (const { box: b, cuts } of HOMES) { for (const x of b.x) for (const z of b.z) s.box([x - .04, b.y[0], z - .04], [x + .04, b.y[1], z + .04], DARK, { bevel: .01 }); for (const c of cuts) if (c.y[1] - c.y[0] > 1) { const Z = b.z[1]; for (const x of [c.x[0] - .06, c.x[1]]) s.box([x, c.y[0], Z - .02], [x + .06, c.y[1] + .06, Z + .05], DARK, { bevel: .01 }); s.box([c.x[0], c.y[1], Z - .02], [c.x[1], c.y[1] + .06, Z + .05], DARK); } }
  // the third hangs from the road over it by four irons, and has a window to the gorge with washing under it
  s.box([-1.3, 6.1, 6.2], [1.3, 6.15, 6.32], DARK); for (let i = 0; i < 4; i++) { const x = -1.1 + i * .62; s.tube([[x, 6.15, 6.27], [x, 6.29, 6.27]], .06, plain([.52, .26, .16]), 9, true); s.box([x - .09, 6.29, 6.19], [x + .09, 6.47, 6.35], plain([.12, .3, .12]), { bevel: .06 }); }
}
/** three lamps on the outside, one over each way in: they burn whether he is inside or not, and show from afar where one can climb */
export function doorLamps(s: Shape): void {
  for (const [x, y, z, power] of [[-.32, 2.3, 3.12, 20], [1.5, 4.72, 3.12, 16], [-.2, 7.2, 6.28, 18]] as const) {
    s.tube([[x, y + .16, z - .06], [x, y + .2, z + .2], [x, y + .12, z + .24]], .012, IRON, 5); s.tube([[x, y + .12, z + .24], [x, y, z + .24]], .1, IRON, 10); s.box([x - .04, y - .06, z + .2], [x + .04, y + .02, z + .28], plain(WARM, { glow: .9 }), { bevel: .03 });
    s.lamp({ at: [x, y - .25, z + .55], colour: WARM, power, reach: 6, kind: 'lamp' });
  }
  // and on a peg in the rock on either side, so that whoever comes sees what the homes stand against
  for (const x of [-2.45, 2.45]) { s.tube([[x, 2.95, .5], [x, 2.98, 1.35]], .014, IRON, 5); s.tube([[x, 2.98, 1.32], [x, 2.78, 1.32]], .006, IRON, 4); s.box([x - .07, 2.55, 1.25], [x + .07, 2.76, 1.39], plain(WARM, { glow: .6 }), { bevel: .03 }); s.lamp({ at: [x, 2.5, 1.75], colour: WARM, power: 17, reach: 6, kind: 'lamp' }); }
}
/** the balcony of the second home and the ladder on it */
export function balcony(s: Shape): void {
  const b = STANDS.find((q) => q.what === 'balcony')!, [x, X] = b.x, [z, Z] = b.z, y = b.y[1]; for (let i = 0; i < 11; i++) { const a = x + (X - x) * i / 11; s.box([a + .008, y - .05, z], [a + (X - x) / 11 - .008, y, Z + .03 * hash2(i, 5)], FLOOR, { shift: i }); } for (const q of [z + .15, Z - .25]) s.box([x, y - .15, q], [X, y - .05, q + .1], DARK);
  for (const [a, c] of [[x, x], [X, X]] as const) { s.tube([[a, y, z], [a, y + 1, z], [c, y + 1, Z], [c, y, Z]], .02, IRON, 6); s.tube([[a, y + .5, z], [c, y + .5, Z]], .014, IRON, 5); } s.tube([[x, y + 1, Z], [X, y + 1, Z]], .02, IRON, 6); s.tube([[x, y + .5, Z], [X, y + .5, Z]], .014, IRON, 5);
  // washing: over the outer rail, and on a line across the north end, where whoever comes along the road sees it against the sky
  const WASH: readonly RGB[] = [[.24, .21, .16], [.04, .085, .13], [.18, .035, .028], [.2, .17, .12], [.05, .1, .08]];
  WASH.forEach((tint, i) => cloth(s, { at: [x + .2 + i * (X - x - .4) / 5, y + 1.03, Z + .05], wide: .3 + .1 * hash2(i, 9), long: .42 + .16 * hash2(i, 11), tint, seed: 700 + i, folds: 2 }));
  for (const q of [z + .1, Z]) s.tube([[X, y, q], [X, y + 2.05, q]], .018, IRON, 6); s.tube([[X, y + 2, z + .1], [X, y + 1.95, (z + Z) / 2], [X, y + 2, Z]], .006, IRON, 4);
  s.at([X + .01, y + 1.955, Z - .1], 90, () => { const room = Z - z - .3; WASH.forEach((tint, i) => cloth(s, { at: [i * room / 5, .01, 0], wide: room / 5 - .06, long: .4 + .2 * hash2(i, 13), tint, seed: 720 + i, folds: 2 })); });
  const l = LADDER; for (const a of [-1, 1]) s.box([l.x + a * l.half - .03, l.y0, l.z - .1], [l.x + a * l.half + .03, l.y1 + .1, l.z - .03], DARK, { bevel: .008 }); for (let v = l.y0 + .28; v < l.y1; v += .28) s.tube([[l.x - l.half, v, l.z - .06], [l.x + l.half, v, l.z - .06]], .02, wood([1.4, 1.05, .75]), 7);
}
/** A curtain in an opening, its upper edge at 0: `wide` m and `long` m. It swings by itself, and opens before whoever goes through */
export function curtain(s: Shape, wide: number, long: number, tint: RGB, seed: number): void {
  const n = 14, at = (i: number, v: number): V3 => { const u = i / n, f = Math.sin(u * 19 + seed) * .035 * (.4 + v); return [u * wide, -v * long, f]; }, by = plain(tint), back = plain([tint[0] * .7, tint[1] * .7, tint[2] * .7]);
  s.tube([[-.05, .02, 0], [wide + .05, .02, 0]], .008, IRON, 5); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = at(i, (k + 1) / 4), b = at(i + 1, (k + 1) / 4), c = at(i + 1, k / 4), d = at(i, k / 4); s.quad(a, b, c, d, by); s.quad(b, a, d, c, back); }
}
export const RAIL_GAP = { x: [-1.75, -.1], y: RISE, z: 4.56 } as const;
