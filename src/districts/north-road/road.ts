// The north road (W16), from Kitchen Line over the dam to Station Road: what its three parts share. It is measured as Station Road is: metres along its middle, and metres across, + on the right
// of whoever walks on from Kitchen Line. On that side lies the gorge; on the other the rock, and on the dam the sea wind.
//   north-road        150 m along the western cliff       (this folder)
//   north-dam         the dam, 220 m from cliff to cliff  (../north-dam)
//   north-road-east   100 m to the public stair           (../north-road-east)
import type { Solid } from '../../core/place';
import type { Paint, Shape } from '../../look/parts/shape';
import type { Mark } from '../../../pages/one/types';
import type { StreetPlan } from '../../look/street/plan';
import type { Box } from '../../zone/city/district';
import { measure, pave, type Measure } from '../station-road/along';

type XZ = readonly [x: number, z: number];
export type Run = readonly [ax: number, az: number, bx: number, bz: number];
export const Y = 250.12;
/** m: half as wide as the paving is on the cliffs, and on the dam */ export const HALF = 4, DAM = 5;
export const road = (way: readonly XZ[]): Measure => measure(way.map(([x, z]) => [x, Y, z]));
/** x, z and the turn of a thing: `turn` 0 looks across the road from the + side to the - side */
export const put = (m: Measure, along: number, across: number, turn = 0): [x: number, z: number, turn: number] => { const { at, turn: t } = m.on(along, across); return [at[0], at[2], t + turn]; };
export const spotOf = (m: Measure) => (along: number, across: number, turn: number): Mark => { const [x, z, t] = put(m, along, across, turn); return { at: { x, y: Y + .05, z }, facing: t * Math.PI / 180 }; };
/** for the lists of a plan (../quarter.ts): a name and its place, and with a seed */
export const named = (m: Measure) => <N extends string>(name: N, along: number, across: number, turn: number) => { const [x, z, t] = put(m, along, across, turn); return [name, x, z, t] as const; };
export const seeded = (m: Measure) => <N extends string>(name: N, along: number, across: number, turn: number, seed: number) => { const [x, z, t] = put(m, along, across, turn); return [name, x, z, t, seed] as const; };
export const planOf = (id: string, seed: number, way: readonly XZ[], free = 3.4): StreetPlan => ({ id, seed, bare: true, way: way.map(([x, z]) => ({ at: [x, Y, z], free })), yard: 3, fronts: [] });
/** one edge of the road from a to b, in pieces of some 7 m, each from its left to its right end as one sees it from the road */
export const edgeOf = (m: Measure, across: number, a: number, b: number): Run[] => { const n = Math.max(1, Math.round((b - a) / 7)), at = Array.from({ length: n + 1 }, (_, i): XZ => { const p = m.on(across > 0 ? b + (a - b) * i / n : a + (b - a) * i / n, across).at; return [p[0], p[2]]; }); return at.slice(1).map((q, i) => [...at[i]!, ...q]); };
/** boxes round the road, a piece every 8 m, from across to across: for its card */
export const boxes = (m: Measure, from: number, to: number, y0: number, y1: number, a = 0, b = m.LONG): Box[] => { const n = Math.ceil((b - a) / 8); return Array.from({ length: n }, (_, i) => { const p = [i, i + 1].flatMap((k) => [from, to].map((q) => m.on(a + (b - a) * k / n, q).at)), xs = p.map((q) => q[0]), zs = p.map((q) => q[2]); return { min: { x: Math.min(...xs), y: y0, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: y1, z: Math.max(...zs) } }; }); };
/** the road's own floor as a line round it, for its card: a box round a bent road takes in the streets beside it */
export const outline = (m: Measure, half: number): XZ[] => { const n = Math.ceil(m.LONG / 8), side = (k: number): XZ[] => Array.from({ length: n + 1 }, (_, i) => { const { at } = m.on(m.LONG * i / n, k); return [at[0], at[2]]; }); return [...side(-half), ...side(half).reverse()]; };
export const round = (all: readonly Box[], y0: number, y1: number): Box => ({ min: { x: Math.min(...all.map((q) => q.min.x)), y: y0, z: Math.min(...all.map((q) => q.min.z)) }, max: { x: Math.max(...all.map((q) => q.max.x)), y: y1, z: Math.max(...all.map((q) => q.max.z)) } });

const turned = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) });
/** the paving's floors: a slab every 4 m, a hair longer than that for the bends */
export const floorOf = (m: Measure, half: number): Solid[] => { const n = Math.ceil(m.LONG / 4); return Array.from({ length: n }, (_, i) => { const { at: [x, y, z], turn } = m.on(m.LONG * (i + .5) / n, 0); return { tone: 'floor', x, y: y - .2, z, hx: m.LONG / n / 2 + (i && i < n - 1 ? .3 : 0), hy: .2, hz: half, rot: turned(turn) }; }); };
/** its paving, a hair over the city's own plates */
export const lay = (wet: Shape, m: Measure, half: number): void => pave(wet, { LONG: m.LONG, on: (a, c, up = 0) => m.on(a, c, up + .012) }, -half, half);

const STONE: Paint = { scan: 'concrete-cast', tint: [.7, .68, .62], wet: .7, grime: .9 }, CAP: Paint = { scan: 'paving-granite', tint: [.86, .84, .78], wet: .7, grime: .6 };
const HIGH = 1.02, THICK = .34, HOLDS = 8;
const long = ([a, b, c, d]: Run): number => Math.hypot(c - a, d - b), turnOf = ([a, b, c, d]: Run): number => Math.atan2(-(d - b), c - a) * 180 / Math.PI;
/** a low wall of cast stone along the edge, a pier at every joint */
export function walled(s: Shape, runs: readonly Run[]): void {
  for (const q of runs) s.at([q[0], Y, q[1]], turnOf(q), () => { const w = long(q);
    s.box([-.02, -.6, -THICK], [w + .02, HIGH, 0], STONE, { skip: 'y' }); s.box([-.02, 0, 0], [w + .02, .16, .07], CAP, { bevel: .02, skip: 'z' }); s.box([-.03, HIGH, -THICK - .06], [w + .03, HIGH + .12, .06], CAP, { bevel: .025 });
    s.box([-.24, -.6, -THICK - .09], [.24, HIGH + .2, .1], STONE, { skip: 'y' }); s.box([-.3, HIGH + .2, -THICK - .14], [.3, HIGH + .32, .15], CAP, { bevel: .03 });
  });
}
const across = (q: Run, y: number, hy: number, more: number, hz: number): Solid & { tone: 'wall' } => { const t = turnOf(q) * Math.PI / 180, z = -THICK / 2; return { tone: 'wall', x: (q[0] + q[2]) / 2 + Math.sin(t) * z, y, z: (q[1] + q[3]) / 2 + Math.cos(t) * z, hx: long(q) / 2 + more, hy, hz, rot: turned(turnOf(q)) }; };
export const wallSolids = (runs: readonly Run[]): Solid[] => runs.map((q) => across(q, Y + (HIGH + .12) / 2 - .2, (HIGH + .12) / 2 + .2, .05, THICK / 2 + .05));
/** the unseen edge over it, that holds him on foot and him alone (src/core/physics.ts, `edge`): he leaps over on purpose or not at all */
export const guards = (runs: readonly Run[]): Solid[] => runs.map((q) => ({ ...across(q, Y + HIGH + .12 + HOLDS / 2, HOLDS / 2 + .05, .25, .06), edge: -1 as const }));

const POST: Paint = { scan: 'metal-green', tint: [.5, .62, .55], wet: .7, grime: .8 }, BACK: Paint = { scan: 'wood-dark', tint: [1.1, .8, .6], wet: .5 };
/** two posts and a board over the whole road, words on both faces, and two lamps under it. Its foot is the road's middle, `wide` between the posts */
export function gateway(s: Shape, [x, z, turn]: readonly [number, number, number], wide: number, signs: readonly [front: string, back: string]): void {
  s.at([x, Y, z], turn, () => { const h = wide / 2; for (const k of [-h, h]) { s.tube([[k, 0, 0], [k, 5.1, 0]], .1, POST, 9); s.box([k - .2, 0, -.2], [k + .2, .3, .2], CAP, { bevel: .03, skip: 'y' }); } for (const y of [3.75, 5]) s.tube([[-h, y, 0], [h, y, 0]], .06, POST, 7);
    s.box([-1.75, 3.7, -.07], [1.75, 5.06, .07], BACK, { bevel: .02 }); for (const [turn, id] of [[0, signs[0]], [180, signs[1]]] as const) s.at([0, 3.78, 0], turn, () => { s.board({ id, at: [-1.62, 0, .08], wide: 3.24, tall: 1.18, glow: .12 }); s.tube([[0, 1.25, .05], [0, 1.6, .5], [0, 1.5, .8]], .018, POST, 5); s.lamp({ at: [0, 1.35, .95], colour: [1, .74, .42], power: 26, reach: 9, kind: 'lamp' }); });
  });
}
export const gatePosts = ([x, z, turn]: readonly [number, number, number], wide: number): Solid[] => [-1, 1].map((k) => { const t = turn * Math.PI / 180; return { tone: 'wall', x: x + Math.cos(t) * k * wide / 2, y: Y + 2.5, z: z - Math.sin(t) * k * wide / 2, hx: .14, hy: 2.5, hz: .14 }; });
