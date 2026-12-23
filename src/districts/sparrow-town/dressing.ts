// What stands and hangs in Sparrow Town's first street, by hand, in the street's own metres (steel.ts): x south along it, y up, z out to the drop.
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dyed, p, painted, plain, turned } from '../../look/things/make';
import { BACK, BAYS, CEILING, FLOOR, HALF, LONG, OUT, spot } from './where';
import { OPEN } from './way-down';
import { DARK, FIRE, IRON, PLANK, RED, ROPE, beam, hangs, planks, post, rod, tin } from './steel';

const TOP = CEILING - FLOOR, PIER: Paint = p('concrete-stained', [.82, .76, .7], { grime: .85, wet: .3 }), SLAB: Paint = p('concrete-dark', [.8, .76, .7], { grime: .8, wet: .1 }), MARK: Paint = p('plain', [.5, .1, .04], { wet: .3 });
/** the party walls, and how thick */
const WALLS = [[-.1, 1.05], [4, .69], [8.1, 1.05], [12.4, .69], [16.5, 1.05], [20.7, .69], [24.9, 1.05], [29.1, .69], [33.3, 1.05], [37.5, .69], [41.8, 1.05], [45.9, .69], [50.2, 1.05], [54.4, .69], [58.6, 1.05]] as const;
/** how far out the new steel stands before the rail, and its two levels */
export const GANTRY = { z: 6.4, low: .55, high: 6.2, from: 9.4, to: 55 } as const;
/** The supper beam: the first one across the drop, so that whoever arrives sees all seven on it from the front. They sit on its upper side, `every` m */
export const SUPPER = { x: 8.55, from: 3, every: .66, y: GANTRY.low, to: 7.5 } as const;
/** another one along the street, a step outside the rail, for two who want to look out */
export const LEDGE = { from: 12.6, to: 23.4, z: 3.45, y: .5 } as const;
/** the forge's plank, and the stand of the one who catches */
export const FORGE = { x: 31.4, z: 5, y: .5 } as const, CATCH = { x: 46.6, z: 5.2, y: 4.4 } as const;

/** the beam on trestles at the rail, whose rivets one taps (zone.ts, `rounds`) */
export const TRIED = { from: 27, to: 36, z: 2.04, y: .82, heads: 14 } as const;

/** the street's floor: worn plates and planks laid over the concrete, and the girder at its edge */
export function paving(s: Shape): void {
  s.at(spot(0, 0), OUT, () => {
    let i = 0; for (let x = .12; x < LONG - .5; i++) {
      const w = Math.min([1.9, 1.5, 2.4, 1.7][i % 4]!, LONG - .3 - x), wood = i % 5 === 3, k = .8 + (i * 29 % 11) / 28; for (const [a, b, off] of [[-HALF, .2, 0], [.2, HALF, .35]] as const) s.quad([x, .014, b], [x + w - .03, .014, b], [x + w - .03, .014, a], [x, .014, a], wood ? { ...PLANK, tint: [.7 * k, .58 * k, .44 * k], wet: .3 } : { scan: 'metal-sheet', tint: [.86 * k, .77 * k, .66 * k], wet: .45, grime: .6 }, { u0: x + off, v0: a });
      if (!wood) for (const [a, b, in_] of [[-HALF, -.55 + (i * 7 % 5) * .03, 1], [.9 - (i * 11 % 5) * .03, HALF, -1]] as const) {
        s.quad([x, .02, b], [x + w - .03, .02, b], [x + w - .03, .02, a], [x, .02, a], { scan: 'metal-sheet', tint: [.33 * k, .53 * k, .7 * k], wet: .4, grime: .6 }, { u0: x, v0: a });
        // where feet have worn it: chips along the edge towards the middle, the steel showing
        for (let c = 0; c < w * 5; c++) { const l = .06 + (c * 37 + i * 11) % 9 * .02, d = .03 + (c * 23 + i * 7) % 7 * .025, X = x + .02 + c / 5, z = in_ > 0 ? b : a; if (X + l < x + w - .03) s.quad(...([[X, 0], [X + l, .01], [X + l * .8, d], [X + l * .2, d * .8]].map(([u, v]): V3 => [u!, .023, z - in_ * v!]) as [V3, V3, V3, V3]), c % 3 ? { scan: 'metal-sheet', tint: [.86, .77, .66], wet: .45, grime: .6 } : { scan: 'metal-flaking', tint: [1, .5, .3], wet: .3, grime: .8 }, { normal: [0, 1, 0], u0: X }); }
      }
      x += w;
    }
    // where they go every day: soles and heels, dark on the bare steel
    for (let n = 0; n < 64; n++) { const X = 1 + n * .88, side = n % 2 ? 1 : -1, Z = .18 + side * .13 + Math.sin(n * 1.7) * .16, lean = Math.sin(n * 2.3) * .05, MARK_: Paint = { scan: 'metal-sheet', tint: [.4, .35, .3], wet: .3, grime: .9 }; for (const [a, b, w] of [[0, .16, .048], [.19, .26, .036]] as const) s.quad([X + a, .0245, Z + w + lean * a], [X + b, .0245, Z + w + lean * b], [X + b, .0245, Z - w + lean * b], [X + a, .0245, Z - w + lean * a], MARK_, { normal: [0, 1, 0], u0: X }); }
    for (let q = .4, n = 0; q < LONG - 2.4; q += 2.1, n++) s.quad([q, .026, 2.24], [q + 1.6 - n % 3 * .12, .026, 2.24], [q + 1.6 - n % 3 * .12, .026, 2.12], [q, .026, 2.12], painted([.72, .37, .047], { wet: .3, grime: .45 }), { u0: q });
    s.quad([0, .004, HALF], [LONG, .004, HALF], [LONG, .004, -HALF - .2], [0, .004, -HALF - .2], SLAB); for (const b of BAYS) s.quad([b.from - .1, .012, -HALF], [b.to + .1, .012, -HALF], [b.to + .1, .012, BACK - .1], [b.from - .1, .012, BACK - .1], { scan: 'concrete-stained', tint: [.6, .56, .52], wet: .35, grime: .9 });
  });
}
/** the ceiling with its joists, the party walls, and what holds the street */
function shell(s: Shape): void {
  s.box([0, TOP, BACK - .2], [LONG, TOP + .1, HALF], SLAB); s.box([0, -.8, HALF - .02], [LONG, .01, HALF], SLAB); s.box([0, TOP, HALF - .02], [LONG, TOP + .8, HALF], SLAB); s.box([0, -.8, -HALF], [LONG, -.79, HALF], SLAB, { skip: 'Y' });
  beam(s, [0, .02, HALF + .12], [LONG, .02, HALF + .12], .62, .2, IRON, .42); beam(s, [0, TOP - .02, HALF - .35], [LONG, TOP - .02, HALF - .35], .5, .22, IRON, .6);
  for (let x = 2.1; x < LONG; x += 2.8) beam(s, [x, TOP - .01, -HALF], [x, TOP - .01, HALF], .3, .16, IRON);
  WALLS.forEach(([x, w], i) => { const bay = x > 8 && x < 33.5, a = Math.max(0, x - w / 2), b = Math.min(LONG - .1, x + w / 2); s.box([a, 0, bay ? BACK - .3 : -3], [b, TOP, -HALF + .02], PIER, { bevel: .03 }); s.box([a - .03, 0, -HALF - .3], [b + .03, 1, -HALF + .05], DARK, { bevel: .015 }); if (i % 2 === 0) for (const y of [2.2, 5.4]) { s.box([a - .02, y, -HALF], [b + .02, y + .16, -HALF + .06], RED, { bevel: .008 }); } });
}
/** What the gang is building now: outriggers from the street above, two long beams on posts hung before the rail, and flat bars across */
function gantry(s: Shape): void {
  const { z, low, high, from, to } = GANTRY, up = TOP - .1;
  for (let x = from, n = 0; x <= to + .1; x += 7.6, n++) { beam(s, [x, up, HALF - .4], [x, up, z + .4], .42, .22, RED, .5); post(s, x, z, n % 2 ? high - .4 : low - .3, up - .4); if (n && n % 2 === 0) beam(s, [x, low, HALF + .1], [x, low, z], .3, .18, RED, .5); }
  beam(s, [from, high, z], [to - 7.6, high, z], .5, .26, RED, .45); beam(s, [from, low, z], [40, low, z], .5, .26, RED, .45); beam(s, [40, low, z], [43.4, low, z], .5, .26, RED);
  for (let x = from; x < to - 8; x += 7.6) { s.tube([[x, low, z], [x + 7.6, high - .5, z]], .022, RED, 5); s.tube([[x, high + .1, z], [x + 7.6, up - .5, z]], .022, RED, 5); }
  // a beam on its way up, on two ropes, and the ropes that wait
  beam(s, [48.2, 2.6, z - .3], [53.8, 3.1, z - .6], .42, .22, RED, .5); for (const x of [49.2, 52.8]) s.tube([[x, 2.8, z - .4], [51, up - .6, z - .1]], .016, ROPE, 5); s.tube([[51, up - .6, z - .1], [51, up, z - .1]], .03, ROPE, 6);
}
/** the beams on which they eat with their feet over the drop, and what they see by: two tins of coals on wires before the seven */
function supper(s: Shape): void {
  const { x: X, y: Y, to: END, from: first, every } = SUPPER, WORN: Paint = p('metal-flaking', [.95, .42, .28], { grime: .7, wet: .3 }); beam(s, [X, Y, HALF - .02], [X, Y, END], .45, .38, WORN, .36);
  for (const q of [4.95, END - .2]) for (const e of [-1, 1]) s.tube([[X + e * .2, Y - .44, q], [X + e * .2, Y + .02, q], [X, Y + 2.3, q], [X, TOP - .3, q]], .014, ROPE, 5); beam(s, [X, TOP - .3, HALF - .4], [X, TOP - .3, END + .3], .36, .2, RED, .5);
  // rivets out of the fire, heaped between them to warm the bowls: they light the faces from below
  for (const k of [0, 2, 3, 5]) { const q = first + (k + .5) * every; for (let i = 0; i < 9; i++) { const g = i * 2.4, d = .012 + i * .007, y = Y + (i < 6 ? .02 : .05); s.tube([[X + Math.cos(g) * d - .03, y, q + Math.sin(g) * d], [X + Math.cos(g) * d + .03, y + .012, q + Math.sin(g) * d]], .013, { scan: 'plain', tint: [1, .42 + i % 3 * .06, .08], glow: .95 }, 5, true); } }
  for (const k of [1, 4]) s.lamp({ at: [X - .35, Y + .35, first + (k + .5) * every], colour: FIRE, power: 11, reach: 3.2, kind: 'lamp' });
  const { from, to, z, y } = LEDGE; beam(s, [from, y, z], [to, y, z], .4, .3, RED, .4); for (const x of [from + .5, to - .5]) { beam(s, [x, y - .4, HALF], [x, y - .4, z + .5], .26, .16, IRON); rod(s, x, z + .3, y - .4, TOP - .1); }
  // what stands between them: tins to see by, a pot, a stack of bowls
  for (const [x, w] of [[from + 1.9, 10], [18.6, 13], [to - 1.6, 10]] as const) tin(s, [x, y, z], w);
}
/** the two planks before the rail between which the rivets fly: always over the drop and never over the street */
function line(s: Shape): void {
  for (const { x, y, z } of [FORGE, CATCH]) {
    planks(s, x, y, z, 2.8, 1.7); for (const e of [-1, 1]) { beam(s, [x + e * 1.1, y - .05, z - 1], [x + e * 1.1, y - .05, z + 1], .16, .12, IRON); for (const k of [-.86, .92]) rod(s, x + e * 1.1, z + k, y - .1, TOP - .1, .014, ROPE); }
    for (const h of [.55, 1.02]) s.tube([[x - 1.1, y + h, z + .9], [x + 1.1, y + h, z + .9]], .011, ROPE, 4);
  }
  s.lamp({ at: [FORGE.x - .1, FORGE.y + 1.2, FORGE.z - .25], colour: FIRE, power: 100, reach: 13, kind: 'lamp' }); tin(s, [CATCH.x - .9, CATCH.y, CATCH.z + .5], 20);
}
/** The trader's front, before the two pillars of his bay: an awning in red and cream stretched over a bar on two iron arms, its hem hanging; under it a line
 *  with yellow work gloves, and a lamp over the kegs */
function tradersFront(s: Shape, from: number, to: number): void {
  const wall = -HALF + .06, front = -.98, up = 3.5, low = 2.86, n = 14, w = (to - from) / n, cloth = (i: number, k = 1): Paint => plain(i % 2 ? [.68 * k, .58 * k, .41 * k] : [.4 * k, .045 * k, .025 * k], { wet: .1, grime: .55 });
  const y = (k: number): number => up + (low - up) * k - Math.sin(k * Math.PI) * .07, z = (k: number): number => wall + (front - wall) * k;
  for (let i = 0; i < n; i++) {
    const a = from + i * w, b = a + w; for (let j = 0; j < 5; j++) { const k = j / 5, q = (j + 1) / 5; s.quad([a, y(q), z(q)], [b, y(q), z(q)], [b, y(k), z(k)], [a, y(k), z(k)], cloth(i), { u0: a, v0: j * .3 }); s.quad([b, y(q) - .012, z(q)], [a, y(q) - .012, z(q)], [a, y(k) - .012, z(k)], [b, y(k) - .012, z(k)], cloth(i, .5), { u0: a, v0: j * .3 }); }
    // the hem: each stripe a tongue of its own
    const m = (a + b) / 2, h = .27 + (i * 7 % 5) * .008; for (const [e, d] of [[1, .012], [-1, 0]] as const) { const p0: V3 = [a, low, front + d], p1: V3 = [b, low, front + d], p2: V3 = [b - .015, low - h * .72, front + d + .02], p3: V3 = [a + .015, low - h * .72, front + d + .02], p4: V3 = [m, low - h, front + d + .025], P = cloth(i, e > 0 ? .95 : .55); if (e > 0) { s.quad(p3, p2, p1, p0, P, { u0: a }); s.quad(p4, p4, p2, p3, P, { u0: a, normal: [0, 0, 1] }); } else { s.quad(p2, p3, p0, p1, P, { u0: a }); s.quad(p4, p4, p3, p2, P, { u0: a, normal: [0, 0, -1] }); } }
  }
  s.tube([[from - .06, low - .02, front - .02], [to + .06, low - .02, front - .02]], .024, IRON, 7, true); s.tube([[from - .04, up - .02, wall], [to + .04, up - .02, wall]], .022, IRON, 6, true);
  for (const x of [from + .03, to - .03]) { s.tube([[x, low - .03, front - .02], [x, up - .04, wall]], .018, IRON, 6); s.tube([[x, low - .03, front - .02], [x, 2.35, wall]], .016, IRON, 6); }
  // the gloves, each on its peg of wire
  const line = 2.32, at = -2.42, HIDE = plain([.56, .31, .07], { grime: .5, wet: .1 }); s.tube([[from + .35, line, at], [from + 1.1, line - .03, at], [from + 1.95, line, at]], .006, ROPE, 4);
  for (let i = 0; i < 6; i++) { const x = from + .48 + i * .26, d = i % 2 ? -1 : 1; s.tube([[x, line, at], [x, line - .13, at]], .042, HIDE, 8, true); s.box([x - .05, line - .24, at - .02], [x + .05, line - .11, at + .02], HIDE, { bevel: .016 }); for (let k = 0; k < 4; k++) s.tube([[x - .038 + k * .025, line - .22, at], [x - .042 + k * .028, line - .31 - (k === 1 || k === 2 ? .025 : 0), at + .012]], .0125, HIDE, 6, true); s.tube([[x + d * .04, line - .16, at], [x + d * .085, line - .23, at + .01]], .014, HIDE, 6, true); }
  hangs(s, 11.3, 2.42, -1.45, low + .1, 38);
}
/** a cage of angle iron on two cables, out before the houses across the drop: the crane's load, rivets just out of the fire */
function load(s: Shape): void {
  const [x, y, z] = [11.6, .95, 10.3], w = .5, d = .8, h = .95, jib = TOP - .7; beam(s, [x, jib, HALF + .2], [x, jib, z + 1.3], .4, .22, RED, .5);
  planks(s, x, y, z, w * 2, d * 2); for (const a of [-w, w]) for (const c of [-d, d]) s.box([x + a - .03, y - .04, z + c - .03], [x + a + .03, y + h, z + c + .03], RED);
  for (const u of [.06, h * .5, h]) { for (const a of [-w, w]) s.box([x + a - .025, y + u - .035, z - d], [x + a + .025, y + u + .035, z + d], RED); for (const c of [-d, d]) s.box([x - w, y + u - .035, z + c - .025], [x + w, y + u + .035, z + c + .025], RED); }
  for (const a of [-w, w]) for (const c of [-1, 1]) s.tube([[x + a, y + .06, z + c * d], [x + a, y + h * .5, z]], .014, RED, 5);
  for (const c of [-d, d]) { for (const a of [-w, w]) s.tube([[x + a, y + h, z + c], [x, y + h + .75, z + c * .85]], .014, ROPE, 5); s.tube([[x, y + h + .75, z + c * .85], [x, jib - .2, z + c * .7]], .018, DARK, 6); }
  // two pans of coals, and the rivets standing in them
  for (const c of [-.38, .36]) { turned(s, [x, y + .02, z + c], [[.16, 0], [.27, .16], [.28, .2], [.25, .2], [.2, .14]], DARK, 14); turned(s, [x, y + .15, z + c], [[.24, 0], [.14, .04], [0, .06]], { scan: 'plain', tint: [1, .24, .03], glow: .8 }, 12); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .04 + i * .018, X = x + Math.cos(a) * q, Z = z + c + Math.sin(a) * q; s.tube([[X, y + .16, Z], [X + .01, y + .27 + i % 3 * .015, Z]], .016, { scan: 'plain', tint: [1, .5, .08], glow: .95 }, 6, true); s.tube([[X + .01, y + .27 + i % 3 * .015, Z], [X + .01, y + .295 + i % 3 * .015, Z]], .03, { scan: 'plain', tint: [1, .5, .08], glow: .95 }, 7, true); } }
  s.lamp({ at: [x - .2, y + .62, z], colour: FIRE, power: 34, reach: 8, kind: 'lamp' });
}
/** The house across the drop, a plain one of the city's (its north wall at x 27, the one towards the street at z 14.95): what people live with, hung on
 *  it: drainpipes, fan boxes, washing. And a little of the evening's violet on its walls */
function across(b: Block): void {
  const s = b.walls, N = 26.98, W = 14.88, PIPE = p('metal-flaking', [.62, .5, .46], { grime: .8, wet: .3 });
  const pipe = (at: (y: number, o: number) => V3, low: number, high: number): void => { s.tube([at(high, -.12), at(high - .12, .1), at(low + .3, .1), at(low, .32)], .06, PIPE, 7, true); for (let y = low + 1.2; y < high; y += 2.6) s.tube([at(y, .1), at(y + .07, .1)], .085, DARK, 7, true); };
  for (const [z, low, high] of [[15.5, -11, 12], [19.35, -8, 9], [23.7, -11, 11]] as const) pipe((y, o) => [N - o, y, z], low, high); pipe((y, o) => [31.9, y, W - o], -10, 12);
  // a fan box: its case, the ring round the fan, the blades behind it, two brackets
  const fan = (x: number, y: number, z: number, turn: number): void => { s.at([x, y, z], turn, () => { s.box([-.4, 0, -.05], [.4, .54, .34], p('metal-sheet', [.95, .93, .86], { grime: .85, wet: .2 }), { bevel: .02 }); s.tube(Array.from({ length: 15 }, (_, j): V3 => [-.1 + Math.cos(j / 7 * Math.PI) * .2, .27 + Math.sin(j / 7 * Math.PI) * .2, .35]), .014, DARK, 5); for (let k = 0; k < 4; k++) s.box([-.28, .15 + k * .08, .345], [.08, .162 + k * .08, .355], DARK); s.box([.18, .1, .335], [.33, .44, .35], DARK); for (const e of [-.3, .3]) s.box([e - .02, -.2, -.05], [e + .02, 0, .3], IRON); }); };
  for (const [z, y] of [[16.4, 4.4], [16.4, -1.9], [20.3, 1.2], [20.3, -5.1]] as const) fan(N - .02, y, z, -90); for (const [x, y] of [[28.1, 2.6], [33, -.6]] as const) fan(x, y, W - .02, 180);
  b.draw('washing', [N - .1, 3.6, 18], -90, { seed: 61, wide: 2.8 }); b.draw('washing', [N - .1, -2.6, 21.6], -90, { seed: 64, wide: 3 }); b.draw('washing', [30, 5.2, W - .1], 180, { seed: 67, wide: 2.6 });
  s.lamp({ at: [21, 3.5, 17.5], colour: [.66, .56, .86], power: 70, reach: 15, kind: 'lamp' });
}
/** the six bays: rope and bolts, soup, the spare forge, plates and kegs, hammocks, the table under its shade */
function bays(b: Block): void {
  const s = b.walls, mid = (i: number): number => (BAYS[i]!.from + BAYS[i]!.to) / 2, shelf = (i: number, y: number, deep = .45): void => { const { from, to } = BAYS[i]!; s.box([from + .05, y, BACK + .1], [to - .05, y + .04, BACK + .1 + deep], PLANK, { bevel: .006 }); };
  // a low roof of tin over each bay's back half keeps the drip off, at another height each
  BAYS.forEach(({ from, to }, i) => { const y = 2.9 + (i * 7 % 4) * .22; s.quad([from, y - .35, -HALF - .5], [to, y - .35, -HALF - .5], [to, y, BACK], [from, y, BACK], p('roof-tin', [.7, .62, .55], { grime: .9 })); s.quad([to, y - .36, -HALF - .5], [from, y - .36, -HALF - .5], [from, y - .01, BACK], [to, y - .01, BACK], p('roof-tin', [.4, .36, .33], { grime: .9 })); s.box([from, y - .47, -HALF - .56], [to, y - .33, -HALF - .48], PLANK); });
  for (const y of [1, 1.55, 2.1]) shelf(0, y); for (let i = 0; i < 6; i++) for (const y of [1.04, 1.59]) { const x = BAYS[0]!.from + .35 + i * .48; s.box([x - .14, y, BACK + .16], [x + .14, y + .2 + (i % 3) * .06, BACK + .48], i % 2 ? DARK : { ...PLANK, tint: [.6, .4, .28] }, { bevel: .015 }); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) s.tube(Array.from({ length: 13 }, (_, j): V3 => [BAYS[0]!.from + .5 + i * .7 + Math.cos(j / 6 * Math.PI) * (.2 - k * .02), 2.4 + Math.sin(j / 6 * Math.PI) * (.24 - k * .02), BACK + .24 + k * .05]), .024, ROPE, 5);
  tradersFront(s, 8.45, 12.05);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) s.tube(Array.from({ length: 17 }, (_, j): V3 => [12.02 - (k % 3) * .055, 1.72 - k * .012 + Math.sin(j / 8 * Math.PI) * (.31 - k * .022), -2.98 - i * .72 + Math.cos(j / 8 * Math.PI) * (.27 - k * .018)]), .032, ROPE, 6);
  tin(s, [mid(0) + 1.1, 1.02, BACK + .9], 26); tin(s, [mid(1) - .9, 1.02, -HALF - 1.4], 22);
  s.lamp({ at: [mid(2) + .3, 1.1, -HALF - 1.1], colour: FIRE, power: 80, reach: 13, kind: 'lamp' }); shelf(2, 1.5);
  for (let i = 0; i < 7; i++) s.box([BAYS[3]!.from + .2 + i * .07, .02, BACK + .15 + i * .05], [BAYS[3]!.from + 1.7 + i * .05, 1.9 - i * .12, BACK + .17 + i * .05], i % 2 ? RED : IRON, { bevel: .004 }); beam(s, [mid(3) - 1.4, .3, -HALF - .9], [mid(3) + 1.4, .3, -HALF - .9], .3, .2, RED, .3); tin(s, [mid(3) + .9, .3, -HALF - .9], 14);
  tin(s, [mid(4) + 1.2, .0, -HALF - .5], 12);
}
/** a finished beam laid out to be tried: on three trestles, a tin at each end */
function tried(s: Shape): void {
  const { from, to, z, y } = TRIED; beam(s, [from - .35, y, z], [to + .35, y, z], .3, .22, RED);
  for (const x of [from + .5, (from + to) / 2, to - .5]) { s.box([x - .06, y - .37, z - .24], [x + .06, y - .3, z + .24], PLANK, { bevel: .008 }); for (const k of [-1, 1]) for (const e of [-.2, .2]) s.tube([[x, y - .34, z + k * .16], [x + e, 0, z + k * .24]], .022, PLANK, 5); }
  for (const x of [from - .25, to + .25]) tin(s, [x, y, z], 14);
}
/** where the street ends: a wall of old plates, chalked with the number of the next beam */
function ends(s: Shape): void {
  for (let i = 0; i < 4; i++) s.box([LONG - .52 + (i % 2) * .03, 0, -HALF - .1 + i * 1.28], [LONG - .44 + (i % 2) * .03, 3.2 - (i % 3) * .35, -HALF + 1.14 + i * 1.28], i % 2 ? IRON : RED, { bevel: .01 }); for (const y of [.4, 2.3]) beam(s, [LONG - .56, y, -HALF], [LONG - .56, y, HALF], .16, .1, IRON); s.box([LONG - .56, 1.3, -.2], [LONG - .54, 1.36, .5], MARK); s.box([LONG - .56, 1.5, -.1], [LONG - .54, 1.56, .4], MARK);
  // the strip crew's own lamp burns white and cold (the lamp itself: props.ts)
  s.lamp({ at: [50.1, 1.97, -1.65], colour: [.72, .86, 1], power: 70, reach: 12, kind: 'lamp' });
  // at the north end the ledge has a rail beside the steps
  for (const y of [.55, 1.05]) s.tube([[.12, y, -HALF], [.12, y, .55]], .025, IRON, 6); for (const z of [-HALF + .1, -1, .55]) s.tube([[.12, 0, z], [.12, 1.05, z]], .025, IRON, 6);
}
/** everything, into the street kit's block. The lamps under the ceiling burn only while the plan is not `dead`: so does the block for `lamps` */
export const byHand = (dark: boolean) => (b: Block): void => {
  const s = b.walls; b.at(spot(0, 0), OUT, () => {
    shell(s); gantry(s); load(s); supper(s); line(s); across(b); bays(b); tried(s); ends(s);
    s.dead = dark; for (const x of [5.4, 14.4, 25, 34.8, 44.4, 53.2]) hangs(s, x, 4.6, .3, TOP - .3); s.dead = false;
    b.draw('washing', [36, 5.4, -HALF - .1], 0, { seed: 41, wide: 2.6 }); b.draw('washing', [52.6, 5.6, -HALF - .1], 0, { seed: 44, wide: 2.4 }); b.draw('line', [3, 7.6, -HALF], 0, { seed: 47, to: [6.6, 7.8, HALF - .4] });
  });
};
/** What stops feet, in the street's metres: middle, height of its foot, half sizes */
export const STOPS: readonly (readonly [x: number, y: number, z: number, hx: number, hy: number, hz: number])[] = [
  ...WALLS.map(([x, w]) => [x, 0, x > 8 && x < 33.5 ? (BACK - HALF) / 2 : -2.8, w / 2, 3, x > 8 && x < 33.5 ? (HALF + BACK) / -2 : .3] as const),
  ...BAYS.map((b) => [(b.from + b.to) / 2, 0, BACK - .1, 1.75, 3, .12] as const), /* the rail, open where the steel stair goes down */ ...[[-.1, OPEN.from], [OPEN.to, LONG + .5]].map(([a, b]) => [(a! + b!) / 2, 0, HALF - .08, (b! - a!) / 2, .56, .05] as const), [LONG - .45, 0, 0, .1, 1.6, 2.7], [.1, 0, -1, .06, .53, 1.6], [(TRIED.from + TRIED.to) / 2, 0, TRIED.z, (TRIED.to - TRIED.from) / 2 + .35, .41, .13],
  [(BAYS[3]!.from + BAYS[3]!.to) / 2, 0, -HALF - .9, 1.45, .16, .14],
  // the beams beyond the rail, as wide as they are drawn: the one two sit on, its brackets, and the supper's
  [(LEDGE.from + LEDGE.to) / 2, LEDGE.y - .4, LEDGE.z, (LEDGE.to - LEDGE.from) / 2, .2, .15], ...[LEDGE.from + .5, LEDGE.to - .5].map((x) => [x, LEDGE.y - .66, (HALF + LEDGE.z + .5) / 2, .1, .13, (LEDGE.z + .5 - HALF) / 2] as const),
  [SUPPER.x, SUPPER.y - .45, (HALF + SUPPER.to) / 2, .19, .225, (SUPPER.to - HALF) / 2],
];
