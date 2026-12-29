// The wheel makers' houses, their stairs and roofs, the halls under the terraces, the yard under the tower and the lower walk, as they are drawn and as they stop him. The measures are in where.ts.
import type { Solid } from '../../core/place';
import { FOUNDRY, type FoundryName } from '../../look/catalogue/foundry';
import { PUMP, type PumpName } from '../../look/catalogue/pump';
import { WORKSHOP, type WorkshopName } from '../../look/catalogue/workshop';
import type { Trade } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { GOLD, KERB, RED, WARM } from '../quarter';
import { BEHIND, BRIDGE, CEIL, COUNT, DRY, F1, FLIGHTS, HOLES, LEAP, LOFT, LOW, ON, R, STRIP, T, TEA, WALK, WALLS, WHEEL, WIND, Y, YARD, headOf, pieces, slabOf, stepsOf, type Rect, type Six, type Wall } from './where';

const IRON: Paint = { scan: 'metal-green', tint: [.42, .6, .52], wet: .5, grime: .7 }, DARK: Paint = { scan: 'metal-green', tint: [.2, .22, .22], wet: .5, grime: .8 }, PLANK: Paint = { scan: 'wood-planks', tint: [.95, .74, .5], wet: .3, grime: .5 }, OLD: Paint = { scan: 'wood-planks', tint: [.62, .5, .38], wet: .3, grime: .8 }, SAIL: Paint = { scan: 'plaster-pink', tint: [1.2, .42, .2], grime: .3 }, RAW: Paint = { scan: 'plaster-pink', tint: [1.15, 1, .78], grime: .3 }, SLATE: Paint = { scan: 'concrete-stained', tint: [.62, .62, .6], wet: .4, grime: .8 };
const plaster = (tint: V3): Paint => ({ scan: 'plaster-pink', tint, wet: .4, grime: .7 }), OUTSIDE: Record<Wall['paint'], Paint> = { loft: plaster([.95, .62, .3]), tea: plaster([.42, .72, .62]), shed: { scan: 'metal-sheet', tint: [.7, .62, .52], wet: .5, grime: .8 }, inner: plaster([.8, .7, .54]) }, INSIDE: Record<Wall['paint'], Paint> = { loft: plaster([.92, .78, .56]), tea: plaster([.78, .82, .66]), shed: plaster([.74, .66, .54]), inner: plaster([.74, .66, .54]) };
const solid = ([x0, x1, y0, y1, z0, z1]: Six, tone: 'wall' | 'floor' = 'wall'): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
const draw = (s: Shape, [x0, x1, y0, y1, z0, z1]: Six, p: Paint, o = {}): void => { s.box([x0, y0, z0], [x1, y1, z1], p, o); };

/** a floor with its openings left out: strips along z before, beside and after each */
function floorOf([x0, x1, z0, z1]: Rect, y0: number, y1: number, holes: readonly Rect[]): Six[] {
  const [h, ...more] = holes; if (!h) return x1 - x0 > .01 && z1 - z0 > .01 ? [[x0, x1, y0, y1, z0, z1]] : [];
  return ([[x0, x1, z0, h[2]], [x0, x1, h[3], z1], [x0, h[0], h[2], h[3]], [h[1], x1, h[2], h[3]]] as Rect[]).flatMap((r) => floorOf(r, y0, y1, more.filter((m) => m[0] < r[1] && m[1] > r[0] && m[2] < r[3] && m[3] > r[2])));
}
const over = (r: Rect, y: number): Rect[] => HOLES.filter((h) => h.y === y && h.rect[0] >= r[0] && h.rect[1] <= r[1] && h.rect[2] >= r[2] && h.rect[3] <= r[3]).map((h) => h.rect);
const FLOORS = (): { at: Six; up: number }[] => [LOFT, TEA].flatMap((r) => [...floorOf(r, F1 - .35, F1, over(r, F1)).map((at) => ({ at, up: 1 })), ...floorOf(r, R - .3, R, over(r, R)).map((at) => ({ at, up: 2 }))]);
const BOARDS: readonly Six[] = [[WIND[0] - T, WIND[1] + T, Y - .3, Y, WIND[2] - T, WIND[3] + T], [COUNT[0] - T, COUNT[1] + T, Y - .3, Y, WIND[3] + T, COUNT[3] + T]];
/** Two lower sills across the alley from one another. A run stops here and a jump still clears both. */
const PARAPETS = (): Six[] => [LOFT, TEA].flatMap(([x0, x1, z0, z1], i): Six[] => {
  const top = R + .9, row = (z: number, alley: boolean): Six[] => alley ? [
    [x0, LEAP.x - LEAP.half, R, top, z, z + .2],
    [LEAP.x - LEAP.half, LEAP.x + LEAP.half, R, R + .72, z, z + .2],
    [LEAP.x + LEAP.half, x1, R, top, z, z + .2],
  ] : [[x0, x1, R, top, z, z + .2]];
  return [[x0, x0 + .2, R, top, z0, z1], [x1 - .2, x1, R, top, z0, z1], ...row(z0, i === 1), ...row(z1 - .2, i === 0)];
});

const treads = (): Six[] => FLIGHTS.flatMap((f) => { const n = stepsOf(f), up = (f.y1 - f.y0) / n; return Array.from({ length: n }, (_, k): Six => { const [dx, dz] = f.way, a = k * ON, b = a + ON, y = f.y0 + (k + 1) * up, /* (the lowest three down to the floor: the feeler took the floor under them, and from there the next step was too high) */ under = k < 3 ? f.y0 - .01 : y - .2, x = [f.from[0] + dx * a, f.from[0] + dx * b], z = [f.from[1] + dz * a, f.from[1] + dz * b]; return dx ? [Math.min(...x), Math.max(...x), under, y, f.from[1] - f.half, f.from[1] + f.half] : [f.from[0] - f.half, f.from[0] + f.half, under, y, Math.min(...z), Math.max(...z)]; }); });
/** rails: from, to, and the height of the ground at both. Round the openings, along the bridge and the lower walk, and beside the stairs */
type Run = readonly [ax: number, ay: number, az: number, bx: number, by: number, bz: number];
const RAILS: readonly Run[] = [
  // Between the great wheel's last post and the crates. Continue the Last Stair turn to the red door.
  [-185.4, Y, -86.7, -187.7, Y, -86.7],
  [-180.94, Y, -156.46, -180.94, Y, -131.9],
  // The three narrow balconies below the lanterns share one outer rail.
  [-176.42, 393.75, -155.19, -176.42, 393.75, -139.26],
  // (rods along the outer edges of the drying floors: whoever ran off the lowest one caught the parapet in the air, and was over it without a leap)
  ...DRY.map(({ x, z, half, top }): Run => [x + half - .05, top, z - half, x + half - .05, top, z + half]), ...DRY.slice(0, 1).map(({ x, z, half, top }): Run => [x - half, top, z - half + .05, x + half, top, z - half + .05]),
  ...HOLES.flatMap(({ y, rect: [x0, x1, z0, z1], open }): Run[] => ([['n', [x0, y, z0, x1, y, z0]], ['s', [x0, y, z1, x1, y, z1]], ['w', [x0, y, z0, x0, y, z1]], ['e', [x1, y, z0, x1, y, z1]]] as const).filter(([side, r]) => side !== open && !(side === 'w' && r[0] < LOFT[0] + .4) && !(side === 'n' && r[2] < TEA[2] + .4)).map(([, r]) => r)),
  [BRIDGE[0], F1, BRIDGE[2], BRIDGE[1] - .3, F1, BRIDGE[2]], [BRIDGE[0], F1, BRIDGE[3], BRIDGE[1] - .3, F1, BRIDGE[3]], [WALK[1], LOW, WALK[2], WALK[1], LOW, WALK[3]], [WALK[1] - .9, LOW, WALK[2], WALK[1], LOW, WALK[2]],
  ...FLIGHTS.map((f): Run => { const [hx, hz] = headOf(f), side = f.id.startsWith('loft') ? [.7, 0] : [0, .7], /* (the wall stands close behind the loft's first step: one comes on to it from the side) */ free = f.id === 'loft 1' ? 4 : 0, up = (f.y1 - f.y0) / stepsOf(f); return [f.from[0] + side[0]! + f.way[0] * ON * free, f.y0 + up * free, f.from[1] + side[1]! + f.way[1] * ON * free, hx + side[0]!, f.y1, hz + side[1]!]; }),
];
const HIGH = 1.05;
/** in pieces, so that a sloping one follows its stair */
const railSolids = (): Solid[] => RAILS.flatMap(([ax, ay, az, bx, by, bz]) => { const n = Math.abs(by - ay) < .1 ? 1 : 6; return Array.from({ length: n }, (_, k): Solid => { const a = k / n, b = (k + 1) / n, x0 = ax + (bx - ax) * a, x1 = ax + (bx - ax) * b, z0 = az + (bz - az) * a, z1 = az + (bz - az) * b, y0 = ay + (by - ay) * a, y1 = ay + (by - ay) * b + HIGH; return solid([Math.min(x0, x1) - .04, Math.max(x0, x1) + .04, Math.min(y0, y1), Math.max(y0, y1), Math.min(z0, z1) - .04, Math.max(z0, z1) + .04]); }); });
function rail(s: Shape, [ax, ay, az, bx, by, bz]: Run): void { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.5)), p = (k: number, up: number): V3 => [ax + (bx - ax) * k, ay + (by - ay) * k + up, az + (bz - az) * k]; for (const up of [.55, HIGH]) s.tube([p(0, up), p(1, up)], .035, up > 1 ? RED : IRON, 6, true); for (let k = 0; k <= n; k++) s.tube([p(k / n, 0), p(k / n, HIGH)], .03, IRON, 5); }

/** benches, tables, bunks, drums and shelves made of boxes: what, where, half its size, how high */
type What = 'table' | 'bunk' | 'drum' | 'shelf' | 'crates' | 'hub' | 'safe';
export const STANDS: readonly (readonly [what: What, x: number, y: number, z: number, hx: number, hz: number, high: number])[] = [
  ['hub', -194.8, Y, -107.8, 1.7, 1.7, .9], ['shelf', -197.4, Y, -116.4, 1.1, .3, 2.2], ['crates', -199.2, Y, -109.6, .4, 1.6, 1.1],
  // the sail loft: two long tables under the hanging cloths
  ['table', -192.8, F1, -110.9, .8, 3.2, .8], ['table', -195.2, F1, -107.4, .6, 1.4, .8], ['shelf', -190, F1, -106, .3, .7, 2],
  // the tea house, and the bunks over it
  ['table', -196.4, Y, -98.6, .7, .7, .74], ['table', -199.2, Y, -96, .7, .7, .74], ['table', -199, Y, -100, .6, .6, .74], ['shelf', -192.7, Y, -99.2, .3, .3, 2], ['bunk', -200.9, F1, -96.4, 1, .5, 1.9], ['bunk', -200.9, F1, -98.3, 1, .5, 1.9], ['bunk', -194.4, F1, -95.4, 1, .5, 1.9], ['bunk', -191.5, F1, -97.4, .5, 1, 1.9], ['table', -197.4, F1, -97, .5, .5, .74],
  // the winding shop: drums of rope along the back, and its store
  ['drum', -209.6, Y, -119.2, .8, .7, 1.6], ['drum', -212, Y, -119.2, .8, .7, 1.6], ['drum', -214.3, Y, -119.2, .8, .7, 1.6], ['table', -211.6, Y, -114.2, 2.2, .5, .85], ['crates', -208.2, Y, -108.6, .8, .5, 1.3], ['shelf', -218.8, Y, -117.6, .3, 1.8, 2.4], ['shelf', -218.8, Y, -112.6, .3, 1.8, 2.4], ['drum', -216.8, Y, -119.2, .8, .7, 1.6],
  // the count house, and the strong room behind it
  ['table', -213.4, Y, -97, .7, 1.1, .8], ['crates', -208.6, Y, -106.8, .7, .5, 1.2], ['crates', -209, Y, -96.1, 1, .6, 1], ['safe', -218.4, Y, -97, .6, .5, 1.5], ['shelf', -218.8, Y, -101, .3, 1.4, 2.2], ['crates', -216.6, Y, -106.8, .9, .5, 1.2],
];
type Thing = readonly [set: 'workshop' | 'foundry' | 'pump', name: string, x: number, y: number, z: number, turn: number];
const w = (name: WorkshopName, x: number, y: number, z: number, turn: number): Thing => ['workshop', name, x, y, z, turn], f = (name: FoundryName, x: number, y: number, z: number, turn: number): Thing => ['foundry', name, x, y, z, turn], m = (name: PumpName, x: number, y: number, z: number, turn: number): Thing => ['pump', name, x, y, z, turn];
export const THINGS: readonly Thing[] = [
  // the shop under the loft, where a hub is bound
  w('workbench', -191.7, Y, -114.4, -90), w('vise', -191.7, Y + .94, -115.2, -90), w('chisel-rack', -191.6, Y + .94, -113.9, -90), w('pegboard', -191.16, Y + 1.5, -114.4, -90), w('workbench', -191.7, Y, -107.4, -90), w('wrench-rack', -191.16, Y + 1.5, -107.8, -90), w('task-lamp', -191.7, Y + .94, -106.8, -60), w('repair-stool', -192.8, Y, -113.9, 90), f('anvil', -196.6, Y, -110.6, 20), f('stock-trestle', -193.6, Y, -105.9, 0), f('chain-hoist', -194.8, Y + 2.9, -107.8, 0),
  // the winding shop
  w('workbench', -211.2, Y, -108.3, 180), w('parts-cabinet', -211.2, Y + 1.4, -107.9, 180), w('bench-fan', -210.4, Y + .94, -108.3, 200), f('blower', -214.6, Y, -108.6, 120), f('hand-truck', -207.8, Y, -112.4, 80),
  // under the tower: what goes into a wheel
  m('fan-ring', -199.2, Y, -127, 8), m('fan-ring', -189, Y, -127, -10), m('fan-blades', -201, Y, -126.9, 14), f('scrap-heap', -206, Y, -124.4, 70), f('pipe-elbow', -199.9, Y, -126.2, 40), f('stock-trestle', -193.4, Y, -119, 0), f('drop-hammer', -188.6, Y, -122.4, 90), m('pressure-board', -199.9, Y, -122.2, 180),
  // and in the lane
  m('air-bottles', -206.2, Y, -108.9, 90), f('cast-rack', -200.7, Y, -112.1 - 3.6, -90),
];
const SIZES = { workshop: WORKSHOP, foundry: FOUNDRY, pump: PUMP } as unknown as Record<Thing[0], Record<string, { size: readonly number[] }>>;
const standing = (): Solid[] => THINGS.flatMap(([set, name, x, y, z, turn]) => { if (y !== Y) return []; const [wide, high, deep] = SIZES[set][name]!.size, t = turn * Math.PI / 360; return high! < .4 ? [] : [{ tone: 'wall' as const, x, y: y + high! / 2, z, hx: wide! * .46, hy: high! / 2, hz: deep! * .46, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }]; });

export const solids = (): Solid[] => [
  ...WALLS.flatMap((q) => pieces(q, true)).map((b) => solid(b)), ...BEHIND.map((b) => solid(b)), ...FLOORS().map(({ at }) => solid(at, 'floor')), ...BOARDS.map((b) => solid(b, 'floor')), ...PARAPETS().map((b) => solid(b)), ...treads().map((b) => solid(b, 'floor')), ...railSolids(), ...standing(),
  solid([BRIDGE[0], BRIDGE[1], F1 - .2, F1, BRIDGE[2], BRIDGE[3]], 'floor'), solid([WALK[0], WALK[1], LOW - .2, LOW, WALK[2], WALK[3]], 'floor'), ...DRY.map((d) => solid([d.x - d.half, d.x + d.half, R, d.top, d.z - d.half, d.z + d.half], 'floor')),
  ...STANDS.map(([, x, y, z, hx, hz, high]) => solid([x - hx, x + hx, y, y + high, z - hz, z + hz])), solid([WHEEL.x - WHEEL.r - .1, WHEEL.x + WHEEL.r + .1, Y, WHEEL.y + WHEEL.r, WHEEL.z - .6, WHEEL.z + .6]),
];

/** what is painted over a house's own doors */
const OVER = (q: Wall): string => (q.paint === 'loft' ? 'sail-loft' : q.paint === 'tea' ? 'tea' : q.from >= COUNT[2] - .2 ? 'count-house' : 'winding-shop');
const TRADES: readonly Trade[] = ['noodles', 'hardware', 'tea'];
function wall(b: Block, q: Wall, n: number): void {
  const s = b.walls, foot = q.paint === 'inner' ? 0 : q.y0 === Y ? 1.2 : 0;
  for (const p of pieces(q, false, 0, T / 2)) { if (foot && p[2] === Y) { draw(s, [p[0], p[1], p[2], Math.min(p[3], Y + foot), p[4], p[5]], { scan: 'tile-worn', tint: q.paint === 'tea' ? [.5, .95, .8] : [.95, .8, .6], wet: .6, grime: .7 }, { skip: 'y' }); if (p[3] > Y + foot) draw(s, [p[0], p[1], Y + foot, p[3], p[4], p[5]], OUTSIDE[q.paint], { skip: 'y' }); } else draw(s, p, OUTSIDE[q.paint]); }
  for (const p of pieces(q, false, T / 2, T)) draw(s, p, INSIDE[q.paint]);
  const at = (a: number, y: number, out = 0): V3 => (Math.abs(q.out) === 90 ? [q.face + (q.out === 90 ? out : -out), y, a] : [a, y, q.face + (q.out === 0 ? out : -out)]);
  for (const [i, h] of q.holes.entries()) {
    const seed = 400 + n * 11 + i * 3, y = q.y0 + h.from;
    if (h.is === 'window') { b.draw('window', at(h.at, y), q.out, { seed, wide: h.wide, high: h.high, open: (n + i) % 4 !== 1 }); if (q.paint !== 'shed' && q.y0 > Y) { if (i % 3 === 0) b.draw('washing', at(h.at, y - .3), q.out, { seed }); else if (i % 3 === 2) b.draw('cooler', at(h.at + .2, y - .75), q.out, { seed }); } }
    if (h.is === 'door') { for (const e of [h.at - h.wide / 2 - .08, h.at + h.wide / 2 + .08]) draw(s, slabOf(q, e - .08, e + .08, q.y0, q.y0 + h.high + .1, -.05, T + .05), RED); draw(s, slabOf(q, h.at - h.wide / 2 - .16, h.at + h.wide / 2 + .16, q.y0 + h.high, q.y0 + h.high + .2, -.07, T + .07), RED); if (q.paint !== 'inner' && q.y0 === Y) { b.draw('board', at(h.at, Y + h.high + .35, .02), q.out, { seed, wide: Math.min(3, h.wide + .6), high: .7, sign: OVER(q), open: true }); s.lamp({ at: at(h.at, Y + h.high + .1, .9), colour: WARM, power: 20, reach: 8, kind: 'lamp' }); } }
    if (h.is === 'shop') { const k = (n + i) % 3; b.draw('shop', at(h.at, Y), q.out, { seed: seed + 1, wide: h.wide, high: h.high, open: true, trade: TRADES[k]! }); b.draw('board', at(h.at, Y + 2.95, .02), q.out, { seed: seed + 2, wide: 3.2, high: .8, trade: TRADES[k]!, open: true }); s.lamp({ at: at(h.at, Y + 2.45, 1.15), colour: WARM, power: 30, reach: 8, kind: 'room' }); }
  }
  // a band between the storeys, and a sign out over the street from the corner of each front
  if (q.y0 === F1) draw(s, slabOf(q, q.from, q.to, F1 - .36, F1 - .06, -.14, 0), RED); if (q.y0 === F1 && Math.abs(q.out) === 90) { b.draw('sign', at(q.from + .5, Y + 4.7), q.out, { seed: 700 + n, open: true }); b.draw('pipes', at(q.to - .4, Y + .1), q.out, { seed: 710 + n, high: 8.8 }); }
}
function stand(s: Shape, [what, x, y, z, hx, hz, high]: (typeof STANDS)[number], n: number): void {
  const b = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, p: Paint, o = {}): void => { draw(s, [x + x0, x + x1, y + y0, y + y1, z + z0, z + z1], p, o); }, long = hx > hz;
  if (what === 'table') { b(-hx, hx, high - .07, high, -hz, hz, PLANK, { bevel: .015 }); for (const u of [-1, 1]) for (const v of [-1, 1]) b(u * (hx - .1) - .04, u * (hx - .1) + .04, 0, high - .07, v * (hz - .1) - .04, v * (hz - .1) + .04, DARK); if (hz > 1) for (let k = -hz + .5; k < hz - .3; k += 1.1) b(-hx * .7, hx * .7, high, high + .05 + (n + Math.round(k * 3)) % 3 * .04, k, k + .8, n % 2 ? SAIL : RAW, { bevel: .02 }); return; }
  if (what === 'bunk') { for (const up of [.4, 1.45]) { b(-hx, hx, up - .06, up, -hz, hz, PLANK); b(-hx + .05, hx - .05, up, up + .12, -hz + .05, hz - .05, n % 2 ? { ...RAW, tint: [.4, .62, .75] } : SAIL, { bevel: .04 }); b(long ? hx - .4 : -hx + .1, long ? hx - .08 : hx - .1, up + .12, up + .24, long ? -hz + .1 : hz - .4, long ? hz - .1 : hz - .08, RAW, { bevel: .04 }); } for (const u of [-1, 1]) for (const v of [-1, 1]) b(u * hx - .04, u * hx + .04, 0, high, v * hz - .04, v * hz + .04, IRON); return; }
  if (what === 'drum') { const r = high / 2; for (const u of [-1, 1]) s.tube([[x + u * (hx - .08), y + r, z], [x + u * hx, y + r, z]], r, PLANK, 20, true); s.tube([[x - hx + .08, y + r, z], [x + hx - .08, y + r, z]], r * .72, n % 2 ? { ...RAW, tint: [1, .8, .5] } : SAIL, 18); return; }
  if (what === 'shelf') { const shelves = Math.round(high / .55); for (let k = 0; k <= shelves; k++) b(-hx, hx, high * k / shelves - (k ? .05 : 0), high * k / shelves + (k ? 0 : .05), -hz, hz, OLD); for (const e of [-1, 1]) if (long) b(e * hx - .04, e * hx + .04, 0, high, -hz, hz, OLD); else b(-hx, hx, 0, high, e * hz - .04, e * hz + .04, OLD); for (let k = 0; k < shelves; k++) for (let c = -1; c <= 1; c++) { const o = c * (long ? hx : hz) * .6, d = .1 + (n + k + c + 3) % 3 * .05, up = high * k / shelves + .05; if (long) b(o - .13, o + .13, up, up + d + .12, -hz * .7, hz * .7, (k + c) % 2 ? RED : GOLD); else b(-hx * .7, hx * .7, up, up + d + .12, o - .2, o + .2, (k + c) % 2 ? RED : IRON); } return; }
  if (what === 'crates') { b(-hx, hx, 0, high * .55, -hz, hz, OLD, { bevel: .02 }); b(-hx * .7, hx * .8, high * .55, high, -hz * .8, hz * .7, { ...PLANK, tint: [.95, .52, .34] }, { bevel: .02 }); return; }
  if (what === 'safe') { b(-hx, hx, 0, high, -hz, hz, { ...DARK, tint: [.12, .3, .26] }, { bevel: .04 }); s.tube([[x + hx, y + high * .55, z], [x + hx + .08, y + high * .55, z]], .16, GOLD, 14, true); return; }
  // a hub on its block, flat, with the feet of eight blades in it
  s.tube([[x, y, z], [x, y + .5, z]], .7, OLD, 16, true); s.tube([[x, y + .5, z], [x, y + high, z]], .55, RED, 20, true); s.tube([[x, y + high - .12, z], [x, y + high + .06, z]], .3, GOLD, 16, true); for (let k = 0; k < 8; k++) s.at([x, y + .7, z], k * 45, () => { s.box([.45, -.07, -.16], [1.65, .03, .16], k < 5 ? PLANK : OLD, { bevel: .02 }); }); s.tube(Array.from({ length: 25 }, (_, k): V3 => [x + Math.cos(k / 24 * Math.PI * 2) * 1.66, y + .68, z + Math.sin(k / 24 * Math.PI * 2) * 1.66]), .06, IRON, 6);
}
/** a lamp under a shade that hangs from the ceiling */
function hangs(s: Shape, x: number, top: number, z: number, down: number, power = 34, colour: V3 = [...WARM]): void { const y = top - down; s.tube([[x, top, z], [x, y + .2, z]], .018, DARK, 4); s.tube([[x, y, z], [x, y + .24, z]], .26, RED, 14, true); s.quad([x - .17, y - .01, z + .17], [x - .17, y - .01, z - .17], [x + .17, y - .01, z - .17], [x + .17, y - .01, z + .17], { scan: 'plain', tint: [4, 2.6, 1.2], glow: .8 }); s.lamp({ at: [x, y - .12, z], colour, power, reach: 10, kind: 'lamp' }); }

export function more(b: Block): void {
  const s = b.walls; WALLS.forEach((q, n) => { wall(b, q, n); }); for (const { at, up } of FLOORS()) draw(s, at, up === 1 ? PLANK : SLATE); for (const q of BOARDS) draw(s, q, { ...OLD, tint: [.74, .6, .46] }); for (const q of BEHIND) draw(s, [q[0] - .03, q[0], q[2], q[3], q[4], q[5]], INSIDE.loft); for (const q of BEHIND) for (const e of [q[4], q[5]]) draw(s, [q[0], q[1], q[2], q[3], e - .02, e + .02], INSIDE.loft);
  // a lining of boards on the loft's ground floor, over the paving
  for (const [x0, x1, z0, z1] of [LOFT, TEA]) draw(s, [x0 + T, x1 - .1, Y - .02, Y + .012, z0 + T, z1 - T], { scan: 'tile-brown', tint: [1, .74, .56], wet: .5, grime: .5 }, { skip: 'yxXzZ' });
  draw(s, [COUNT[0], -207.3, CEIL - .06, CEIL, COUNT[2], COUNT[3]], OLD); draw(s, [WIND[0], WIND[1], CEIL - .06, CEIL, WIND[2], WIND[3]], OLD); for (let z = -119; z < -96; z += 2.4) draw(s, [WIND[0], -207.2, CEIL - .3, CEIL - .06, z - .1, z + .1], DARK);
  for (const q of PARAPETS()) { draw(s, q, q[4] < -104.5 ? OUTSIDE.loft : OUTSIDE.tea); draw(s, [q[0] - .04, q[1] + .04, q[3], q[3] + .08, q[4] - .04, q[5] + .04], KERB, { bevel: .015 }); }
  for (const q of treads()) draw(s, [q[0], q[1], q[3] - .06, q[3], q[4], q[5]], IRON); for (const g of FLIGHTS) { const [hx, hz] = headOf(g), [dx, dz] = g.way; for (const e of [-g.half + .05, g.half - .05]) s.tube([[g.from[0] + dz * e, g.y0 - .05, g.from[1] + dx * e], [hx + dz * e, g.y1 - .22, hz + dx * e]], .09, DARK, 6); } for (const r of RAILS) rail(s, r);
  STANDS.forEach((q, n) => { stand(s, q, n); });
  for (const [x, z] of [[-196, -111.4], [-193.8, -115.4], [-194.2, -107.6]] as const) hangs(s, x, F1 - .35, z, 1.1); for (const [x, z] of [[-192.8, -113], [-192.8, -108.6], [-195.4, -110.6]] as const) hangs(s, x, R - .3, z, 1); for (const [x, z] of [[-197.6, -97.2], [-195.4, -99.6]] as const) hangs(s, x, F1 - .35, z, 1.2); hangs(s, -197.4, R - .3, -97, 1.1, 30);
  for (const [x, z] of [[-210, -116.6], [-211, -110.6], [-217.2, -114.6]] as const) hangs(s, x, CEIL - .06, z, 1); for (const [x, z] of [[-210.6, -104], [-210.8, -99], [-217, -101]] as const) hangs(s, x, CEIL - .06, z, 1, 32, [1, .5, .26]);
  // sails that dry under the loft's roof, and on the roof's own floors
  for (const [i, x] of [-191, -194.4, -195.8].entries()) for (const z of [-114.6, -110.4]) { const p = (i + (z < -112 ? 1 : 0)) % 2 ? SAIL : RAW, a: V3 = [x, R - .4, z], c: V3 = [x, R - 2.1, z + 2.4], q = [[a[0], c[1], a[2]], [a[0], c[1], c[2]], [a[0] + .06, a[1], c[2]], [a[0] + .06, a[1], a[2]]] as V3[]; s.quad(q[0]!, q[1]!, q[2]!, q[3]!, p); s.quad(q[1]!, q[0]!, q[3]!, q[2]!, p); }
  for (const d of DRY) { for (const u of [-1, 1]) for (const v of [-1, 1]) s.tube([[d.x + u * .92, R, d.z + v * .92], [d.x + u * .92, d.top - .1, d.z + v * .92]], .05, RED, 6); draw(s, [d.x - d.half, d.x + d.half, d.top - .12, d.top, d.z - d.half, d.z + d.half], PLANK, { bevel: .015 }); } const top = DRY.at(-1)!; for (const v of [-.9, .9]) s.tube([[top.x + .92, top.top, top.z + v], [top.x + .92, top.top + 2.6, top.z + v]], .05, RED, 6, true); s.tube([[top.x + .92, top.top + 2.4, top.z - .9], [top.x + .92, top.top + 2.4, top.z + .9]], .05, GOLD, 6); s.lamp({ at: [top.x + .6, top.top + 2.1, top.z], colour: [1, .5, .24], power: 30, reach: 11, kind: 'lamp' });
  for (const [k, [x, z]] of ([[-193, -96.6], [-200.4, -96.8]] as const).entries()) b.draw(k ? 'cistern' : 'aerial', [x, R, z], 0, { seed: 31 + k }); b.draw('line', [-201.6, R + 2.2, -95.2], 0, { seed: 77, to: [9.6, .2, -2] });
  // the way over the lane, with lanterns' red posts at its ends
  draw(s, [BRIDGE[0], BRIDGE[1], F1 - .14, F1, BRIDGE[2], BRIDGE[3]], PLANK); for (const z of [BRIDGE[2] + .1, BRIDGE[3] - .1]) draw(s, [BRIDGE[0], BRIDGE[1], F1 - .4, F1 - .14, z - .1, z + .1], DARK);
  // the yard hangs between the tower's legs: beams under it, and the stand of the wheel that is being tried
  for (let x = YARD.x0 + 1.4; x < YARD.x1; x += 4.2) draw(s, [x - .2, x + .2, Y - 1, Y - .4, YARD.z, -117], DARK); const { x, y, z } = WHEEL; for (const e of [-.5, .5]) { for (const u of [-1.7, 1.7]) s.tube([[x + u, Y, z + e], [x, y, z + e]], .11, RED, 8); s.tube([[x - 1.1, Y + 1.4, z + e], [x + 1.1, Y + 1.4, z + e]], .07, DARK, 6); } s.tube([[x, y, z - .75], [x, y, z + .75]], .14, GOLD, 12, true); draw(s, [x - 2.1, x + 2.1, Y, Y + .16, z - .7, z + .7], OLD);
  for (const [lx, lz] of [[-203.4, -121.4], [-195.4, -121.6], [-187.8, -125.6]] as const) hangs(s, lx, 410.5, lz, 5.6, 60);
  // the lower walk: boards on arms, a lamp at every shed
  draw(s, [WALK[0], WALK[1], LOW - .16, LOW, WALK[2], WALK[3]], PLANK); for (let q = WALK[2] + 1; q < WALK[3]; q += 4.5) draw(s, [WALK[0], WALK[1] - .1, LOW - .5, LOW - .16, q - .12, q + .12], DARK); for (const q of [-119.6, -110.5, -101]) { /* (the lanterns along the rail are the sky cable's) */ s.tube([[WALK[1] - .05, LOW, q], [WALK[1] - .05, LOW + 2.75, q], [WALK[1] + .42, LOW + 2.75, q]], .05, RED, 6); s.lamp({ at: [WALK[1] - .9, LOW + 2.6, q], colour: [1, .5, .24], power: 24, reach: 9, kind: 'lamp' }); }
  // red lanterns on the tower's side, one after the other, on to its door; and over the way in to them a beam
  for (let q = STRIP.z1; q > STRIP.z0; q -= 3.9) { s.tube([[STRIP.x, Y + 3.3, q], [STRIP.x + .7, Y + 3.3, q]], .04, DARK, 5); s.tube([[STRIP.x + .6, Y + 2.7, q], [STRIP.x + .6, Y + 3.15, q]], .19, { scan: 'plain', tint: [3.6, .8, .2], glow: .6 }, 12, true); s.lamp({ at: [STRIP.x + .8, Y + 2.6, q], colour: [1, .4, .18], power: 22, reach: 7, kind: 'lamp' }); }
  draw(s, [-184.7, -180.9, Y + 4, Y + 4.5, -131.9, -131.6], RED, { bevel: .03 }); b.draw('board', [-182.8, Y + 4.55, -131.55], 0, { seed: 921, wide: 3, high: .9, sign: 'last-stair', open: true }); for (const e of [-184.52, -181]) draw(s, [e - .16, e + .16, Y, Y + 4, -131.9, -131.6], RED);
}
