// The first garden's stone and wood: its floor, the white wall with the round red gate, the balustrade over the drop, the tea house, the garden stair, the block under
// the upper landing, the water in its channel, and lanterns at knee height. Only drawn here; what is solid is in shapes.ts.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { painted, plain, turned } from '../../look/things/make';
import { WICKET } from './climb';
import { DOOR, BRIDGE, END, GARDEN, GATE, LAWNS, PATH, PIER, RILL, STAIR, TEA, TOP, Y, type Rect } from './where';

const WHITE: Paint = { scan: 'concrete-cast', tint: [2, 1.98, 1.9], wet: .2, grime: .35 }, /** lime wash, done again every spring */ WALL = plain([.8, .79, .73], { wet: .12, grime: .3 }), SLAB: Paint = { scan: 'paving-slabs', tint: [1.5, 1.48, 1.42], wet: .3, grime: .5 }, GRAVEL: Paint = { scan: 'concrete-stained', tint: [1.45, 1.38, 1.22], wet: .2, grime: .5 },
  TILE: Paint = { scan: 'roof-tiles', tint: [.62, .8, .74], wet: .4, grime: .5 }, RED = painted([.34, .035, .02], { wet: .55 }), WOOD: Paint = { scan: 'wood-dark', tint: [1.25, .82, .6], wet: .35, grime: .3 }, BRASS = plain([.62, .43, .16], { metal: 1, wet: .7 }), PAPER = plain([1, .84, .6], { glow: .22 }), /** the sky lies in it */ WATER = plain([.15, .17, .2], { metal: .9, wet: .96, grime: 0 });
/** what grows between the slabs of the path, and the slabs: four stones, none quite like the next */
const MOSS = plain([.09, .15, .035], { wet: .1, grime: .4 }), STONES: readonly Paint[] = ([[1.56, 1.4, 1.24], [1.86, 1.68, 1.46], [1.32, 1.24, 1.18], [1.72, 1.56, 1.34]] as const).map((tint) => ({ scan: 'concrete-cast', tint, wet: .3, grime: .3 }));

/** a level strip, its picture laid as the city's metres run */
const flat = (s: Shape, { x0, x1, z0, z1 }: Rect, y: number, paint: Paint): void => { if (x1 - x0 > .01 && z1 - z0 > .01) s.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], paint, { normal: [0, 1, 0], uv: [[x0, z1], [x1, z1], [x1, z0], [x0, z0]] }); };
/** `r` without the holes, in strips */
export function without(r: Rect, holes: readonly Rect[]): Rect[] {
  let out = [r]; for (const h of holes) out = out.flatMap((q) => { const a = Math.max(q.x0, h.x0), b = Math.min(q.x1, h.x1), c = Math.max(q.z0, h.z0), d = Math.min(q.z1, h.z1); return a >= b || c >= d ? [q] : [{ ...q, z1: c }, { ...q, z0: d }, { ...q, x1: a, z0: c, z1: d }, { ...q, x0: b, z0: c, z1: d }].filter((p) => p.x1 - p.x0 > .001 && p.z1 - p.z0 > .001); }); return out;
}
/** a finger over the city's floor: its bridge runs on into the garden, as high as the garden is, and stays drawn */
const LAID = Y + .01;
/** the path's slabs, four side by side, each row laid by itself, with a finger of moss between them */
function slabs(s: Shape): void {
  const { x0, x1, z0, z1 } = PATH, rows = 4, deep = (z1 - z0) / rows, gap = .02; let k = 0;
  for (let row = 0; row < rows; row++) for (let x = x0; x < x1 - .02; k++) { const long = .8 + .4 * Math.abs(Math.sin(k * 12.9 + row * 4.1)), to = x1 - x - long < .5 ? x1 : x + long; flat(s, { x0: x + gap, x1: to - gap, z0: z0 + row * deep + gap, z1: z0 + (row + 1) * deep - gap }, LAID + .012, STONES[Math.floor(Math.abs(Math.sin(k * 7.3 + row)) * 3.999)]!); x = to; }
}
/** gravel, slabs on the ways, a stone edge round each lawn, and the rim one sees from outside */
export function floor(wet: Shape, s: Shape): void {
  const { x0, x1, z0, z1 } = GARDEN, ways: Rect[] = [PATH, { x0, x1, z0, z1: -141.7 }, { x0: x0, x1: 208.4, z0: -141.7, z1: -125.45 }, { x0: 225.6, x1: STAIR.rail[0], z0: -141.7, z1: TEA.z0 }], rill: Rect = { x0: RILL.x0, x1: RILL.x1, z0: RILL.z - RILL.wide / 2, z1: RILL.z + RILL.wide / 2 }, ground = GARDEN, lawns = LAWNS;
  for (const w of ways) for (const q of without(w, [rill])) flat(wet, q, LAID, w === PATH ? MOSS : SLAB); slabs(wet);
  for (const q of without(ground, [...lawns, ...ways, rill])) flat(wet, q, LAID, GRAVEL);
  for (const l of lawns) { const e = .11; for (const [a, b, c, d] of [[l.x0 - e, l.z0 - e, l.x1 + e, l.z0], [l.x0 - e, l.z1, l.x1 + e, l.z1 + e], [l.x0 - e, l.z0, l.x0, l.z1], [l.x1, l.z0, l.x1 + e, l.z1]] as const) s.box([a, Y - .02, b], [c, Y + .045, d], WHITE, { bevel: .012, skip: 'y' }); }
  s.box([x0 - .12, Y - .62, z0 - .12], [x1 + .12, Y - .004, z1 + .12], WHITE, { skip: 'Yy' }); s.box([x0 - .24, Y - .2, z0 - .24], [x1 + .24, Y - .006, z0], WHITE, { bevel: .03 }); s.box([x0 - .24, Y - .2, z1], [x1 + .24, Y - .006, z1 + .24], WHITE, { bevel: .03 }); s.box([x0 - .24, Y - .2, z0], [x0, Y - .006, z1], WHITE, { bevel: .03 }); s.box([x1, Y - .2, z0], [x1 + .24, Y - .006, z1], WHITE, { bevel: .03 });
  // the channel: two stone lips, the water between them just over the city's own slab (which is as high as the garden and would hide it), a basin under the spout, and at the edge it runs out over the drop
  const { z, wide } = RILL, h = wide / 2; for (const e of [-1, 1]) s.box([RILL.x0, Y - .1, z + (e > 0 ? h : -h - .1)], [RILL.x1, Y + .06, z + (e > 0 ? h + .1 : -h)], WHITE, { bevel: .01, skip: 'y' }); flat(wet, { x0: RILL.x0, x1: RILL.x1, z0: z - h, z1: z + h }, RILL.y, WATER);
  s.at([RILL.x1 + .35, Y, z], 0, () => { turned(s, [0, 0, 0], [[.42, 0], [.46, .1], [.46, .42], [.4, .45], [.36, .4], [.34, .3]], WHITE, 20); turned(wet, [0, .33, 0], [[.36, 0], [0, .001]], WATER, 20); s.tube([[.55, 0, 0], [.55, .85, 0], [.42, .95, 0], [.12, .82, 0]], .035, plain([.3, .4, .13], { wet: .5 }), 8, true); });
}
const BALUSTER: readonly (readonly [number, number])[] = [[.075, 0], [.075, .05], [.045, .09], [.07, .24], [.05, .42], [.035, .52], [.055, .56], [.075, .6], [.075, .64]];
/** whose the post at an end is, where two of them meet in a corner: one draws it on the corner, the other none */
export type Corner = 'mine' | 'theirs' | undefined;
/** a stone balustrade from one place to another, one metre high */
export function balustrade(s: Shape, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], y: number = Y, corners: readonly [Corner, Corner] = [undefined, undefined]): void {
  const long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, bays = Math.max(1, Math.round(long / 3.1)), step = long / bays;
  s.at([ax, y, az], turn, () => {
    s.box([0, 0, -.13], [long, .15, .13], WHITE, { bevel: .015, skip: 'y' }); s.box([0, .79, -.15], [long, .97, .15], WHITE, { bevel: .03 });
    for (let i = 0; i <= bays; i++) { const c = i === 0 ? corners[0] : i === bays ? corners[1] : undefined; if (c === 'theirs') continue; const x = c ? i * step : Math.min(long - .17, Math.max(.17, i * step)); s.box([x - .17, 0, -.17], [x + .17, 1.05, .17], WHITE, { bevel: .015, skip: 'y' }); s.box([x - .21, 1.05, -.21], [x + .21, 1.13, .21], WHITE, { bevel: .02 }); if (i % 2 === 0) turned(s, [x, 1.13, 0], [[.1, 0], [.06, .04], [.13, .14], [.12, .22], [.05, .3], [0, .33]], WHITE, 10); }
    for (let i = 0; i < bays; i++) { const n = Math.max(1, Math.round((step - .4) / .27)); for (let k = 0; k < n; k++) turned(s, [i * step + .2 + (step - .4) * (k + .5) / n, .15, 0], BALUSTER, WHITE, 7); }
  });
}
/** the coping of a garden wall: a little roof of green tiles, `long` along x, its middle at the wall's */
function coping(s: Shape, long: number, y: number, half: number): void {
  for (const e of [-1, 1]) { const a: V3 = [e < 0 ? long : 0, y, e * (half + .24)], b: V3 = [e < 0 ? 0 : long, y, e * (half + .24)], c: V3 = [b[0], y + .3, 0], d: V3 = [a[0], y + .3, 0]; s.quad(a, b, c, d, TILE); } s.box([-.06, y - .05, -half - .2], [long + .06, y, half + .2], WHITE, { bevel: .01 }); s.tube([[-.1, y + .32, 0], [long + .1, y + .32, 0]], .075, TILE, 8, true);
}
/** a white garden wall with its tiles */
export function wall(s: Shape, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high: number, half = .16): void {
  const long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI;
  s.at([ax, Y, az], turn, () => { s.box([0, 0, -half - .04], [long, .4, half + .04], WHITE, { bevel: .015, skip: 'y' }); s.box([0, .4, -half], [long, high, half], WALL, { skip: 'yY' }); coping(s, long, high, half); });
}
/** the wall with the round gate. `shut`: its two red leaves stand closed in it */
export function gate(s: Shape, shut: boolean): void {
  const { x, thick, z0, z1, high, up, r } = GATE, h = thick / 2, mid = BRIDGE.z, N = 40;
  s.at([x, Y, mid], 90, () => { // here x runs to the north's other side: x = mid - z, and +z looks into the garden
    const a = mid - z1, b = mid - z0, y = (u: number): number => Math.sqrt(Math.max(0, r * r - u * u));
    s.box([a, 0, -h], [-r, high, h], WALL, { skip: 'yY' }); s.box([r, 0, -h], [b, high, h], WALL, { skip: 'yY' });
    for (const e of [-1, 1]) for (let i = 0; i < N; i++) { const p = -r + 2 * r * i / N, q = -r + 2 * r * (i + 1) / N, P = up + y(p), Q = up + y(q), face = (c: V3, d: V3, f: V3, g: V3): void => { if (e > 0) s.quad(c, d, f, g, WALL, { uv: [[c[0], c[1]], [d[0], d[1]], [f[0], f[1]], [g[0], g[1]]] }); else s.quad(d, c, g, f, WALL, { uv: [[d[0], d[1]], [c[0], c[1]], [g[0], g[1]], [f[0], f[1]]] }); }; face([p, P, e * h], [q, Q, e * h], [q, high, e * h], [p, high, e * h]); const lp = Math.max(0, up - y(p)), lq = Math.max(0, up - y(q)); if (lp + lq > .001) face([p, 0, e * h], [q, 0, e * h], [q, lq, e * h], [p, lp, e * h]); }
    // the ring of white stone in it, from the floor round to the floor
    const from = Math.asin(-up / r), ring = Array.from({ length: 49 }, (_, i): V3 => { const t = from + (Math.PI - 2 * from) * i / 48; return [Math.cos(t) * r, up + Math.sin(t) * r, 0]; }); s.sweep([[-.14, -h - .07], [.06, -h - .07], [.06, h + .07], [-.14, h + .07]], ring, WHITE);
    s.box([a - .06, 0, -h - .08], [-r - .1, .42, h + .08], WHITE, { bevel: .015, skip: 'y' }); s.box([r + .1, 0, -h - .08], [b + .06, .42, h + .08], WHITE, { bevel: .015, skip: 'y' }); s.box([-1.3, 0, -h - .12], [1.3, .05, h + .12], WHITE, { bevel: .015, skip: 'y' });
    s.at([a, 0, 0], 0, () => { coping(s, b - a, high, h); });
    if (shut) for (const e of [-1, 1]) {
      const n = 18, d = .05, R = r - .07; for (let i = 0; i < n; i++) { const p = e * (.012 + (R - .012) * i / n), q = e * (.012 + (R - .012) * (i + 1) / n), yy = (u: number): readonly [number, number] => { const k = Math.sqrt(Math.max(0, R * R - u * u)); return [Math.max(.05, up - k), up + k]; }, [pl, ph] = yy(p), [ql, qh] = yy(q), [l, m] = e > 0 ? [[p, pl, ph], [q, ql, qh]] as const : [[q, ql, qh], [p, pl, ph]] as const; s.quad([l[0], l[1], d], [m[0], m[1], d], [m[0], m[2], d], [l[0], l[2], d], RED); s.quad([m[0], m[1], -d], [l[0], l[1], -d], [l[0], l[2], -d], [m[0], m[2], -d], RED); }
      // five rows of brass studs, and a ring in a plate where the leaves meet
      for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const px = e * (.24 + i * .32), py = .35 + j * .36; if (Math.hypot(px, py - up) < R - .16 && (i || Math.abs(py - 1.4) > .3)) turned(s, [px, py, d], [[.034, 0], [.03, .012]], BRASS, 6); }
      s.at([e * .24, 1.4, d], 0, () => { s.box([-.09, -.12, 0], [.09, .12, .02], BRASS, { bevel: .008 }); s.tube(Array.from({ length: 13 }, (_, i): V3 => [Math.sin(i * Math.PI / 6) * .1, -.09 + Math.cos(i * Math.PI / 6) * .1, .035]), .012, BRASS, 6); });
    }
  });
}
/** a roof of green tiles whose eaves sweep up at the corners. `e`: how far its four sides stand out from the walls, west, east, south, north */
export function sweptRoof(s: Shape, { x0, x1, z0, z1 }: Rect, y: number, rise: number, e: readonly [number, number, number, number]): void {
  const cx = (x0 + x1) / 2, a0 = x0 - e[0], a1 = x1 + e[1], c0 = z0 - e[2], c1 = z1 + e[3], hip = Math.min(cx - a0, a1 - cx) * .95, M = 7, N = 14;
  const at = (side: number, u: number, t: number): V3 => { // u along the eave, t from the eave to the ridge
    const lift = .55 * Math.abs(2 * u - 1) ** 5 * (1 - t) ** 3, up = y + rise * (t * .55 + t * t * .45) + lift, zA = c0 + hip * t, zB = c1 - hip * t;
    return side === 0 ? [a0 + (cx - a0) * t, up, zA + (zB - zA) * u] : side === 1 ? [a1 + (cx - a1) * t, up, zB + (zA - zB) * u] : side === 2 ? [(a1 + (cx - a1) * t) + ((a0 + (cx - a0) * t) - (a1 + (cx - a1) * t)) * u, up, zA] : [(a0 + (cx - a0) * t) + ((a1 + (cx - a1) * t) - (a0 + (cx - a0) * t)) * u, up, zB]; };
  for (let side = 0; side < 4; side++) { const long = side < 2 ? c1 - c0 : a1 - a0, slope = side < 2 ? 4.2 : 4.4;
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = i / N, q = (i + 1) / N, t = j / M, v = (j + 1) / M; s.quad(at(side, p, t), at(side, q, t), at(side, q, v), at(side, p, v), TILE, { uv: [[p * long, t * slope], [q * long, t * slope], [q * long, v * slope], [p * long, v * slope]] }); }
    // under the eave: dark boards, and a round tile at the end of each row
    for (let i = 0; i < N; i++) { const a = at(side, i / N, 0), b = at(side, (i + 1) / N, 0), low = (q: V3): V3 => [q[0], q[1] - .12, q[2]]; s.quad(low(a), low(b), b, a, WOOD); const into = (q: V3): V3 => [q[0] + (cx - q[0]) * .4, y - .1, q[2] + ((c0 + c1) / 2 - q[2]) * .25]; s.quad(into(a), into(b), low(b), low(a), WOOD); }
    s.tube(Array.from({ length: M + 1 }, (_, j) => { const [px, py, pz] = at(side, 0, j / M); return [px, py + .05, pz] as V3; }), .09, TILE, 7, true); }
  const [, ry] = at(0, 0, 1); s.tube([[cx, ry + .1, c0 + hip - .2], [cx, ry + .1, c1 - hip + .2]], .14, TILE, 8, true);
}
/** the tea house's walls and roof; its front and what stands before it are of the art set (things.ts) */
export function teaHouse(s: Shape): void {
  const { x0, x1, z0, z1, high } = TEA, mid = (z0 + z1) / 2, H = Y + high;
  s.box([x0 - .02, Y, z0 - .02], [x1 + .02, Y + .45, z1 + .02], WHITE, { bevel: .02, skip: 'y' }); s.box([x0, Y + .45, z0], [x1, H, z1], WALL, { skip: 'yY' });
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1], [x0, mid - 2.35], [x0, mid + 2.35]] as const) s.box([x - .12, Y, z - .12], [x + .12, H, z + .12], WOOD, { bevel: .015, skip: 'yY' });
  s.box([x0 - .1, H - .3, z0 - .1], [x1 + .06, H, z1 + .1], WOOD, { skip: 'yY' });
  // round windows with paper behind their bars, two to the garden and one at each end
  const round = (at: V3, turn: number, r: number): void => s.at(at, turn, () => { turned_(s, r); }); round([x0, Y + 1.95, mid - 3.42], -90, .62); round([x0, Y + 1.95, mid + 3.42], -90, .62); round([229.6, Y + 1.95, z0], 180, .8); round([229.6, Y + 1.95, z1], 0, .8);
  sweptRoof(s, { x0, x1, z0, z1 }, H + .08, 2.1, [1.7, .22, 1.1, .3]);
  // posts under the wide eave, and two paper lanterns
  for (const z of [z0 - .3, mid - 2.6, mid + 2.6, z1 - .1]) { s.tube([[x0 - 1.35, Y, z], [x0 - 1.35, H + .02, z]], .085, RED, 10); turned(s, [x0 - 1.35, Y, z], [[.17, 0], [.17, .12], [.1, .2]], WHITE, 12); } s.box([x0 - 1.43, H - .16, z0 - .4], [x0 - 1.27, H + .04, z1], RED);
  for (const z of [mid - 2.6, mid + 2.6]) lantern(s, [x0 - 1.35, H - .85, z + (z < mid ? .5 : -.5)]);
}
function turned_(s: Shape, r: number): void { // a round window on a wall that looks to +z
  const c = Array.from({ length: 25 }, (_, i): V3 => [Math.cos(i * Math.PI / 12) * r, Math.sin(i * Math.PI / 12) * r, .03]); s.sweep([[-.07, -.05], [.07, -.05], [.07, .08], [-.07, .08]], c, WOOD);
  const n = s.point([0, 0, .02], [0, 0, 1], 0, 0, PAPER), e = c.map(([x, y]) => s.point([x, y, .02], [0, 0, 1], x, y, PAPER)); for (let i = 0; i < 24; i++) s.tri(n, e[i]!, e[i + 1]!);
  for (const k of [-.5, 0, .5]) { const l = Math.sqrt(1 - k * k) * r; s.box([k * r - .018, -l, .03], [k * r + .018, l, .06], WOOD, { skip: 'yYz' }); s.box([-l, k * r - .018, .03], [l, k * r + .018, .062], WOOD, { skip: 'xXz' }); }
}
function lantern(s: Shape, at: V3): void { s.at(at, 0, () => { s.tube([[0, .5, 0], [0, .85, 0]], .008, WOOD, 4); turned(s, [0, 0, 0], [[.1, .02], [.17, .08], [.22, .22], [.22, .32], [.17, .44], [.1, .5]], PAPER, 14); for (const y of [0, .49]) turned(s, [0, y, 0], [[.11, 0], [.11, .035], [0, .04]], WOOD, 12); s.lamp({ at: [0, .2, 0], colour: [1, .74, .46], power: 26, reach: 8, kind: 'lamp' }); }); }
/** a stone lantern at knee height */
export function stoneLantern(s: Shape, x: number, z: number): void {
  s.at([x, Y, z], 30, () => { turned(s, [0, 0, 0], [[.2, 0], [.2, .08], [.1, .14], [.085, .42], [.17, .5], [.17, .54]], WHITE, 6); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s.box([Math.cos(a) * .13 - .02, .54, Math.sin(a) * .13 - .02], [Math.cos(a) * .13 + .02, .74, Math.sin(a) * .13 + .02], WHITE, { skip: 'yY' }); } turned(s, [0, .54, 0], [[.08, 0], [.09, .1], [.07, .2]], PAPER, 8); turned(s, [0, .74, 0], [[.3, 0], [.29, .04], [.12, .15], [.05, .17], [.06, .22], [0, .27]], WHITE, 6); s.lamp({ at: [0, .64, 0], colour: [1, .71, .36], power: 20, reach: 14, kind: 'lamp' }); });
}
/** the stair along the east edge, stone steps between two solid sides, and the block under the upper landing with a blind arch in its face */
export function stairs(s: Shape): void {
  const { x, wide, flights, landing } = STAIR, a = x - wide / 2, b = x + wide / 2;
  for (const { z, y, n } of flights) {
    const rise = (y[1] - y[0]) / n, deep = (z[1] - z[0]) / n; for (let i = 0; i < n; i++) s.box([a, Math.max(y[0] - .5, y[0] + rise * i - .3), z[0] + deep * i], [b, y[0] + rise * (i + 1), z[0] + deep * (i + 1) + .04], WHITE, { skip: 'yZ', bevel: i % 1 });
    for (const q of STAIR.rail) { const t = .09, lo = (k: number): V3 => [q, y[k]! - .35, z[k]!], hi = (k: number): V3 => [q, y[k]! + .82, z[k]!]; for (const e of [-1, 1]) { const o = (p: V3): V3 => [p[0] + e * t, p[1], p[2]], [c, d] = e > 0 ? [1, 0] : [0, 1]; s.quad(o(lo(c)), o(lo(d)), o(hi(d)), o(hi(c)), WALL); } s.sweep([[-.14, 0], [.14, 0], [.14, .12], [-.14, .12]], [hi(0), hi(1)], WHITE, { ends: true }); }
  }
  // closed below on the garden's side: a white wall that climbs with the steps
  const [f, g] = flights; s.quad([a - .09, Y, f.z[0]], [a - .09, Y, f.z[1]], [a - .09, f.y[1], f.z[1]], [a - .09, Y + .02, f.z[0]], WALL, { normal: [-1, 0, 0] }); s.quad([a - .09, Y, g.z[0]], [a - .09, Y, g.z[1]], [a - .09, g.y[1], g.z[1]], [a - .09, g.y[0], g.z[0]], WALL, { normal: [-1, 0, 0] });
  s.box([a - .1, Y, landing.z0], [b + .1, landing.y, landing.z1], WALL, { skip: 'yY' }); flat(s, { x0: a - .1, x1: b + .1, z0: landing.z0, z1: landing.z1 }, landing.y + .002, SLAB);
  const { x0, x1, z0, z1 } = PIER, top = TOP - .6; s.box([x0, Y, z0], [x1, top, z1], WALL, { skip: 'yY' }); s.box([x0 - .06, Y, z0 - .06], [x1 + .06, Y + .7, z1 + .06], WHITE, { bevel: .03, skip: 'y' }); s.box([x0 - .1, Y + 4.7, z0 - .1], [x1 + .1, Y + 4.95, z1 + .1], WHITE, { bevel: .03 });
  for (const [px, pz] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]] as const) for (let i = 0; i < 17; i++) { const k = i % 2 ? .28 : .4; s.box([px - k * (px > 230 ? 1 : .1), Y + .7 + i * .49, pz - k * (pz > -119 ? 1 : .1)], [px + k * (px > 230 ? .1 : 1), Y + 1.17 + i * .49, pz + k * (pz > -119 ? .1 : 1)], WHITE, { bevel: .012 }); }
  s.at([x0, Y, (z0 + z1) / 2], -90, () => { const r = 1.25, arc = Array.from({ length: 17 }, (_, i): V3 => [Math.cos(i * Math.PI / 16) * r, 2 + Math.sin(i * Math.PI / 16) * r, .02]); s.sweep([[-.02, -.06], [.24, -.06], [.24, .12], [-.02, .12]], [[r, .7, .02], ...arc, [-r, .7, .02]], WHITE); });
  // the landing over it, with its rail: open where the stair comes up, and to the north where the footbridge begins
  s.box([227.7, top, -122.8], [235.9, TOP, -117.72], WHITE, { bevel: .03, skip: 'Y' }); flat(s, { x0: 227.7, x1: 235.9, z0: -122.8, z1: -117.72 }, TOP + .002, SLAB); for (const { from, to, y } of UPPER) balustrade(s, from, to, y);
}
/** where the balustrades and the walls round the garden run */
/** the railings above: on the half landing's outer side, and round the upper landing, open where the stair comes up and where the footbridge begins. The city has nothing solid there */
export const UPPER: readonly { from: readonly [number, number]; to: readonly [number, number]; y: number }[] = [
  { from: [STAIR.rail[1] + .02, STAIR.landing.z1 + .1], to: [STAIR.rail[1] + .02, STAIR.landing.z0 - .1], y: STAIR.landing.y }, { from: [227.9, -122.65], to: [227.9, -117.9], y: TOP }, { from: [227.9, -122.65], to: [233.05, -122.65], y: TOP }, { from: [235.75, -122.65], to: [235.75, -117.9], y: TOP }, { from: [230.9, -117.9], to: [235.75, -117.9], y: TOP },
];
export const RAILS: readonly (readonly [readonly [number, number], readonly [number, number]])[] = [[[206.3, -143.2], [206.3, /* (up to the wicket of the gardeners' stair) */ WICKET.z0 - .1]], [[206.3, GATE.z1 + .1], [206.3, -116.1]], [[206.3, -143.2], [235.2, -143.2]], [[235.2, -143.2], [235.2, -140.1]]];
export const WALLS: readonly { from: readonly [number, number]; to: readonly [number, number]; high: number }[] = [{ from: [206.1, -115.8], to: [228.1, -115.8], high: 2.9 }];
/** six plain boards, two battens and a latch, in a frame of stone, with a worn step before it */
function gardenersDoor(s: Shape): void {
  const { x, z, half, high } = DOOR; s.at([x, Y, z], 180, () => {
    for (const e of [-1, 1]) s.box([e * (half + .07) - .07, 0, -.02], [e * (half + .07) + .07, high + .14, .1], WHITE, { bevel: .015, skip: 'y' }); s.box([-half - .2, high, -.02], [half + .2, high + .16, .13], WHITE, { bevel: .015 }); s.box([-half - .1, 0, 0], [half + .1, .07, .42], WHITE, { bevel: .02, skip: 'y' });
    for (let i = 0; i < 6; i++) { const w = 2 * half / 6; s.box([-half + i * w + .006, .07, 0], [-half + (i + 1) * w - .006, high, .045], WOOD, { bevel: .006 }); } for (const y of [.42, 1.6]) s.box([-half + .03, y, .045], [half - .03, y + .12, .07], WOOD, { bevel: .006 }); s.box([half - .2, 1.02, .045], [half - .06, 1.06, .1], BRASS); s.box([half - .16, .95, .045], [half - .1, 1.13, .06], BRASS);
  });
}
const CORNERS: readonly (readonly [Corner, Corner])[] = [['mine', undefined], [undefined, undefined], ['theirs', 'mine'], ['theirs', undefined]];
export function edges(s: Shape): void { RAILS.forEach(([a, b], i) => { balustrade(s, a, b, Y, CORNERS[i]); }); for (const w of WALLS) wall(s, w.from, w.to, w.high); s.box([END.x0, Y, END.z0], [END.x1, Y + END.high, END.z1], WALL, { skip: 'yY' }); s.box([END.x0 - .06, Y + END.high, END.z0], [END.x1 + .06, Y + END.high + .12, END.z1 + .06], WHITE, { bevel: .03 }); gardenersDoor(s); }
