// The shapes of the wire bridge, for a worker (src/zone/city/shapes.ts): worn boards on two lattice girders, frames of pipe with a lamp in each, the ribs' cables on brackets along the cliff's side,
// struts down to the great truss, and the balcony where the wires are looked after.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import { painted } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { lampOver } from '../station-road/road';
import { CLIFF, DRUM, FRAMES, GORGE, HEAVY, HIGH, solids, TABLE, TALL } from './plan';
import { BAY, CORNER, CUT, D, HALF, LONG, on, START, TURN, Y } from './where';

export const PLAN: StreetPlan = { id: 'wire-bridge', seed: 611, bare: true, way: [{ at: on(2, 0), free: 2 }, { at: on(LONG - 2, 0), free: 2 }], fronts: [] };
const FRAME = painted([.24, .07, .04], { wet: .7, grime: .9 }), PLATE: Paint = { scan: 'metal-sheet', tint: [.9, .92, .88], metal: .25, wet: .55, grime: .7 }, RED = painted([.5, .09, .03], { wet: .5, grime: .7 }), YELLOW = painted([.62, .4, .04], { wet: .5, grime: .6 }), BOX = painted([.34, .35, .32], { wet: .5, grime: 1 });
const BOARDS: readonly Paint[] = ([[.62, .5, .38], [.54, .45, .36], [.68, .52, .36]] as const).map((tint) => ({ scan: 'wood-planks', tint: [...tint] as [number, number, number], wet: .6, grime: .8 }));
const WIRES = ([[.03, .03, .035], [.34, .05, .03], [.03, .03, .035], [.04, .13, .22], [.4, .26, .03]] as const).map((c) => painted([...c], { wet: .6, grime: .5 }));
const DEEP = 1.15;
/** a lattice girder from place to place under the deck: two booms and a zigzag */
function girder(s: Shape, at: (q: number) => V3, long: number): void {
  const low = (p: V3, d: number): V3 => [p[0], p[1] - d, p[2]]; for (const d of [.16, DEEP]) s.tube([low(at(0), d), low(at(long), d)], .06, FRAME, 6);
  const n = Math.max(2, Math.round(long / 1.15)); for (let i = 0; i < n; i++) s.tube([low(at(long * i / n), i % 2 ? .16 : DEEP), low(at(long * (i + 1) / n), i % 2 ? DEEP : .16)], .026, FRAME, 4);
}
/** a railing along a line: two pipes on posts, wire mesh hinted by three thin ones, and a board at the foot */
function railing(s: Shape, line: readonly (readonly [number, number])[]): void {
  line.slice(1).forEach(([bx, bz], i) => { const [ax, az] = line[i]!, long = Math.hypot(bx - ax, bz - az), at = (q: number, up: number): V3 => [ax + (bx - ax) * q, Y + up, az + (bz - az) * q];
    for (const [up, r] of [[HIGH, .035], [.62, .02], [.86, .012], [.38, .012], [.1, .03]] as const) s.tube([at(0, up), at(1, up)], r, up === HIGH ? YELLOW : FRAME, 6);
    const n = Math.max(1, Math.round(long / 1.9)); for (let k = 0; k <= n; k++) s.tube([at(k / n, -.2), at(k / n, HIGH)], .03, FRAME, 6); });
}
function deck(s: Shape): void {
  // the short piece, along z: boards across it up to the corner's cut, where a steel plate lies
  const z1 = CORNER[1] - CUT * HALF, n0 = Math.round((z1 - START) / .3); for (let i = 0; i < n0; i++) s.box([CORNER[0] - HALF, Y - .06, START + i * .3], [CORNER[0] + HALF, Y - (i * 7 % 3) * .004, START + i * .3 + .285], BOARDS[i * 5 % 3]!, { shift: i * .37 });
  s.at(on(0, 0), TURN, () => {
    for (let q = CUT * HALF, i = 0; q < LONG - .1; q += .3, i++) s.box([q, -.06, -HALF], [Math.min(LONG + .1, q + .285), -(i * 7 % 3) * .004, HALF], BOARDS[(i * 5 + (i >> 3)) % 3]!, { shift: i * .37 });
    for (let a = HALF, i = 0; a < BAY.out - .1; a += .3, i++) s.box([BAY.s0, -.06, a], [BAY.s1, -(i % 2) * .004, a + .285], BOARDS[i % 3]!, { shift: i * .7 });
    s.box([BAY.s0 - .05, -.3, HALF], [BAY.s0 + .07, -.06, BAY.out], FRAME); s.box([BAY.s1 - .07, -.3, HALF], [BAY.s1 + .05, -.06, BAY.out], FRAME); s.box([BAY.s0, -.3, BAY.out - .12], [BAY.s1, -.06, BAY.out], FRAME);
  });
  // (counted round so that it faces up)
  const [px, , pz] = on(CUT * HALF, HALF), a: V3 = [CORNER[0] - HALF, Y, z1], b: V3 = [CORNER[0] + HALF, Y, z1], c: V3 = [px, Y, pz], d: V3 = [CORNER[0] - HALF, Y, CORNER[1] + CUT * HALF];
  s.quad(d, c, b, a, PLATE, { normal: [0, 1, 0], uv: [d, c, b, a].map(([x, , z]) => [x, -z] as const) }); s.quad(a, b, c, d, PLATE);
}
function frames(s: Shape): void {
  FRAMES.forEach((q) => { const heavy = HEAVY.includes(q), r = heavy ? .085 : .05, a = HALF + .14;
    for (const side of [-a, a]) if (!(side > 0 && q > BAY.s0 && q < BAY.s1)) s.tube([on(q, side, -DEEP), on(q, side, TALL)], r, heavy ? RED : FRAME, 8); else { s.tube([on(q, BAY.out, -.3), on(q, BAY.out, TALL)], r, RED, 8); s.tube([on(q, BAY.out, -.3), on(q, HALF, -DEEP)], .06, FRAME, 6); }
    const far = q > BAY.s0 && q < BAY.s1 ? BAY.out : a; s.tube([on(q, -a, TALL), on(q, far, TALL)], r, heavy ? RED : FRAME, 8, true); s.tube([on(q, -a, -DEEP), on(q, a, -DEEP)], .05, FRAME, 6); });
  // two wires from frame to frame, with a little slack
  FRAMES.slice(1).forEach((q, i) => { const p = FRAMES[i]!; for (const [a, sag] of [[-.9, .28], [.7, .42]] as const) s.tube([0, .25, .5, .75, 1].map((t) => on(p + (q - p) * t, a, TALL + .06 - sag * 4 * t * (1 - t))), .014, WIRES[0]!, 4); });
}
/** what carries it: legs on the truss's two eastern beams, slanting ones to the end of the western one, rods up to the beam above that, and braces to the homes' needles at the corner */
function carried(s: Shape): void {
  for (const a of [-1, 1]) {
    s.tube([on(56.7, a * 1.2, -DEEP), on(56.7, a * 1.2, -6.2)], .1, RED, 8); s.tube([on(37.35, a * 1.1, -DEEP), on(37.35, a * .8, -7.4)], .1, RED, 8);
    s.tube([on(19, a * 1.4, -DEEP), [90, 205.2, -74 + a * .8]], .1, RED, 8); s.tube([on(19, a * (HALF + .14), TALL), on(19, a * (HALF + .14), 8.75)], .05, RED, 6);
  }
  s.tube([on(37.35, .2, -4.4), on(37.35, BAY.out - .3, -.3)], .07, RED, 7);
  for (const z of [-94, -88.6]) s.tube([[CORNER[0] + HALF, Y - DEEP, z], [75, 203.2, z > -90 ? -89 : -93.2]], .07, FRAME, 7); s.tube([[CORNER[0] - HALF, Y - .2, -88.6], [75, 203.2, -89]], .06, FRAME, 7);
}
/** the cables on their brackets, outside the railing on the cliff's side */
function cables(s: Shape): void {
  const line: V3[] = [[CORNER[0] + HALF + .22, Y, START - .1], ...[-94, -91, -88].map((z): V3 => [CORNER[0] + HALF + .22, Y, z]), ...Array.from({ length: 24 }, (_, i) => on(1.6 + i * 2.84, -HALF - .22))];
  line.forEach(([x, , z], i) => { if (i) { const out = i < 4 ? [.42, 0] as const : [D[1] * .42, -D[0] * .42] as const; s.tube([[x - out[0] * .6, Y - .02, z - out[1] * .6], [x + out[0] * .8, Y - .02, z + out[1] * .8]], .025, FRAME, 5); } });
  WIRES.forEach((paint, k) => { const off = -.1 + k * .1, points = line.flatMap(([x, , z], i): V3[] => { const o = i < 4 ? [off, 0] as const : [D[1] * off, -D[0] * off] as const, here: V3 = [x + o[0], Y + .05, z + o[1]], next = line[i + 1]; if (!next || i === 3) return [here]; return [here, [(x + next[0]) / 2 + o[0], Y - .03 - (k * 3 % 5) * .025, (z + next[2]) / 2 + o[1]]]; }); s.tube(points, k === 2 ? .05 : .036, paint, 6); });
}
function balcony(s: Shape): void {
  s.at(on(TABLE.s, TABLE.a), TURN, () => { const { long: w, deep: d, high: h } = TABLE;
    s.box([-w / 2, h - .05, -d], [w / 2, h, d], BOARDS[0]!); for (const x of [-w / 2 + .05, w / 2 - .05]) for (const z of [-d + .06, d - .06]) s.tube([[x, 0, z], [x, h - .05, z]], .024, FRAME, 5); s.box([-w / 2, .24, -d], [w / 2, .28, d], PLATE);
    // a meter case with its dials, a coil, a tin of clips; under it the tool box
    s.box([-.16, h, -.7], [.2, h + .34, -.2], BOX, { bevel: .02 }); for (const z of [-.58, -.33]) s.box([-.175, h + .16, z - .07], [-.16, h + .28, z + .07], YELLOW); s.tube(Array.from({ length: 13 }, (_, i): V3 => [Math.cos(i * Math.PI / 6) * .15, h + .04, .15 + Math.sin(i * Math.PI / 6) * .15]), .035, WIRES[1]!, 6); s.box([-.08, h, .52], [.1, h + .1, .7], RED, { bevel: .01 }); s.box([-.2, .28, .1], [.2, .52, .62], RED, { bevel: .02 });
  });
  // a drum of wire, lying on its rim
  s.at(on(DRUM.s, DRUM.a), TURN, () => { const { r, wide: w } = DRUM; for (const z of [-w / 2, w / 2 - .05]) s.tube([[0, r, z], [0, r, z + .05]], r, BOARDS[2]!, 18, true); s.tube([[0, r, -w / 2 + .05], [0, r, w / 2 - .05]], r * .74, WIRES[1]!, 16); for (const x of [-r * .8, r * .72]) s.box([x, 0, -w / 2], [x + .08, .1, w / 2], BOARDS[1]!); });
}
export const shapes: Shapes = () => {
  const s = new Shape(); deck(s); frames(s); carried(s); cables(s); balcony(s); for (const line of [GORGE, CLIFF]) railing(s, line);
  for (const a of [-HALF, HALF]) { girder(s, (q) => on(q, a), LONG); girder(s, (q) => [CORNER[0] + a, Y, START + q], CORNER[1] - START); }
  for (const q of FRAMES) lampOver(s, on(q, q > BAY.s0 && q < BAY.s1 ? 1.5 : 0), Y + TALL); lampOver(s, [CORNER[0], Y, -92], Y + TALL); s.tube([[CORNER[0] - HALF - .14, Y - DEEP, -92], [CORNER[0] - HALF - .14, Y + TALL, -92], [CORNER[0] + HALF + .14, Y + TALL, -92], [CORNER[0] + HALF + .14, Y - DEEP, -92]], .05, FRAME, 8);
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, () => {}); look.shapes['the wire bridge'] = s;
  return { look, prints, solids: more, lamps: [...lamps, ...s.lamps], ground: { solids: [...more.map((q) => ({ ...q, tone: 'wall' as const })), ...solids()] } };
};
