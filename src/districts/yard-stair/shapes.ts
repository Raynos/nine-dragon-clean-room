// The shapes of the way to the freight yard, for a worker (src/zone/city/shapes.ts): the Foundry's last workshops, the gallery over the abyss, the lane and the yard between the low houses, the iron stair.
import { door, shutFront, awning } from '../../look/parts/parts';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { overWay } from '../../look/street/over-way';
import { can, turned, wire } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import type { Flat } from '../../zone/city/railing';
import { DARKWOOD, GREEN, IRON, RUST, STEEL, TIN, TINRED, WHITE, WOOD, YELLOW, figure, strokes } from '../edge-gate-yard/paint';
import { PAVING, SLAB, ribbon } from '../foundry/shapes';
import { DEEP, FLOOR, spot } from '../foundry/where';
import { works } from '../foundry/works';
import { yardLamp } from '../station-road/along';
import { cooling } from './cooling';
import { yard, yardSolids } from './yard';
import { COLUMNS, EDGE, FENCES, FENCE_HIGH, GAPS, LUMPS, STAIR, solids } from './plan';
import { BRIDGE, EAST, FLIGHTS, GALLERY, GROUND, HALF, LANDINGS, NORTH, PIECE, SHOPS, SOUTH, TURN, WEST, beyond } from './where';

const BULB: Paint = { scan: 'plain', tint: [1, .74, .42], glow: .75 }, PATH: Paint = { scan: 'paving-slabs', tint: [.7, .66, .6], grime: .8, wet: .6 }, EARTH: Paint = { scan: 'concrete-stained', tint: [.5, .46, .4], grime: 1, wet: .8 }, BAR: Paint = { ...GREEN, tint: [.42, .62, .52] };
/** a railing of iron pipe: posts, a handrail worn bright and two bars */
function rail(s: Shape, [ax, az]: Flat, [bx, bz]: Flat, y0: number, y1: number): void {
  const long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / 1.3)), at = (t: number, up: number): V3 => [ax + (bx - ax) * t, y0 + (y1 - y0) * t + up, az + (bz - az) * t]; if (long < .1) return;
  s.tube([at(0, 1.05), at(1, 1.05)], .028, STEEL, 6, true); for (const up of [.4, .72]) s.tube([at(0, up), at(1, up)], .015, BAR, 4); for (let i = 0; i <= n; i++) s.tube([at(i / n, -.06), at(i / n, 1.05)], .022, BAR, 5);
}
/** a lamp on a short arm: enamel shade and a warm bulb. Its light hangs `drop` under the arm */
function lampArm(s: Shape, power: number, reach = 9): void {
  s.tube([[0, 0, 0], [0, .16, .3], [0, .1, .62]], .018, IRON, 6); turned(s, [0, -.12, .64], [[.2, 0], [.17, .06], [.06, .17], [0, .19]], GREEN, 14); s.tube([[0, -.13, .64], [0, -.07, .64]], .05, BULB, 8, true); s.lamp({ at: [0, -.3, .68], colour: [1, .68, .36], power, reach, kind: 'lamp' });
}
function street(s: Shape, wet: Shape): void {
  const { from, to } = PIECE; ribbon(wet, from, to, -8.4, -6.2, 0, SLAB); ribbon(wet, from, to, 6.2, 8.4, 0, SLAB); ribbon(wet, from, to, -8.4, 8.4, -.015, SLAB); ribbon(wet, from, to, -6.2, 6.2, 0, PAVING);
  SHOPS.forEach((o, i) => { const a = o.turn * Math.PI / 180; s.at([o.x + Math.sin(a) * DEEP / 2, FLOOR, o.z + Math.cos(a) * DEEP / 2], o.turn, () => works(s, o, i + 61, () => {})); });
  for (const g of GAPS) s.at([g.x, FLOOR, g.z], g.turn, () => { s.box([-g.half, 0, -.1], [g.half, g.high, 0], TIN, { skip: 'yxX' }); for (const y of [.9, 2.4]) s.box([-g.half, y, 0], [g.half, y + .09, .06], IRON, { skip: 'z' }); });
  // the street's end: a kerb of iron with yellow strokes, so that no cart goes over it, and two buffers of old sleepers
  s.at(beyond(0, 0, FLOOR), TURN, () => { s.box([-8.4, -.5, -.02], [8.4, .02, .14], RUST, { bevel: .015 }); s.box([-3.1, 0, -.42], [8.3, .24, -.2], IRON, { bevel: .03 }); for (let i = 0; i < 14; i++) { const x = -2.9 + i * .8; s.quad([x, .02, -.425], [x + .3, .02, -.425], [x + .42, .22, -.425], [x + .12, .22, -.425], YELLOW, { normal: [0, 0, -1] }); }
    for (const x of [2.6, 5.4]) { for (let k = 0; k < 4; k++) s.box([x - 1.05 + k * .03, .24 + k * .22, -.75 + (k % 2) * .03], [x + 1.05 - (k % 3) * .04, .45 + k * .22, -.45], { ...DARKWOOD, tint: [1.1 - k * .1, .8, .62] }, { bevel: .015 }); for (const u of [-.8, .8]) s.box([x + u - .05, 0, -.44], [x + u + .05, 1.25, -.36], IRON); } });
  // cables over the street, and the evening from above, as in its other pieces
  for (const [i, j, sag] of [[0, 4, .8], [1, 5, 1.1], [2, 6, .7], [3, 7, 1]] as const) { const eaves = (k: number): V3 => { const { x, z, turn, high } = SHOPS[k]!, a = turn * Math.PI / 180; return [x + Math.sin(a) * 2.9, FLOOR + high + .1, z + Math.cos(a) * 2.9]; }; wire(s, eaves(i), eaves(j), sag, .024, IRON, 12); }
  s.lamp({ at: spot((from + to) / 2, 0, 11), colour: [.42, .4, .86], power: 160, reach: 26, kind: 'room' });
}
/** planks on iron brackets round the corner house, five steps down to the ground, a lamp at the corner and one at the steps */
function gallery(s: Shape): void {
  const { from, to, wide, steps, run } = GALLERY, r = dice(1713); s.at(beyond(0, 0, FLOOR), TURN + 180, () => {
    // (in this frame +x runs west along the edge, -z out over the abyss)
    const n = Math.round((to - from) / .3), w = (to - from) / n; for (let i = 0; i < n; i++) { const k = .75 + r() * .5; s.box([from + i * w + .006, -.05, -wide - .04 - r() * .06], [from + (i + 1) * w - .006, 0, .02], { ...WOOD, tint: [.86 * k, .66 * k, .48 * k], turn: true }, { bevel: .006 }); }
    for (const z of [-wide + .1, -.14]) s.box([from, -.2, z - .06], [to, -.05, z + .06], RUST, { skip: 'Y' }); for (let i = 0; i <= 6; i++) { const x = from + .15 + (to - from - .3) * i / 6; s.tube([[x, -.14, -wide + .1], [x, -1.7, .06]], .05, IRON, 6); s.box([x - .05, -.2, -wide + .02], [x + .05, -.1, .05], IRON); }
    for (let i = 0; i < steps; i++) { const y = -(FLOOR - GROUND) * (i + 1) / (steps + 1); s.box([to + run * i, y - .06, -wide], [to + run * (i + 1) + .03, y, 0], WOOD, { bevel: .01 }); } for (const z of [-wide + .04, -.1]) s.box([to, -(FLOOR - GROUND), z - .04], [to + .1, -.05, z + .04], RUST);
    s.at([11.2, 2.7, .3], 180, () => lampArm(s, 40, 10));
  });
}
/** the ground of the lane and the yard, and slabs laid from the steps to the foot of the stair */
function ground(s: Shape, wet: Shape): void {
  const r = dice(1642), y = GROUND + .02; for (const [x0, x1, z0, z1] of [[-153.7, -134, 230.9, 241.5], [-168.4, -153.7, 219.4, 236.6]] as const) for (let x: number = x0; x < x1 - .05; x += 2.2) for (let z: number = z0; z < z1 - .05; z += 2.2) { const a = Math.min(x + 2.2, x1), b = Math.min(z + 2.2, z1), k = .78 + r() * .4; wet.quad([x, y, b], [a, y, b], [a, y, z], [x, y, z], { ...EARTH, tint: [.5 * k, .46 * k, .4 * k], wet: .4 + r() * .6 }, { u0: r() * 5, v0: r() * 5 }); }
  const way: Flat[] = [[-137.4, 236.6], [-139.6, 234.2], [-153, 233.3], [-160.5, 233.9], [-166.2, 234.1]]; for (let i = 0; i + 1 < way.length; i++) { const [ax, az] = way[i]!, [bx, bz] = way[i + 1]!, long = Math.hypot(bx - ax, bz - az), n = Math.round(long / 1.02), turn = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI; for (let k = 0; k < n; k++) { const t = (k + .5) / n; s.at([ax + (bx - ax) * t, y, az + (bz - az) * t + (r() - .5) * .12], turn + (r() - .5) * 5, () => s.box([-.47, 0, -.62], [.47, .045, .62], { ...PATH, tint: [.62 + r() * .2, .6 + r() * .16, .55 + r() * .14] }, { bevel: .012, skip: 'y' })); } }
}
/** old tin and doors on posts, and somebody's paint on some of it */
function fences(s: Shape): void {
  FENCES.forEach(([[ax, az], [bx, bz], y, [ix, iz]], i) => { const r = dice(i * 17 + 3), long = Math.hypot(bx - ax, bz - az), a = Math.atan2(-(bz - az), bx - ax), flip = Math.sin(a) * (ix - ax) + Math.cos(a) * (iz - az) < 0; s.at([(ax + bx) / 2, y, (az + bz) / 2], a * 180 / Math.PI + (flip ? 180 : 0), () => {
    for (let x = -long / 2; x < long / 2 - .02;) { const w = Math.min(.85 + r() * .4, long / 2 - x), q = r(); s.box([x, .03 + q * .06, -.03 - q * .03], [x + w - .01, FENCE_HIGH - r() * .3, .02], q < .25 ? TINRED : q < .5 ? { ...GREEN, turn: true } : q < .65 ? WOOD : TIN, { skip: 'y' }); x += w; }
    for (const h of [.5, FENCE_HIGH - .5]) s.box([-long / 2, h, .02], [long / 2, h + .07, .07], IRON); for (let k = 0, n = Math.max(1, Math.round(long / 2.4)); k <= n; k++) s.box([-long / 2 + long * k / n - .05, 0, .01], [-long / 2 + long * k / n + .05, FENCE_HIGH + .08, .1], IRON, { skip: 'y' }); }); });
}
/** What people have put before the low houses. Each on its wall: the middle of the doorway, the way the wall looks (degrees), what is there */
const DOORS: readonly (readonly [x: number, z: number, turn: number, what: 'open' | 'shut' | 'shop', tint: readonly [number, number, number]])[] = [[-144.2, 235.75, 184, 'open', [1.4, .7, .5]], [-148.4, 236.05, 184, 'shop', [.42, .6, .56]], [-150.6, 231.05, 4, 'shut', [.9, 1.3, 1.5]], [-147.2, 230.8, 4, 'open', [.7, 1.1, .8]], [-153.95, 226.9, -86, 'shop', [.7, .42, .34]], [-159.2, 219.65, 3, 'open', [1.2, 1, .5]], [-160.2, 235.98, 177, 'shut', [1.3, .6, .5]]];
function lane(s: Shape): void {
  for (const [x, z, turn, what, tint] of DOORS) s.at([x, GROUND, z], turn, () => { if (what === 'shop') { s.at([0, 0, .2], 0, () => shutFront(s, { wide: 2.4, high: 2.4, tint })); s.at([0, 2.85, .02], 0, () => awning(s, { wide: 2.9, out: 1, drop: .35, tin: true, tint })); } else {
    // (the city's wall has no hole: the doorway stands before it in a porch of brick)
    s.at([0, 0, .16], 0, () => door(s, { open: false, tint })); s.box([-.74, 2.2, 0], [.74, 2.34, .5], RUST, { bevel: .02 }); if (what === 'open') s.at([0, 2.5, .05], 0, () => lampArm(s, 26, 8)); s.box([-.7, 0, .1], [.7, .1, .62], SLAB, { bevel: .02, skip: 'y' }); } });
  LUMPS.forEach(([x, z, hx, hz, high], i) => s.at([x, GROUND, z], 0, () => { if (hx < .35) return can(s, [0, 0, 0], hx, high, i % 2 ? TINRED : GREEN, 16, RUST); const n = Math.round(high / .2); for (let k = 0; k < n; k++) s.box([-hx + .02, k * high / n + .008, -hz + .02], [hx - .02, (k + 1) * high / n - .008, hz - .02], { ...WOOD, tint: [.7 + (k * 37 % 10) / 20, .58, .42] }, { skip: 'y' }); for (const u of [-hx, hx]) for (const v of [-hz, hz]) s.box([u - .04, 0, v - .04], [u + .04, high + .01, v + .04], DARKWOOD); }));
  for (const [x, z, turn] of [[-140.2, 231.4, 0], [-154.6, 235.8, 180], [-161.9, 220.2, 0], [-162.4, 236, 170]] as const) s.at([x, GROUND, z], turn, () => yardLamp(s));
  // at the stair's foot: a board with the yard's height on it and an arrow up, in the yellow of the yard, under a lamp of its own
  s.at([(WEST + EAST) / 2 + 1.1, GROUND + 2.35, SOUTH + 1.75], 0, () => { s.box([-.75, 0, -.03], [.75, .74, .03], IRON, { bevel: .015 }); strokes(s, figure(104), [-.62, .14, .035], .46, .07, YELLOW); s.box([.5, .12, .03], [.57, .5, .045], YELLOW); s.quad([.4, .46, .045], [.67, .46, .045], [.535, .64, .045], [.535, .64, .045], YELLOW, { normal: [0, 0, 1] }); s.at([0, .86, 0], 0, () => lampArm(s, 34, 9)); });
}
/** the stair: treads of chequered iron between two stringers, landings on beams, crossed bars on its outer sides, the number of every second storey, a lamp on every second landing; and the hoist beside it */
function stair(s: Shape): void {
  for (const { x, from, to, y0, y1 } of FLIGHTS) { const n = 18, run = (to - from) / n, up = (y1 - y0) / n, half = HALF + .02; for (let i = 0; i < n; i++) { const z = from + run * i, y = y0 + up * (i + 1); s.box([x - half + .04, y - .045, Math.min(z, z + run) - .02], [x + half - .04, y, Math.max(z, z + run) + .02], RUST, { bevel: .006, top: STEEL }); }
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const at = (t: number, d: number): V3 => [x + e * half, y0 + (y1 - y0) * t + d, from + (to - from) * t], a = i / 6, b = (i + 1) / 6, q: [V3, V3, V3, V3] = [at(a, -.2), at(b, -.2), at(b, .1), at(a, .1)]; for (const w of [-.025, .025]) { const m = q.map(([u, v, k]): V3 => [u + w, v, k]) as [V3, V3, V3, V3]; if ((w > 0) === (to < from)) s.quad(m[0], m[1], m[2], m[3], BAR); else s.quad(m[1], m[0], m[3], m[2], BAR); } } }
  LANDINGS.forEach(({ x0, x1, z0, z1, y }, i) => { s.box([x0, y - .06, z0], [x1, y, z1], RUST, { bevel: .008, top: { ...STEEL, tint: [.24, .23, .22] } }); for (const z of [z0 + .06, z1 - .06]) s.box([x0, y - .24, z - .05], [x1, y - .06, z + .05], BAR); const north = i % 2 === 0, storey = (i + 1) / 2;
    if (north) s.at([x1 - .1, y + 2.35, (z0 + z1) / 2], -90, () => { s.tube([[0, -2.35, 0], [0, 0, 0]], .03, IRON, 6); lampArm(s, i % 4 ? 26 : 34, 9); });
    else if (i < LANDINGS.length - 1) s.at([(WEST + EAST) / 2, y + 1.18, z1 + .03], 180, () => { s.box([-.42, 0, -.02], [.42, .62, .02], IRON, { bevel: .01 }); strokes(s, figure(storey), [storey > 9 ? -.35 : -.17, .1, .025], .42, .06, WHITE); }); });
  s.box([BRIDGE.x0, BRIDGE.y - .06, BRIDGE.z0], [BRIDGE.x1, BRIDGE.y, BRIDGE.z1], RUST, { bevel: .008, top: { ...STEEL, tint: [.24, .23, .22] } }); for (const x of [BRIDGE.x0 + .1, BRIDGE.x1 - .06]) s.box([x - .06, BRIDGE.y - .28, BRIDGE.z0], [x + .06, BRIDGE.y - .06, BRIDGE.z1], BAR);
  for (const [x, z] of COLUMNS) { s.box([x - .09, GROUND - .1, z - .09], [x + .09, BRIDGE.y - .06, z + .09], BAR, { bevel: .015 }); s.box([x - .24, GROUND, z - .24], [x + .24, GROUND + .16, z + .24], SLAB, { bevel: .03, skip: 'y' }); }
  // crossed bars on both outer sides, a storey each, outside the railings
  for (const x of [COLUMNS[0]![0] - .1, COLUMNS.at(-1)![0] + .1]) for (let i = 0; i < FLIGHTS.length; i++) { const y0 = GROUND + (BRIDGE.y - GROUND) * i / 12, y1 = GROUND + (BRIDGE.y - GROUND) * (i + 1) / 12, z = i % 2 ? [NORTH, SOUTH] : [SOUTH, NORTH]; if (i) s.tube([[x, y0, z[0]!], [x, y1, z[1]!]], .03, RUST, 5); s.box([x - .04, y1 - .16, NORTH - 1.6], [x + .04, y1 - .06, SOUTH + 1.6], BAR); }
  // the hoist: a beam from the yard's height, a chain down into the yard, and a crate of bed frames on its hook, three storeys up. Goods go up this way, and people on foot
  const X = -161.4, Z = 229.9, top = BRIDGE.y - 1.4, load = GROUND + 9.6; s.box([EAST + HALF, top, Z - .12], [X + .5, top + .3, Z + .12], IRON, { bevel: .02 }); s.tube([[EAST + HALF + .1, top - 2.6, Z], [X, top, Z]], .06, IRON, 6); turned(s, [X, top - .42, Z], [[0, 0], [.2, .04], [.2, .14], [0, .18]], STEEL, 16); for (const u of [-.06, .06]) s.tube([[X + u, top - .3, Z], [X + u, load + 1.5, Z]], .014, STEEL, 4);
  s.tube([[X, load + 1.5, Z], [X, load + 1.3, Z], [X + .08, load + 1.2, Z], [X, load + 1.12, Z]], .025, RUST, 6); for (const u of [-.9, .9]) for (const v of [-.55, .55]) s.tube([[X, load + 1.14, Z], [X + u, load + .72, Z + v]], .012, STEEL, 4); for (let k = 0; k < 5; k++) s.box([X - 1, load + k * .15, Z - .6], [X + 1, load + k * .15 + .09, Z + .6], k % 2 ? RUST : IRON, { bevel: .01 });
}
export const shapes: Shapes = () => {
  const end = new Shape(), climb = new Shape(), wet = new Shape(); street(end, wet); gallery(end); for (const [a, b, y0, y1] of EDGE) rail(end, a, b, y0, y1); ground(end, wet); fences(end); lane(end); stair(climb); const forge = new Shape(); yard(forge); for (const [a, b, y0, y1] of STAIR) rail(climb, a, b, y0, y1);
  const shade = SHOPS.map((o) => { const a = o.turn * Math.PI / 180, back = o.kind === 'shut' ? 0 : 1.4; return { x: o.x - Math.sin(a) * back, y: FLOOR + o.high / 2, z: o.z - Math.cos(a) * back, hx: o.wide / 2, hy: o.high / 2, hz: DEEP / 2 - back, yaw: a }; });
  const way = [148, 154, 160, 166].map((u) => ({ at: spot(u, -1.5), free: 6 })), lens = overWay([end], shade, way);
  // Back fittings and flush running plates add no camera or moving bodies.
  cooling(end, wet);
  return { look: { shapes: { 'the street\'s end': end, 'the iron stair': climb, 'the pot in the yard': forge }, wet, lens }, lamps: [/* (the pot's first: the iron flower brightens it, look.ts) */ ...forge.lamps, ...end.lamps, ...climb.lamps], prints: [], solids: shade, ground: { solids: [...solids(), ...yardSolids()] } };
};
