// The shapes of the ropemakers' street: all of it stands still, so that a worker can draw it (src/zone/city/shapes.ts).
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { streetShapes } from '../../look/street/look';
import { p, painted, plain, type RGB } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { bars, plates, rail, railings } from '../goodnight-bridge/deck';
import { handStops } from '../goodnight-bridge/hands';
import { backs } from '../goodnight-bridge/west';
import { DECK, MID } from '../goodnight-bridge/where';
import { cords } from '../west-market/dressing';
import { LEGS, PLAN, solidsOf } from './plan';
import { PUT } from './props';
import { deck, DERRICK, DRUMS, DRY, FROM, HEAD, HOMES, LEDGE, LEVELS, onSpan, RAILS, ROW, RUN, SPAN, STAIR, step, TERRACE, TO, WHEEL } from './where';

const PLANK: Paint = p('wood-planks', [.95, .7, .46], { grime: .65, wet: .3 }), OLD: Paint = p('wood-planks', [.62, .5, .38], { grime: .8, wet: .4 }), TEAL: Paint = p('wood-planks', [.3, .62, .55], { grime: .6, wet: .35 }), IRON = painted([.05, .13, .1], { wet: .5, grime: .6 }), STEEL: Paint = p('metal-flaking', [.42, .46, .44], { wet: .5, grime: .7 }), RUST: Paint = p('metal-flaking', [.62, .3, .16], { wet: .4, grime: .8 }), GRATE: Paint = p('metal-sheet', [.52, .54, .54], { wet: .6, grime: .75 }), NOSE: Paint = p('metal-flaking', [.78, .62, .2], { wet: .4, grime: .8 }), GRIP: Paint = p('wood-planks', [.95, .62, .38], { wet: .3, grime: .5 }), DARK = plain([.03, .03, .03]);
/** what they dye with: red for the show, saffron, blue-green, and rope as it grows */ const DYES: readonly RGB[] = [[.42, .045, .03], [.56, .27, .045], [.035, .25, .25], [.44, .34, .2]];
const rope = (i: number): Paint => plain(DYES[i % 4]!, { glow: .008, grime: .5, wet: .15 }), by = (id: string) => HOMES.find((h) => h.id === id)!;
/** walls that no neighbour covers */
function sides(b: Block): void {
  const wall = (id: string, east: boolean, from: number, seed: number): void => { const h = by(id), a = MID + h.side * h.from, c = MID + h.side * h.to, lo = Math.min(a, c), hi = Math.max(a, c), x = east ? h.x1 + .02 : h.x0 - .02; facade(b, { left: [x, east ? hi : lo], right: [x, east ? lo : hi], from, top: h.top, seed, reach: .3, bare: true }); };
  for (const [id, east, seed] of [['rope s1', true, 801], ['rope s4', false, 803], ['rope s6', true, 805], ['rope s8', false, 807], ['rope n1', true, 809], ['rope n7', false, 811]] as const) wall(id, east, DECK + .1, seed);
  // and over a lower neighbour
  for (const [id, east, over, seed] of [['rope s2', true, 's1', 813], ['rope s2', false, 's3', 815], ['rope s4', true, 's3', 817], ['rope s7', true, 's6', 819], ['rope s7', false, 's8', 821], ['rope n1', false, 'n2', 823], ['rope n3', true, 'n2', 825], ['rope n4', false, 'n5', 827], ['rope n7', true, 'n6', 829]] as const) wall(id, east, by(`rope ${over}`).top, seed);
}
/** The nine strands: from the great wheel's hooks up to the first bar, over all bars, and down to the sledge with its stones, which creeps along as they grow shorter */
function strands(b: Block): void {
  const s = b.walls, { xs, high, qs } = RUN, y = high - .1;
  for (const x of xs) { s.box(deck(x - .06, -3.3, high), deck(x + .06, 3.3, high + .12), OLD, { bevel: .012 }); for (const q of qs) s.tube([deck(x, q - .06, high), deck(x, q - .05, high - .16), deck(x, q + .05, high - .16), deck(x, q + .06, high)], .011, STEEL, 4); for (const e of [-1, 1]) s.tube([deck(x, e * 3.25, high - .62), deck(x, e * 2.6, high)], .03, IRON, 5); }
  qs.forEach((q, i) => {
    const line: V3[] = [], thick = i % 3 === 1 ? .026 : .016; xs.forEach((x, k) => { const next = xs[k + 1]; line.push(deck(x, q, y)); if (next !== undefined) for (const t of [.25, .5, .75]) line.push(deck(x + (next - x) * t, q, y - Math.sin(t * Math.PI) * (.1 + (i * 7 + k * 3) % 5 * .025))); });
    const a = i / 9 * Math.PI * 2; s.tube([...line, deck(WHEEL.x + .42, WHEEL.q + Math.cos(a) * .5, WHEEL.axle + Math.sin(a) * .5)], thick, rope(i), 5);
    s.tube([line[0]!, deck(TO - .75, 4.3 + (i - 4) * .1, .62)], thick, rope(i), 5);
  });
  // the sledge, beside the first part's gate house
  b.at(deck(TO - .75, 4.3), 0, () => { for (const e of [-.45, .45]) s.box([-.5, 0, e - .05], [.5, .12, e + .05], OLD, { bevel: .012 }); s.box([-.46, .12, -.5], [.46, .2, .5], PLANK, { bevel: .01 }); s.box([-.12, .2, -.5], [.04, .72, .5], OLD, { bevel: .012 }); for (const [x, z, h] of [[.25, -.28, .26], [.24, .1, .34], [.27, .36, .22]] as const) s.box([x - .15, .2, z - .15], [x + .15, .2 + h, z + .15], p('concrete-stained', [.6, .58, .54], { grime: .9 }), { bevel: .05 }); });
}
/** the great wheel on its two posts, a face to the street's length, with the plate of hooks that it turns */
function wheel(b: Block): void {
  const s = b.walls, { x, q, r, axle } = WHEEL, on = (a: number, k: number, dx: number): V3 => deck(x + dx, q + Math.cos(a) * k, axle + Math.sin(a) * k), ring = (k: number, dx: number, thick: number, paint: Paint): void => { s.tube(Array.from({ length: 29 }, (_, i) => on(i / 28 * Math.PI * 2, k, dx)), thick, paint, 6); };
  for (const dx of [-.11, .11]) ring(r, dx, .045, TEAL); ring(r + .02, 0, .02, rope(3)); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; for (const dx of [-.1, .1]) s.tube([on(a, .1, dx * .5), on(a, r, dx)], .03, i % 5 ? PLANK : TEAL, 5); }
  s.tube([deck(x - .34, q, axle), deck(x + .46, q, axle)], .06, STEEL, 10, true); for (const dx of [-.28, .28]) for (const e of [-1, 1]) s.tube([deck(x + dx, q + e * .72, 0), deck(x + dx, q, axle + .1)], .06, OLD, 6); for (const dx of [-.28, .28]) s.box(deck(x + dx - .07, q - .95, 0), deck(x + dx + .07, q + .95, .1), OLD, { bevel: .012 });
  s.tube([deck(x + .36, q, axle), deck(x + .42, q, axle)], .56, RUST, 20, true); s.tube([deck(x - .34, q, axle), deck(x - .4, q + .3, axle + .2), deck(x - .62, q + .3, axle + .2)], .025, STEEL, 6, true);
}
/** a drum of rope: two discs of planks, and between them so much rope as it is full */
function drum(s: Shape, r: number, half: number, dye: number): void {
  for (const e of [-1, 1]) { s.tube([[0, half + e * half - (e > 0 ? .06 : 0), 0], [0, half + e * half + (e > 0 ? 0 : .06), 0]], r, e > 0 ? PLANK : OLD, 18, true); s.tube([[0, half + e * half - (e > 0 ? .07 : 0), 0], [0, half + e * half + (e > 0 ? .012 : .07), 0]], r * .2, STEEL, 10, true); }
  const n = Math.max(4, Math.round((half * 2 - .12) / .075)); for (let i = 0; i < n; i++) s.tube([[0, .06 + (half * 2 - .12) * i / n, 0], [0, .06 + (half * 2 - .12) * (i + .92) / n, 0]], r * (.8 - (i % 2) * .025), rope(dye), 14);
}
/** dyed hanks on bars over the way, wet, one shade beside the next */
function hanks(b: Block): void {
  const s = b.walls, { xs, high } = DRY; xs.forEach((x, k) => { s.box(deck(x - .05, -3.3, high), deck(x + .05, 3.3, high + .1), OLD, { bevel: .012 });
    for (let i = 0; i < 13; i++) { const q = -2.7 + i * .45, long = 1 + ((i * 5 + k * 7) % 6) * .1, w = .1 + (i * 3 + k) % 3 * .025; for (const [dx, more] of [[-.03, 0], [.03, -.06]] as const) s.tube([deck(x + dx, q - w * .4, high + .11), deck(x + dx * 3, q - w, high - long * .5), deck(x + dx * 2, q - w * .55, high - long + .06 + more), deck(x + dx * 2, q + w * .55, high - long + .06 + more), deck(x + dx * 3, q + w, high - long * .5), deck(x + dx, q + w * .4, high + .11)], .032, rope(k + (i / 5 | 0)), 6); } });
  // the vats they come out of, before the dyer's house
  for (const [x, dye] of [[-150.2, 0], [-149.1, 1], [-148, 2]] as const) b.at(deck(x, -2.85), 0, () => { s.tube([[0, 0, 0], [0, .62, 0]], .4, OLD, 14); s.tube([[0, .1, 0], [0, .17, 0]], .415, STEEL, 14); s.tube([[0, .46, 0], [0, .53, 0]], .415, STEEL, 14); s.tube([[0, .5, 0], [0, .56, 0]], .385, plain([DYES[dye]![0] * .5, DYES[dye]![1] * .5, DYES[dye]![2] * .5], { wet: 1 }), 14, true); });
}
/** the stair: gratings on two beams, a yellow nose on each, a handrail that goes down with them, and the legs on the ledge */
function stair(b: Block): void {
  const s = b.walls;
  for (const low of [false, true]) {
    const [z0, z1] = low ? STAIR.lower : STAIR.upper, first = step(low, 0), last = step(low, STAIR.n - 1), a = low ? first.x0 : first.x1, z = low ? last.x1 : last.x0, ya = first.y + .18, yz = last.y - .18;
    for (let i = 0; i < STAIR.n; i++) { const { y, x0, x1 } = step(low, i); s.box([x0, y - .045, z0 + .1], [x1, y, z1 - .1], GRATE); const nose = low ? x1 : x0; s.box([nose - .03, y - .06, z0 + .1], [nose + .03, y + .004, z1 - .1], NOSE); }
    for (const e of [z0 + .06, z1 - .06]) { s.sweep([[-.05, -.16], [.05, -.16], [.05, .16], [-.05, .16]], [[a, ya - .14, e], [z, yz - .14, e]], RUST, { closed: true, ends: true });
      const at = (t: number, up: number): V3 => [a + (z - a) * t, ya + (yz - ya) * t + up, e]; s.tube([at(0, 1.05), at(1, 1.05)], .04, GRIP, 8, true); for (const up of [.35, .7]) s.tube([at(0, up), at(1, up)], .016, IRON, 5); for (let i = 0; i <= 8; i++) s.tube([at(i / 8, -.1), at(i / 8, 1.05)], .028, IRON, 6); }
  }
  // both landings: plates on a frame
  for (const [x0, x1, z0, z1, y] of [[HEAD.x0, HEAD.x1, HEAD.z0, HEAD.z1, DECK], [STAIR.end, STAIR.turn, STAIR.upper[0], STAIR.lower[1], STAIR.half]] as const) {
    const n = Math.round((z1 - z0) / 1.55); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, c = z0 + (z1 - z0) * (i + 1) / n; s.box([x0, y - .05, a + .01], [x1, y + .008, c - .01], GRATE, { bevel: .008 }); s.box([x0 + .05, y - .22, a - .05], [x1 - .05, y - .05, a + .05], RUST); } for (const x of [x0 + .05, x1 - .05]) s.box([x - .05, y - .26, z0], [x + .05, y - .05, z1], RUST);
  }
  LEVELS.forEach(({ from: [a, c], to: [d, e], y, out }, i) => { b.at([(a + d) / 2, y, (c + e) / 2], out, () => { rail(s, Math.hypot(d - a, e - c), 90 + i); }); });
  for (const [x, z, low, high] of LEGS) { s.box([x - .09, low, z - .09], [x + .09, high - .05, z + .09], RUST, { bevel: .015 }); s.box([x - .24, low, z - .24], [x + .24, low + .26, z + .24], p('concrete-stained', [.7, .68, .62], { grime: .9 }), { bevel: .03 }); }
  // braces between the legs at the turn
  const [n, m] = [LEGS[0]!, LEGS[1]!]; for (const [y0, y1] of [[LEDGE + .4, STAIR.half - .4], [STAIR.half - .4, LEDGE + .4]] as const) s.tube([[n[0], y0, n[1]], [m[0], y1, m[1]]], .035, RUST, 6);
  // light: over the head, at the turn, and over the foot under the upper landing
  const bulb = (x: number, y: number, z: number, power: number, reach: number): void => { s.tube([[x, y + .02, z], [x, y - .16, z]], .16, TEAL, 10); s.tube([[x, y - .12, z], [x, y - .2, z]], .06, plain([1, .8, .5], { glow: 1 }), 8, true); s.lamp({ at: [x, y - .35, z], colour: [1, .74, .42], power, reach, kind: 'lamp' }); };
  for (const [x, y, z, h] of [[HEAD.x0 + .12, DECK, STAIR.upper[1] + .02, 2.9], [STAIR.end + .12, STAIR.half, -66, 2.7]] as const) { s.tube([[x, y, z], [x, y + h, z], [x + .5, y + h + .15, z]], .045, IRON, 7, true); bulb(x + .5, y + h + .12, z, 75, 12); }
  bulb(-179.9, DECK - .3, -62.9, 60, 11);
}
/** The derrick: a mast and an arm out over the ledge; a bale hangs half-way down */
function derrick(b: Block): void {
  const s = b.walls, { x, q, high, out } = DERRICK, tip = deck(out, q, high - .5), low: V3 = [tip[0], LEDGE + 5.6, tip[2]];
  s.box(deck(x - .3, q - .3, 0), deck(x + .3, q + .3, .22), STEEL, { bevel: .03 }); s.tube([deck(x, q, .2), deck(x, q, high)], .12, OLD, 8, true); s.tube([deck(x, q, 1.5), tip], .08, PLANK, 7, true); s.tube([deck(x, q, high - .05), tip], .016, DARK, 4); s.tube([deck(x, q, high - .05), deck(-172.2, 9.6, .5)], .016, DARK, 4);
  s.tube([[tip[0], tip[1] - .06, tip[2] - .06], [tip[0], tip[1] - .06, tip[2] + .06]], .15, RUST, 12, true); s.tube([[tip[0], tip[1] - .2, tip[2]], low], .02, rope(3), 5); s.tube([[tip[0] + .15, tip[1] - .1, tip[2]], deck(x - .2, q, .95)], .02, rope(3), 5);
  s.tube([deck(x - .3, q, .95), deck(x + .3, q, .95)], .15, rope(3), 10, true); for (const e of [-.3, .3]) s.tube([deck(x + e, q, .95), deck(x + e * 1.1, q, .95)], .24, STEEL, 12, true);
  // the load: three coils in a sling
  for (const [dy, dye] of [[0, 0], [.24, 1], [.48, 2]] as const) { const n = 16; s.tube(Array.from({ length: n + 1 }, (_, i): V3 => [low[0] + Math.cos(i / n * Math.PI * 2) * .42, low[1] - .95 + dy, low[2] + Math.sin(i / n * Math.PI * 2) * .42]), .12, rope(dye), 7); } for (const [dx, dz] of [[.55, 0], [-.55, 0], [0, .55], [0, -.55]] as const) s.tube([low, [low[0] + dx, low[1] - .5, low[2] + dz], [low[0] + dx * .6, low[1] - 1.1, low[2] + dz * .6]], .014, DARK, 4);
}
/** The hanging bridge: boards on two ropes as thick as an arm, side ropes tied to them at every metre, a gate of posts at each end, and lanterns on the eastern rope */
function hanging(b: Block): void {
  const s = b.walls, { a, b: z, half } = SPAN, n = 58, { x0, x1, z0, z1 } = TERRACE;
  for (let x = x0, i = 0; x < x1 - .05; x += .25, i++) s.box([x + .01, ROW - .06, z0], [Math.min(x1, x + .24), ROW - (i % 3) * .003, z1], i % 4 ? PLANK : OLD, { bevel: .006 });
  for (let i = 0; i < n; i++) { const [x, y, at] = onSpan((i + .5) / n), k = (i * 7 % 5) * .02; s.box([x - half - .06 + k, y - .05, at - .108], [x + half + .08 - k, y - (i % 3) * .004, at + .108], i * 5 % 7 ? PLANK : OLD, { bevel: .008 }); }
  const line = (side: number, up: (t: number) => number, m = 14): V3[] => Array.from({ length: m + 1 }, (_, i) => onSpan(i / m, side, up(i / m)));
  for (const e of [-1, 1]) {
    s.tube(line(e * (half - .1), () => -.1), .055, rope(3), 7); s.tube(line(e * half, (t) => 1.05 + (2 * t - 1) ** 2 * .5), .03, rope(0), 7); s.tube(line(e * half, () => .52), .018, rope(2), 5);
    for (let i = 1; i < 14; i++) { const t = i / 14, top = 1.05 + (2 * t - 1) ** 2 * .5; s.tube([onSpan(t, e * (half - .06), -.08), onSpan(t, e * half, top)], .016, rope(3), 5); if (i % 2) s.tube([onSpan(t, e * half, top - .09), onSpan(t, e * half, top + .06)], .055, rope(1), 7, true); }
  }
  for (const [end, y, dz] of [[a, ROW, -.14], [z, DECK, .14]] as const) { for (const e of [-1, 1]) { s.tube([[end[0] + e * (half + .03), y - .4, end[2] + dz], [end[0] + e * (half + .03), y + 2.75, end[2] + dz]], .085, OLD, 8, true); for (const h of [1.5, 2.45]) s.tube([[end[0] + e * (half + .03), y + h, end[2] + dz], [end[0] + e * (half + .03), y + h + .16, end[2] + dz]], .105, rope(3), 8); } s.box([end[0] - half - .3, y + 2.6, end[2] + dz - .07], [end[0] + half + .3, y + 2.74, end[2] + dz + .07], TEAL, { bevel: .015 }); }
  cords(s)([a[0] + half, ROW + 2.55, a[2]], [z[0] + half, DECK + 2.55, z[2]], 5, .5, 5); cords(s)([a[0] - half, ROW + 2.55, a[2]], [x0 + .1, ROW + 2.5, z0 + .3], 2, .2, 1);
}
export function byHand(b: Block): void {
  const s = b.walls; bars(s, FROM, TO, []); railings(b, RAILS, []); backs(b, HOMES, 773); sides(b); strands(b); wheel(b); hanks(b); stair(b); derrick(b); hanging(b);
  for (const [x, q, r, half, dye, turn] of DRUMS) { if (turn === undefined) b.at(deck(x, q), 0, () => { drum(s, r, half, dye); }); else b.at(deck(x, q, r), turn, () => { onItsRim(s, r, half, dye); }); }
  // bulbs under the bars, and one over the bench
  const cord = cords(s); for (const [x, y] of [[-116.1, 3.5], [-130.1, 3.5], [-152.7, 4.0], [-159.5, 4.0], [-166.5, 4.6]] as const) cord([x, DECK + y + .9, MID + 3.1], [x - 1.4, DECK + y + .9, MID - 3.1], 4, .5, 2);
  cord([-138.9, DECK + 3.9, MID + 4.2], [-148.6, DECK + 3.9, MID + 5.4], 5, .5, 5); cord([-168.9, DECK + 4.2, MID + 4], [DERRICK.x, DECK + DERRICK.high - .1, MID + DERRICK.q], 4, .4, 4); cord([-168.9, DECK + 4.4, MID - 4], [HEAD.x0 + .3, DECK + 3, STAIR.upper[1]], 4, .5, 2);
}
/** a drum on its rim: the same, with its axle level */
function onItsRim(s: Shape, r: number, half: number, dye: number): void {
  for (const e of [-1, 1]) { s.tube([[0, 0, e * half], [0, 0, e * (half - .06)]], r, e > 0 ? PLANK : OLD, 18, true); s.tube([[0, 0, e * (half + .012)], [0, 0, e * (half - .07)]], r * .2, STEEL, 10, true); }
  const n = Math.max(4, Math.round((half * 2 - .12) / .075)); for (let i = 0; i < n; i++) s.tube([[0, 0, -half + .06 + (half * 2 - .12) * i / n], [0, 0, -half + .06 + (half * 2 - .12) * (i + .92) / n]], r * (.8 - (i % 2) * .025), rope(dye), 14);
}
export const shapes: Shapes = () => {
  const { look, lamps, prints, solids } = streetShapes(PLAN, byHand); plates(look.wet, FROM, TO);
  const put = handStops(PUT).map(({ at: [x, y, z], half: [hx, hy, hz], turn }) => ({ x, y: y + hy, z, hx, hy, hz, yaw: turn * Math.PI / 180 }));
  return { look, lamps, prints, solids: [...solids, ...put.filter((q) => q.hx * q.hz > .2 && q.hy > .2)], ground: { solids: [...solidsOf(), ...put.map(({ yaw, ...q }) => ({ ...q, tone: 'wall' as const, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }))] } };
};
