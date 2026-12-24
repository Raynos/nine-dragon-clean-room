// What is drawn and what is solid of the Hanging Galleries, for the shapes' worker (src/zone/city/shapes.ts): planks on red iron, railings, stairs, open rooms at the storeys' ends, curtains hung out
// to be looked over. The tower's wall and its windows stay the New Tower's own (../new-tower).
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import { PARTS } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import { bodies, drawn } from '../../zone/city/roof-shapes';
import { KINDS, thing, type RoofRow } from '../../zone/city/roofs';
import type { Shapes } from '../../zone/city/shapes';
import { ROOM } from '../mill-roofs/plan';
import { rail, railSolidUp, room } from '../mill-roofs/shapes';
import { yardLamp } from '../station-road/along';
import { CRANE, CURTAINS, EDGE, FIRST, FLIGHTS, FLOORS, GOODS, LAMPS, LAND, LAST, NEST, OUT, POLES, ROOMS, SLICES, THICK, THINGS, UP, WIDE, block, deck, half, on, planks, rails, slope, stoodFurniture, walk, type Deck } from './plan';

const BOARD: Paint = { scan: 'wood-planks', tint: [1.9, 1.6, 1.3], wet: .25, grime: .45 }, OLD: Paint = { scan: 'wood-dark', tint: [1.7, 1.35, 1.1], wet: .3, grime: .6 }, RED: Paint = { scan: 'metal-flaking', tint: [1.9, .34, .18], wet: .5, grime: .45 }, IRON: Paint = { scan: 'metal-flaking', tint: [.9, .85, .85], wet: .4, grime: .7 };
const WARM = [1, .62, .3] as const, CLOTH: readonly V3[] = [[.62, .1, .07], [.75, .42, .08], [.07, .3, .3], [.5, .46, .36], [.3, .09, .24]];
export const ROWS: readonly RoofRow[] = THINGS.map(([kind, k, n, x, z, turn, no]) => { const d = deck(k, n), p = on(d, x, z), i = KINDS.findIndex((q) => q.name === kind); return [i, p[0], p[1], p[2], turn + d.turn, no, ...(KINDS[i]!.long ? [4.4] : [])] as unknown as RoofRow; });
const tube = (s: Shape, d: Deck, a: V3, b: V3, r: number, paint: Paint, sides = 6): void => { s.tube([on(d, a[0], a[2], a[1]), on(d, b[0], b[2], b[1])], r, paint, sides, true); };

/** a storey in one slice: boards that run along the wall, two beams under them, a red band before their ends */
function floor(s: Shape, k: number, n: number): void {
  const d = deck(k, n), h = half(OUT); s.at([d.x, d.y, d.z], d.turn, () => {
    for (const [x0, x1, z0, z1] of planks(k, n)) { const many = Math.max(1, Math.round((z1 - z0) / .3)); for (let i = 0; i < many; i++) { const a = z0 + (z1 - z0) * i / many, b = z0 + (z1 - z0) * (i + 1) / many, at = (x: number, z: number): number => (x >= h ? half(z) : x <= -h ? -half(z) : x), [l0, r0, l1, r1] = [at(x0, a), at(x1, a), at(x0, b), at(x1, b)], tint = Math.sin(i * 5.3 + n * 2.1 + k) * .16 + 1, paint: Paint = { ...BOARD, tint: [1.9 * tint, 1.6 * tint, 1.3 * tint] };
      s.quad([l1, 0, b - .012], [r1, 0, b - .012], [r0, 0, a], [l0, 0, a], paint, { normal: [0, 1, 0], uv: [[l1, b], [r1, b], [r0, a], [l0, a]] }); }
      const [l0, r0, l1, r1] = [Math.max(x0, -half(z0)), Math.min(x1, half(z0)), x0 <= -h ? -half(z1) : x0, x1 >= h ? half(z1) : x1]; s.quad([l0, -THICK + .1, z0], [r0, -THICK + .1, z0], [r1, -THICK + .1, z1], [l1, -THICK + .1, z1], { ...OLD, tint: [1.2, .95, .8] }, { normal: [0, -1, 0], uv: [[l0, z0], [r0, z0], [r1, z1], [l1, z1]] }); }
    s.box([-half(OUT), -THICK, OUT - .02], [half(OUT), .06, OUT + .05], RED, { bevel: .012 });
  });
  for (const z of [1.2, 3.62]) { const o = planks(k, n).length > 1; if (!(o && z > 3)) tube(s, d, [-half(z), -.17, z], [half(z), -.17, z], .07, RED); }
  // the bracket at each end of a slice: out from the wall, with a strut back to it (over somebody's head a short one)
  const [foot, tip] = k ? [-1.3, 1.7] : [-3.4, 4.1];
  if (n < LAST) { const e = -1; tube(s, d, [e * half(.05), -.2, .05], [e * half(OUT), -.2, OUT], .085, RED); tube(s, d, [e * half(.05), foot, .05], [e * half(tip), -.24, tip], .06, RED); } if (n === FIRST) { tube(s, d, [half(.05), -.2, .05], [half(OUT), -.2, OUT], .085, RED); tube(s, d, [half(.05), foot, .05], [half(tip), -.24, tip], .06, RED); } if (n === LAST) tube(s, d, [-half(.05), -.2, .05], [-half(OUT), -.2, OUT], .085, RED);
}
/** the posts at the outer edge, from the lowest storey up over the top one, and a cloth roof's rope between them */
function posts(s: Shape): void { for (const n of SLICES) { const d = deck(0, n), top = FLOORS[3] - FLOORS[0] + 3.1; tube(s, d, [half(OUT), -.3, OUT + .06], [half(OUT), top, OUT + .06], .06, RED, 7); if (n === LAST) tube(s, d, [-half(OUT), -.3, OUT + .06], [-half(OUT), top, OUT + .06], .06, RED, 7); tube(s, d, [-half(OUT), top - .1, OUT + .06], [half(OUT), top - .1, OUT + .06], .03, RED, 5); } }
function stairs(s: Shape): void {
  for (const f of FLIGHTS) { const d = walk(f.n), steps = Math.round(Math.abs(f.y[1] - f.y[0]) / .19), far = f.x[1] - f.x[0]; s.at([d.x, d.y, d.z], d.turn, () => { for (let i = 0; i < steps; i++) { const k = (i + 1) / steps, x = f.x[0] + far * (i + .5) / steps, y = f.y[0] - UP + (f.y[1] - f.y[0]) * k; s.box([x - .17, y - .05, f.z - WIDE], [x + .17, y, f.z + WIDE], BOARD, { bevel: .008 }); } }); for (const e of [-1, 1]) tube(s, d, [f.x[0], f.y[0] - UP - .1, f.z + e * WIDE], [f.x[1], f.y[1] - UP - .1, f.z + e * WIDE], .075, RED); }
  const d = walk(LAND.n), up = LAND.y - UP, [x0, x1] = LAND.x, [z0, z1] = LAND.z; s.at([d.x, d.y, d.z], d.turn, () => { for (let i = 0; i < 8; i++) s.box([x0, up - .05, z0 + (z1 - z0) * i / 8 + .008], [x1, up, z0 + (z1 - z0) * (i + 1) / 8], BOARD, { bevel: .008 }); }); for (const x of [x0 + .05, x1 - .05]) for (const z of [z0 + .05, z1 - .05]) tube(s, d, [x, 0, z], [x, up, z], .06, RED, 7); for (const [a, b] of [[z0, z1], [z1, z0]] as const) tube(s, d, [x0 + .05, .3, a], [x0 + .05, up - .3, b], .03, IRON);
}
/** a platform of loose boards that stands out from the wall */
function platform(s: Shape, d: Deck): void {
  s.at([d.x, d.y, d.z], d.turn, () => { const n = Math.round(d.hx * 2 / .3); for (let i = 0; i < n; i++) { const x = -d.hx + (i + .5) * 2 * d.hx / n, k = Math.sin(i * 5.7) * .05; s.box([x - .14, -.06, -d.hz + k], [x + .14, 0, d.hz + k], i % 6 === 2 ? OLD : BOARD, { bevel: .01 }); } for (const e of [-1, 1]) { s.box([-d.hx - .1, -.22, e * (d.hz - .25) - .07], [d.hx + .1, -.06, e * (d.hz - .25) + .07], RED, { bevel: .012 }); s.tube([[e * (d.hx - .2), -.2, d.hz - .2], [e * (d.hx - .2), -2.6, -2.6]], .07, RED, 7); s.tube([[e * (d.hx - .2), -.2, -d.hz], [e * (d.hx - .2), -.2, -2.6]], .07, RED, 7); } });
}
/** the crane: a post on its platform, the jib over the drop, a hook with a wrapped cupboard on its way up */
function crane(s: Shape): void {
  s.at([CRANE.x, CRANE.y, CRANE.z], CRANE.turn, () => { s.tube([[1.9, 0, -.9], [1.9, 3.6, -.9]], .11, RED, 9, true); s.tube([[1.9, 3.5, -.9], [1.9, 4.3, 6.4]], .085, RED, 8, true); s.tube([[1.9, 1.2, -.9], [1.9, 3.95, 3.2]], .06, RED, 7); s.tube([[1.9, 4.24, 6.2], [1.9, -3.3, 6.2]], .02, IRON, 4); s.tube([[1.9, 3.5, -.9], [1.9, 4.24, 6.2]], .02, IRON, 4);
    s.box([1.1, -5.3, 5.7], [2.7, -3.5, 6.7], { scan: 'plain', tint: [.42, .37, .28], grime: .5 }, { bevel: .08 }); for (const y of [-4.9, -4]) s.box([1.08, y, 5.68], [2.72, y + .04, 6.72], OLD, {}); for (const e of [-1, 1]) s.tube([[1.9 + e * .78, -3.5, 6.2], [1.9, -2.6, 6.2]], .02, OLD, 4); });
}
/** a curtain on a line: cloth in folds, seen from both sides */
function curtain(s: Shape, [k, n, x, wide, long, no]: (typeof CURTAINS)[number]): void {
  const d = deck(k, n), z = EDGE - .34, top = 3.05, many = Math.round(wide / .09), tint = CLOTH[no % CLOTH.length]!; s.at([d.x, d.y, d.z], d.turn, () => {
    s.tube([[x - wide / 2 - .3, top + .03, z], [x + wide / 2 + .3, top + .03, z]], .018, IRON, 5); for (const e of [-1, 1]) s.tube([[x + e * (wide / 2 + .3), top + .03, z], [x + e * (wide / 2 + .3), 3.5, z]], .014, IRON, 4);
    for (const side of [1, -1]) { const ids: number[][] = [0, 1, 2].map((r) => Array.from({ length: many + 1 }, (_, i) => { const a = i * 1.35 + n, q = r / 2, fold = .05 + q * .05; return s.point([x - wide / 2 + wide * i / many, top - long * q, z + Math.sin(a) * fold], [-Math.cos(a) * .7 * side, 0, side], i * .1, q * long, { scan: 'plain', tint: [tint[0] * (1.05 - q * .2), tint[1] * (1.05 - q * .2), tint[2] * (1.05 - q * .2)], grime: .25 }); }));
      for (let r = 0; r < 2; r++) for (let i = 0; i < many; i++) { const [a, b, c, e] = [ids[r + 1]![i]!, ids[r + 1]![i + 1]!, ids[r]![i + 1]!, ids[r]![i]!]; if (side > 0) { s.tri(a, b, c); s.tri(a, c, e); } else { s.tri(a, c, b); s.tri(a, e, c); } } }
  });
}

export const ground = (): Solid[] => [
  ...[0, 1, 2, 3].flatMap((k) => SLICES.flatMap((n) => { const d = deck(k, n); return planks(k, n).map(([x0, x1, z0, z1]) => block(on(d, (x0 + x1) / 2, (z0 + z1) / 2, -THICK), d.turn, (x1 - x0) / 2, THICK, (z1 - z0) / 2, 'floor')); })),
  ...[CRANE, NEST].map((d) => block([d.x, d.y - .2, d.z], d.turn, d.hx, .2, d.hz, 'floor')),
  ...FLIGHTS.map((f) => { const d = walk(f.n); return slope(on(d, f.x[0], f.z, f.y[0] - UP), on(d, f.x[1], f.z, f.y[1] - UP), WIDE * 2); }), (() => { const d = walk(LAND.n), [x0, x1] = LAND.x, [z0, z1] = LAND.z; return block(on(d, (x0 + x1) / 2, (z0 + z1) / 2, LAND.y - UP - .15), d.turn, (x1 - x0) / 2, .15, (z1 - z0) / 2, 'floor'); })(),
  ...rails().flatMap(([a, b]) => railSolidUp(a, b)), ...stoodFurniture(), ...ROWS.flatMap((r) => thing(r, () => 0)).map(({ paint: _, of: __, ...q }) => q as Solid),
  ...GOODS.map(([part, k, n, x, z, turn]) => { const d = deck(k, n), [w, deep, h] = PARTS[part].size, t = turn * Math.PI / 180, back = part === 'stall' ? deep! / 2 : 0; return block(on(d, x + Math.sin(t) * back, z + Math.cos(t) * back), turn + d.turn, w! * .46, h!, deep! * .46); }),
  ...ROOMS.map((q) => { const t = q.turn * Math.PI / 180; return block(on(q.deck, q.x - Math.sin(t) * ROOM.deep / 2, q.z - Math.cos(t) * ROOM.deep / 2), q.turn + q.deck.turn, q.wide / 2, ROOM.high, ROOM.deep / 2); }),
  ...POLES.map(([n, x]) => { const d = deck(3, n); return block(on(d, x, 4.75), d.turn, .1, 3.2, .1); }),
];

export const PLAN: StreetPlan = { id: 'hanging-galleries', seed: 2054, bare: true, way: SLICES.map((n) => ({ at: on(deck(0, n), 0, 2.4) as [number, number, number], free: 2 })), yard: 5, fronts: [] };
export const shapes: Shapes = () => {
  const { look, solids: _, lamps, prints } = streetShapes(PLAN, (b) => {
    const s = b.walls; for (const k of [0, 1, 2, 3]) for (const n of SLICES) floor(s, k, n); posts(s); stairs(s); for (const [a, c] of rails()) rail(s, a, c); platform(s, CRANE); platform(s, NEST); crane(s); for (const c of CURTAINS) curtain(s, c);
    ROOMS.forEach((q, i) => { room(b, q as never, i); }); for (const r of ROWS) { bodies(s, r); drawn(s, r); }
    for (const [part, k, n, x, z, turn, seed] of GOODS) { const d = deck(k, n); b.draw(part, on(d, x, z), turn + d.turn, { seed, ...(part === 'stall' ? { wide: 2.4, out: 1 } : part === 'pot' ? { high: .8 } : {}) }); }
    for (const [k, n, x] of LAMPS) { const d = deck(k, n); s.at([d.x, d.y, d.z], d.turn, () => { s.tube([[x, 3.52, 2.6], [x, 3.12, 2.6]], .012, IRON, 4); s.box([x - .13, 2.9, 2.47], [x + .13, 3.14, 2.73], { scan: 'plain', tint: [1, .66, .34], glow: .8 }, { bevel: .05 }); s.lamp({ at: [x, 2.7, 2.6], colour: WARM, power: 17, reach: 8, kind: 'lamp' }); }); }
    for (const [n, x] of POLES) { const d = deck(3, n); s.at(on(d, x, 4.75), 180 + d.turn, () => yardLamp(s)); } s.lamp({ at: on(NEST, 0, 0, 2.2), colour: WARM, power: 12, reach: 7, kind: 'lamp' });
    // paper lanterns from post to post over the top storey, and down from the lookout
    for (const n of SLICES.filter((q) => q % 2 === 0)) { const d = deck(3, n); lanterns(s, on(d, half(EDGE), EDGE, 3), on(d, -half(EDGE), EDGE, 3), { seed: 400 + n, count: 6 }); } lanterns(s, on(NEST, 1.8, 1.2, 1), on(deck(3, 23), 4, EDGE, 3.1), { seed: 431, count: 9 });
  });
  return { look, prints, solids: [], lamps, ground: { solids: ground() } };
};
