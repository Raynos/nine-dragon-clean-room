// What Dragon Gate Square has besides its house fronts (plan.ts) and the temple (temple.ts): the paving, the houses' other sides and roofs, the lamps and
// lanterns over the open middle, stalls along the opening, tables, green. All by the street kit's parts.
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import type { Solid } from '../../core/place';
import { openingStops } from './opening';
import { ALLEYS, CORNER } from './rim';
import { TERRACE, southStops } from './south';
import { stairway, stairwayStops } from './stairway';
import { DECK, FLOOR, HOUSES, KIOSKS, NECK, PLAIN_SIDES, PLAN, RING, STAIR, WELL, wallOf } from './plan';
import { slabs, wayPieces } from './slabs';

/** cool slate; and what single slabs are (slabs.ts) */
const BRASS: Paint = { scan: 'plain', tint: [.17, .12, .075], metal: .3, wet: .3, grime: .3 };
/** the paving of the deck is this many times lighter while the lamps burn (look.ts), or it is black under them */ export const STONE = 3;
const NECKS: Paint = { scan: 'paving-slabs', tint: [1, 1.1, 1.42], wet: .3, grime: .28 }, SLABS: Paint = { ...NECKS, tint: [.83, .99, 1.61] }, WAY: Paint = { ...SLABS, tint: [1.22, 1.19, 1.42], wet: .2, grime: .12 }, CLAY: Paint = { ...SLABS, tint: [1.58, .99, .97], grime: .3 }, KERB: Paint = { scan: 'paving-granite', tint: [.52, .5, .47], wet: .3, grime: .45 }, FELT: Paint = { scan: 'concrete-dark', tint: [.8, .8, .82], wet: .8, grime: .9 }, IRON: Paint = { scan: 'metal-green', tint: [.35, .5, .45], wet: .8, grime: .6 };
const RED: Paint = { scan: 'plaster-pink', tint: [1.05, .18, .11], wet: .9, grime: .5 }, WARM = [1, .62, .3] as const;

/** the deck in fields of about 4 m, round its two holes, with a band of granite along each edge */
export function paving(wet: Shape): void {
  const y = FLOOR + .015, cut = (list: readonly number[]): number[] => { const all = [...new Set(list)].sort((a, b) => a - b); return all.flatMap((a, i) => { const b = all[i + 1]; if (b === undefined) return [a]; const n = Math.max(1, Math.round((b - a) / 4)); return Array.from({ length: n }, (_, k) => a + (b - a) * k / n); }); };
  const field = (x0: number, x1: number, z0: number, z1: number, h: number, paint: Paint): void => wet.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], paint, { uv: [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]] });
  // the terrace in the south, and the passage under the house there
  for (let i = 0; i < 16; i++) for (const k of [0, 1]) { const [a, c, d, e] = TERRACE, w = (c - a) / 16, h = (e - d) / 2; field(a + w * i, a + w * (i + 1), d + h * k, d + h * (k + 1), y, SLABS); }
  const xs = cut([DECK[0], DECK[1], WELL[0], WELL[1], STAIR[0], STAIR[1]]), zs = cut([DECK[2], DECK[3], WELL[2], WELL[3], STAIR[2], STAIR[3]]), hole = (x: number, z: number): boolean => [WELL, STAIR].some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) if (!hole((xs[i]! + xs[i + 1]!) / 2, (zs[j]! + zs[j + 1]!) / 2)) field(xs[i]!, xs[i + 1]!, zs[j]!, zs[j + 1]!, y, SLABS);
  for (const { x0, x1, z0, z1, tone } of slabs()) { const k = .86 + tone * .28; field(x0, x1, z0, z1, y + .004, { ...CLAY, tint: CLAY.tint!.map((v) => v * k) as [number, number, number] }); }
  for (const { of, at } of wayPieces()) { const [p, q, r, t] = at.map(([x, z]): V3 => [x, y + (of === 'way' ? .005 : .0065), z]) as [V3, V3, V3, V3]; wet.quad(p, q, r, t, of === 'way' ? WAY : BRASS, { normal: [0, 1, 0], uv: at.map(([x, z]) => [x, -z]) as [[number, number], [number, number], [number, number], [number, number]] }); }
  const band = (x0: number, x1: number, z0: number, z1: number): void => { const n = Math.max(1, Math.round(Math.max(x1 - x0, z1 - z0) / 4)), long = x1 - x0 > z1 - z0; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; if (long) field(x0 + (x1 - x0) * a, x0 + (x1 - x0) * b, z0, z1, y + .008, KERB); else field(x0, x1, z0 + (z1 - z0) * a, z0 + (z1 - z0) * b, y + .008, KERB); } };
  const [x0, x1, z0, z1] = WELL; band(x0 - .9, x1 + .9, z0 - .9, z0); band(x0 - .9, x1 + .9, z1, z1 + .9); band(x0 - .9, x0, z0, z1); band(x1, x1 + .9, z0, z1);
  // a broad band from the gate to the opening, and the ring where people fight in the morning: the eye finds the way by them
  band(-12, -11.4, 83, 91); band(-6.6, -6, 83, 91); const at = RING, r = [2.7, 3.1] as const; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, c = (i + 1) / 32 * Math.PI * 2, p = (k: 0 | 1, t: number): V3 => [at[0] + Math.cos(t) * r[k], y + .009, at[1] + Math.sin(t) * r[k]]; wet.quad(p(0, c), p(0, a), p(1, a), p(1, c), KERB, { normal: [0, 1, 0] }); }
}
/** the deck's outer edge, seen from the lookout and the bridges: worn stone with a band of red over the city's plain beams */
export function edges(b: Block): void {
  const s = b.walls, [x0, x1, z0, z1] = DECK, y = FLOOR; for (const [lo, hi] of [[[x0 - .1, y - 3, z0 - .42], [x1 + .1, y, z0 - .3]], [[x0 - .42, y - 3, z0 - .3], [x0 - .3, y, z1]], [[x1 + .3, y - 3, z0 - .3], [x1 + .42, y, z1]]] as const) { s.box(lo, hi, { scan: 'concrete-stained', tint: [.86, .78, .68], wet: .8, grime: .85 }, { skip: 'y' }); s.box([lo[0] - .04, y - .5, lo[2] - .04], [hi[0] + .04, y - .28, hi[2] + .04], RED); }
}
/** the lookout before the gate: its paving, a rail all round it, a lamp at its tip */
export function neck(b: Block): void {
  const s = b.walls; NECK.forEach(([x0, x1, z0, z1, y], i) => { s.box([x0, y - .5, z0], [x1, y + .015, z1], NECKS, { bevel: .02 });
    for (const [x, to] of [[x0 + .06, 0], [x1 - .06, 0]] as const) { s.tube([[x, y + 1.05, z0 + to], [x, y + 1.05, z1]], .024, IRON, 6); s.tube([[x, y + .55, z0], [x, y + .55, z1]], .016, IRON, 5); for (const z of [z0 + .05, z1 - .05]) s.tube([[x, y, z], [x, y + 1.05, z]], .022, IRON, 5); }
    const next = NECK[i + 1], ends = next ? [[x0, next[0]], [next[1], x1]] as const : [[x0, x1]] as const; for (const [a, c] of ends) if (c - a > .08) for (const up of [.55, 1.05]) s.tube([[a + .06, y + up, z0 + .05], [c - .06, y + up, z0 + .05]], .02, IRON, 5); });
  s.tube([[-9.6, 248.95, 73.5], [-9.6, 251.4, 73.5]], .04, IRON, 8); s.tube([[-9.6, 251.4, 73.5], [-9.6, 251.65, 73.5]], .13, { scan: 'plain', tint: [1, .74, .42], glow: .75 }, 10, true); s.lamp({ at: [-9.4, 251.3, 73.7], colour: WARM, power: 30, reach: 8, kind: 'lamp' });
}
/** the sides that no street front covers, and what people keep on their roofs */
export function houses(b: Block): void {
  PLAIN_SIDES.forEach(([id, looks], i) => { /* (the tea house's front stands there, 4.05 m high: art.ts) */ const f = wallOf(id, looks), low = FLOOR + (id === 'corner' && looks === 'w' ? 4.4 : 3.2); b.walls.box([Math.min(f.left[0], f.right[0]), FLOOR, Math.min(f.left[1], f.right[1])], [Math.max(f.left[0], f.right[0]) + .001, low, Math.max(f.left[1], f.right[1]) + .001], { scan: 'tile-worn', tint: [.7, .72, .68], wet: .8, grime: .8 }, { skip: 'yY' }); facade(b, { left: f.left, right: f.right, from: low, top: f.top, seed: 311 + i * 13, reach: .9, bare: id === 'e6' }); });
  b.distant = true; Object.values(HOUSES).forEach(([x0, x1, z0, z1, top], i) => {
    const s = b.walls, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; s.box([x0, top - .05, z0], [x1, top + .02, z1], FELT, { skip: 'yxXzZ' }); for (const [lo, hi] of [[[x0, top, z0], [x0 + .16, top + .5, z1]], [[x1 - .16, top, z0], [x1, top + .5, z1]], [[x0, top, z0], [x1, top + .5, z0 + .16]], [[x0, top, z1 - .16], [x1, top + .5, z1]]] as const) s.box(lo, hi, { scan: 'concrete-stained', tint: [.9, .88, .84], wet: .8, grime: .8 }, { skip: 'y' });
    // (the backs, which only the wall of the next street sees)
    if (id(i).length === 2) { const back = i < 6 ? x0 - .01 : x1 + .01; s.quad(...(i < 6 ? [[back, FLOOR, z0], [back, FLOOR, z1], [back, top, z1], [back, top, z0]] : [[back, FLOOR, z1], [back, FLOOR, z0], [back, top, z0], [back, top, z1]]) as [V3, V3, V3, V3], { scan: 'concrete-stained', tint: [.8, .78, .74], wet: .8, grime: .9 }); }
    /* (on e6 somebody lives: rooms.ts) */ if (id(i) !== 'e6') { b.draw('cistern', [mx - 2.4, top, mz + (i % 2 ? 2.4 : -2.2)], i * 40, { seed: 20 + i }); b.draw('aerial', [mx + 2.6, top, mz + (i % 3 - 1) * 2.2], i * 70, { seed: 50 + i }); if (i % 2) b.draw('line', [mx - 3.2, top + 2, mz - .6], 0, { seed: 70 + i, to: [6, .1, .5] }); } if (top < 257) for (let k = 0; k < 2; k++) b.draw('pot', [mx + (k - .5) * 1.1, top, z0 + .55], k * 80, { seed: i * 9 + k, high: .6 + k * .2 });
    // (its own walls a hand's breadth in, for where a taller house looks over a lower one)
    const core: Paint = { scan: 'concrete-stained', tint: [.82, .78, .72], wet: .8, grime: .85 }; s.box([x0 + .06, FLOOR + 3.1, z0 + .06], [x1 - .06, top - .02, z1 - .06], core, { skip: 'Y' });
    // (on the ground a shop goes 1.35 m into its house: the core stays behind that wherever a shop front is)
    const has = (side: string): number => (PLAN.fronts.some((f) => f.id === `${id(i)} ${side}`) ? 1.5 : .06); const front = x0 + has('w'), end = x1 - has('e'); /* (behind the room in e4 it begins where the room ends: rooms-open.ts) */ if (id(i) === 'e4') { const [a, c] = [mz - 2.32, mz + 2.32]; for (const [p, q] of [[z0 + has('n'), a], [c, z1 - has('s')]] as const) s.box([front, FLOOR, p], [end, FLOOR + 3.1, q], core, { skip: 'yY' }); s.box([x0 + 3.55, FLOOR, a], [end, FLOOR + 3.1, c], core, { skip: 'yYxXzZ' }); return; } s.box([front, FLOOR, z0 + has('n')], [end, FLOOR + 3.1, z1 - has('s')], core, { skip: 'yY' });
  }); b.distant = false;
}
const id = (i: number): string => Object.keys(HOUSES)[i]!;
/** a cast-iron lamp post, `high` metres, with two arms */
function post(s: Shape, x: number, z: number, high: number, turn = 0): void {
  s.at([x, FLOOR, z], turn, () => { s.tube([[0, 0, 0], [0, .3, 0]], .2, IRON, 10, true); s.tube([[0, .3, 0], [0, 1, 0]], .115, IRON, 10); s.tube([[0, 1, 0], [0, high, 0]], .07, IRON, 10, true); for (const e of [-1, 1]) { s.tube([[0, high - .5, 0], [e * .35, high - .12, 0], [e * .7, high - .15, 0], [e * .75, high - .35, 0]], .026, IRON, 6); s.tube([[e * .75, high - .47, 0], [e * .75, high - .35, 0]], .2, IRON, 12, true); s.tube([[e * .75, high - .62, 0], [e * .75, high - .47, 0]], .11, { scan: 'plain', tint: [1, .74, .42], glow: .75 }, 10, true); s.lamp({ at: [e * .75, high - .85, 0], colour: WARM, power: 42, reach: 11, kind: 'lamp' }); } });
}
export const POSTS: readonly (readonly [number, number])[] = [[-9.5, 103.5], [11.5, 103.5], [-9.5, 124.5], [11.5, 124.5]];
const CARTS = [[23.4, 93.9, 200, 2], [-17.6, 128.8, 75, 6], [18.9, 134, 290, 5]] as const;
/** the little house over the stair down: the city has two walls and its rails there, both solid */
function stairHouse(b: Block): void {
  const s = b.walls, [x0, x1, z0, z1] = STAIR, y = FLOOR, tile: Paint = { scan: 'tile-white', tint: [.72, .82, .76], wet: .7, grime: .7 }, tin: Paint = { scan: 'roof-tin', tint: [.75, .9, .85], wet: 1, grime: .7 };
  for (const z of [84.67, 93.33]) { s.box([13.5, y, z - .13], [19.4, y + 3.78, z + .13], tile, { skip: 'y' }); for (const x of [14.4, 18.5]) s.box([x - .5, y, z - .48], [x + .5, y + .45, z + .48], KERB, { skip: 'y', bevel: .03 }); }
  s.box([13, y + 3.78, z0 - 1.5], [20, y + 3.9, z1 + 1.5], tin); s.box([13.1, y + 3.5, z0 - 1.1], [13.3, y + 3.78, z1 + 1.1], IRON); for (const x of [15, 18]) { s.box([x - .06, y + 3.6, 89 - 1.1], [x + .06, y + 3.72, 89 + 1.1], { scan: 'plain', tint: [.9, 1, .92], glow: .7 }); s.lamp({ at: [x, y + 3.3, 89], colour: [.8, 1, .9], power: 34, reach: 8, kind: 'lamp' }); }
  b.draw('rail', [16.5, y, z0 + .05], 0, { seed: 3, wide: 5.8 }); b.draw('rail', [16.5, y, z1 - .05], 0, { seed: 4, wide: 5.8 }); b.draw('rail', [x1 + .02, y, 89], 90, { seed: 5, wide: 6.6 }); b.draw('rail', [x0, y, 87.35], 90, { seed: 6, wide: 3.2 });
}
export function middle(b: Block): void { stairHouse(b); stairway(b); b.draw('rail', [10.2, FLOOR, 103.9], 0, { seed: 7, wide: 1.8 });
  // plain rails along the back alleys, which end where the bridges begin
  ALLEYS.forEach(({ x, z0, z1 }) => { const wide = (z1 - z0) / 6; for (let i = 0; i < 6; i++) b.draw('rail', [x, FLOOR, z0 + wide * (i + .5)], 90, { seed: 11 + i, wide }); }); b.draw('rail', [CORNER.x, FLOOR, CORNER.z], CORNER.turn, { seed: 17, wide: CORNER.half * 2 });
  // a lamp on the houses' backs every twenty metres, or one walks there in the dark
  for (const [x, out] of [[30.4, 1], [-28.4, -1]] as const) for (const z of [99, 119, 138.6]) { const at = x + out * .42, h = FLOOR + 2.9; b.walls.tube([[x, h + .22, z], [at, h + .22, z], [at, h, z]], .016, IRON, 4); b.walls.tube([[at, h - .16, z], [at, h, z]], .075, { scan: 'plain', tint: [1, .72, .4], glow: .85 }, 8, true); b.walls.lamp({ at: [at, h - .3, z], colour: WARM, power: 26, reach: 8, kind: 'lamp' }); }
  const s = b.walls, up = FLOOR + 5.6; for (const [x, z] of POSTS) post(s, x, z, 5.8, 45);
  // lanterns from house to post and over the opening from post to post
  const [nw, ne, sw, se] = POSTS.map(([x, z]): V3 => [x, up, z]) as [V3, V3, V3, V3]; for (const [a, c, count] of [[nw, ne, 11], [sw, se, 11], [nw, sw, 11], [ne, se, 10], [[-18.6, up + .9, 108], nw, 5], [[-18.6, up + 1.1, 120], sw, 5], [[20.6, up + .9, 109], ne, 5], [[20.6, up + 1.1, 120], se, 5], [[-10.4, up - .4, 95], [12.6, up + .2, 97], 11]] as const) lanterns(s, a as V3, c as V3, { seed: Math.round(a[0] * 7 + c[2]), count, /* (upright, the title's lens saw it exactly behind the game's name) */ ...(a === nw && c === sw && { low: [7, .5] as const }) });
  // the market: at each of the city's kiosks two tables back to back under two cloths, with a lamp between them
  // (awnings by the city's own height: inside `at` the kit would take the ground to be 250 m farther down)
  KIOSKS.forEach(([x, z, turn], i) => { for (const k of [0, 180]) { b.draw('stall', [x, FLOOR, z], turn + k, { seed: /* (the two farthest from the way sell the plain goods: half the triangles) */ i === 5 || i === 8 ? 22 + k / 60 : 5 + i * 11 + k / 20, wide: 2.8, out: 1.05 }); b.draw('awning', [x, FLOOR + 3, z], turn + k, { seed: 5 + i * 7, wide: 3.3, reach: 1.7 }); }
  b.at([x, FLOOR, z], turn, () => {
    for (const [px, pz] of [[-1.42, 0], [1.42, 0]] as const) s.tube([[px, 0, pz], [px, 3, pz]], .035, IRON, 7); s.tube([[-1.5, 3, 0], [1.5, 3, 0]], .03, IRON, 6);
    s.tube([[0, 2.72, 0], [0, 3, 0]], .008, IRON, 4); s.tube([[0, 2.6, 0], [0, 2.72, 0]], .07, { scan: 'plain', tint: [1, .72, .4], glow: .85 }, 10, true); s.lamp({ at: [0, 2.45, 0], colour: WARM, power: 48, reach: 7, kind: 'lamp' }); if (i % 2) b.draw('crates', [1.05, 0, .55], i * 20, { seed: i }); else b.draw('basket', [-1.1, 0, .65], i, { seed: i });
  }); });
  // a lantern on a thin pole at the near end of the two benches: the stalls' light comes from behind, and whoever sits there was a black shape
  for (const [px, pz, dx, dz] of [[-6.55, 95.55, .89, -.45], [3.1, 96.1, -.84, -.54]] as const) s.at([px, FLOOR, pz], 0, () => {
    s.tube([[0, 0, 0], [0, .1, 0]], .13, IRON, 10, true); s.tube([[0, .1, 0], [0, 2.7, 0], [dx * .3, 2.86, dz * .3], [dx * .9, 2.84, dz * .9]], .025, IRON, 7); lanterns(s, [dx * .4, 2.84, dz * .4], [dx * .9, 2.84, dz * .9], { seed: 4, count: 1 }); s.lamp({ at: [dx * .8, 2.2, dz * .8], colour: WARM, power: 30, reach: 7.5, kind: 'lamp' });
  });
  // the kerb along the north edge, and the arch at the head of the stair: the city has both, solid
  for (const [x0, x1] of [[-30.2, -11.7], [-6.2, 32.2]] as const) s.box([x0, FLOOR, 82.74], [x1, FLOOR + .48, 83.16], KERB, { skip: 'y', bevel: .04 });
  for (const z of [85.6, 92.4]) { s.box([11.05, FLOOR, z - .2], [11.45, FLOOR + 4.4, z + .2], RED, { bevel: .03 }); s.box([10.95, FLOOR, z - .3], [11.55, FLOOR + .4, z + .3], KERB, { skip: 'y', bevel: .04 }); } s.box([11.08, FLOOR + 3.85, 85], [11.42, FLOOR + 4.2, 93], RED); s.box([11, FLOOR + 4.4, 84.8], [11.5, FLOOR + 4.55, 93.2], IRON); lanterns(s, [11.25, FLOOR + 3.8, 86], [11.25, FLOOR + 3.8, 92], { seed: 8, count: 5 });
  // green in pots: along the deck's edges, beside the gate, beside the temple
  for (const [x, z, n, dx, dz] of [[-4.2, 84, 2, .9, 0], [3, 83.7, 2, 1.1, 0], [-14.4, 84, 2, -.9, 0], [-9.9, 131, 3, 0, 1], [12.4, 131, 3, 0, 1], [10.4, 150.7, 2, 4.6, 0], [-7.4, 150.7, 2, -5.4, 0]] as const) for (let i = 0; i < n; i++) b.draw('pot', [x + dx * i + (i % 2) * .08, FLOOR, z + dz * i + (i % 3) * .06], i * 71, { seed: (Math.round(x) * 7 + i * 5) | (z < 130 || z > 140 ? 1 : 0), high: .55 + (i * 5 % 4) * .2 });
  for (const [x, z, turn, seed] of CARTS) b.draw('cart', [x, FLOOR, z], turn, { seed });
}
/** What he bumps into besides the city's own walls: the railings, the lamp posts, the gate's pillars, carts, the bowl before the temple. (The kiosks are the city's) */
export function stops(): Solid[] {
  const box = (x: number, z: number, hx: number, hz: number, high: number, yaw = 0): Solid => ({ tone: 'wall', x, y: FLOOR + high / 2, z, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
  return [
    ...openingStops(), ...southStops(), ...stairwayStops(), box(10.2, 103.9, .9, .07, 1.1), ...ALLEYS.map(({ x, z0, z1 }) => box(x, (z0 + z1) / 2, .07, (z1 - z0) / 2, 1.1)), box(CORNER.x, CORNER.z, CORNER.half, .07, 1.1, CORNER.turn * Math.PI / 180), ...PLAN.fronts.filter((f) => f.kind === 'rail').map((f) => box((f.left[0] + f.right[0]) / 2, (f.left[1] + f.right[1]) / 2, Math.max(.07, Math.abs(f.left[0] - f.right[0]) / 2), Math.max(.07, Math.abs(f.left[1] - f.right[1]) / 2), 1.1)),
    ...NECK.flatMap(([x0, x1, z0, z1, y]) => [x0 + .05, x1 - .05].map((x): Solid => ({ tone: 'wall', x, y: y + .55, z: (z0 + z1) / 2, hx: .05, hy: .55, hz: (z1 - z0) / 2 }))),
    // (and across, where it grows narrower: as drawn above)
    ...NECK.flatMap(([x0, x1, z0, , y], i) => { const next = NECK[i + 1]; return next ? ([[x0, next[0]], [next[1], x1]] as const).filter(([a, c]) => c - a > .08).map(([a, c]): Solid => ({ tone: 'wall', x: (a + c) / 2, y: y + .55, z: z0 + .05, hx: (c - a) / 2, hy: .55, hz: .05 })) : []; }), { tone: 'wall', x: -8.7, y: 249.5, z: 73.3, hx: 1.05, hy: .55, hz: .05 },
    ...POSTS.map(([x, z]) => box(x, z, .16, .16, 5.8)), ...[-1, 1].map((e) => box(-9.05 + e * 3.75, 83.6, .55, .75, 5.3)), box(1, 129, .6, .6, 1.1),
    box(KIOSKS[8][0], KIOSKS[8][1], 1, 1.5, 2.6), ...CARTS.map(([x, z, turn]) => box(x, z, .45, .9, 1.1, turn * Math.PI / 180)),
  ];
}
