// The Kite Roofs' shapes: all that is drawn and stands still, without a picture, so that a worker can draw it while he is still elsewhere
// (src/zone/city/shapes.ts). What the wind moves is in blown.ts.
import { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { lantern, wallWith } from '../../look/parts/parts';
import { facade } from '../../look/street/dress';
import type { Shapes } from '../../zone/city/shapes';
import { GATE, STANDS as ROUND } from '../bell-round/where';
import { luck, slack } from '../hanging-village/houses';
import { kiteStair } from '../kite-stair/open';
import { GUSTS, type Gust } from './air';
import { cable } from '../steel-door/shapes';
import { ridgeLook } from './ridge-shapes';
import { riggers } from './riggers';
import { AROUND, END, GAP, HIGH, LOFTS, NETS, PLANKS, RING, solidsOf } from './solid';
import { chimneys, clock } from './clock';
import { climb, stair } from './stair';
import { strings } from './strings';
import { towerSides } from './tower-side';
import { workshop } from './workshop';
import { ENGINE, HALF, HALL, HOUSES, LEGS, NET, STREET, middle, type House } from './where';

type RGB = readonly [number, number, number];
const GROUND = 395, FLOOR = 3.1, CANE: Paint = { scan: 'wood-planks', tint: [1.7, 1.3, .72], wet: .1, grime: .35 }, DARK: Paint = { scan: 'wood-dark', tint: [1.1, .86, .68], wet: .2, grime: .4 }, RED: Paint = { scan: 'wood-planks', tint: [1.5, .34, .22], wet: .2, grime: .3 }, ROPE: Paint = { scan: 'plain', tint: [.5, .4, .24], grime: .4 };
const TILES: readonly RGB[] = [[.8, 1.05, 1.05], [1.35, .72, .55], [.85, 1.1, .9], [1.3, 1.1, .85]], PLASTER: readonly Paint[] = [{ scan: 'plaster-mossy', tint: [1.5, 1.4, 1.15], wet: .3, grime: .5 }, { scan: 'plaster-pink', tint: [1.3, 1.1, .95], wet: .3, grime: .5 }, { scan: 'plaster-teal', tint: [1.2, 1.3, 1.2], wet: .3, grime: .5 }];
const DECKS: readonly Paint[] = [{ scan: 'wood-planks', tint: [1.35, 1.12, .84], wet: .2, grime: .5 }, { scan: 'paving-blocks', tint: [1.35, 1.2, 1.02], wet: .3, grime: .5 }, { scan: 'roof-tin', tint: [.86, 1, .98], wet: .3, grime: .55 }, { scan: 'concrete-stained', tint: [1.4, 1.35, 1.2], wet: .3, grime: .5 }];
const mod = <T>(of: readonly T[], i: number): T => of[i % of.length]!;

/** houses one can walk round: no cage of bars before a window down where he would step into it */
class Yard extends Block { override hang(...a: Parameters<Block['hang']>): boolean { return a[0] === 'cage' && a[1][1] < GROUND + 2.2 ? false : super.hang(...a); } }
/** four walls of a house down to the ground, or to a lower neighbour's roof */
function walls(b: Block, h: House, i: number): void {
  const x0 = h.x - h.hx, x1 = h.x + h.hx, z0 = h.z - h.hz, z1 = h.z + h.hz, top = h.top - .5, shop = h.id.startsWith('w');
  const next = (side: -1 | 1): number => Math.max(GROUND, ...HOUSES.filter((q) => q !== h && Math.abs(q.x - h.x) < 3 && Math.abs((side < 0 ? q.z + q.hz - z0 : q.z - q.hz - z1)) < .7).map((q) => q.top));
  const side = (left: readonly [number, number], right: readonly [number, number], from: number, reach: number, k: number): void => { if (top - from > 1.6) facade(b, { left, right, from, top, seed: 1811 + i * 13 + k, reach, bare: true }); else if (top - from > 0) b.walls.box([Math.min(left[0], right[0]) - .05, from, Math.min(left[1], right[1]) - .05], [Math.max(left[0], right[0]) + .05, h.top, Math.max(left[1], right[1]) + .05], mod(PLASTER, i)); };
  side([x0, z0], [x0, z1], shop ? STREET + FLOOR : GROUND, .9, 0); side([x1, z1], [x1, z0], GROUND, .5, 1); side([x0, z1], [x1, z1], next(1), .5, 2); { const from = b.walls.points; side([x1, z0], [x0, z0], next(-1), .5, 3);
    // (the first house's bare side, which one sees from the stop: plaster black with the weather, for the painted swallow, great.ts)
    if (h.id === 'w1') b.walls.repaint(from, (scan, _t, [x, y, z]) => { if (!/plaster|concrete/.test(scan) || Math.abs(z - z0) > .3) return null; const k = .8 + luck('worn', Math.round(x * 2) + Math.round(y * 2) * 31) * .45; return { tint: [.98 * k, .86 * k, .82 * k], grime: .5, wet: .12 }; }); }
  if (!shop) return;
  // the street's side below: a workshop that is open, and a door
  const w = h.hz, open = i !== 4, wide = Math.min(4.4, w * 2 - 2.9), a = -w + .5;
  // (in the city's metres: its poles reach down to the ground of the block, and from a height told in the house's own frame they went 390 m up, out of the cube)
  if (i % 2 === 0) b.hang('awning', [x0 - .14, STREET + 2.95, h.z + a + wide / 2], -90, { seed: 5 + i * 3, wide: wide + .3, reach: 1.7 });
  b.at([x0, STREET, h.z], -90, () => {
    wallWith(b.walls, [-w, 0, w, FLOOR], [[a, .06, a + wide, 2.66], [w - 1.75, .06, w - .65, 2.4]], mod(PLASTER, i), .3); b.walls.box([-w, FLOOR - .22, 0], [w, FLOOR, .14], DARK, { bevel: .02 });
    b.hang('shop', [a + wide / 2, .06, 0], 0, { seed: 60 + i * 7, wide, high: 2.6, open, trade: mod(['tailor', 'hardware', 'tea', 'electric'] as const, i) }); b.hang('door', [w - 1.2, .06, 0], 0, { seed: 91 + i, wide: 1.1, high: 2.34 });
    b.walls.lamp({ at: [a + wide / 2, 2.3, .9], colour: [1, .74, .46], power: 26, reach: 8, kind: 'room' });
  });
}
/** its roof: a floor to land on, a low kerb, one lamp. What stands on it is in things.ts */
function roof(b: Block, h: House, i: number): void {
  const s = b.walls, x0 = h.x - h.hx, x1 = h.x + h.hx, z0 = h.z - h.hz, z1 = h.z + h.hz, y = h.top;
  s.box([x0 - .1, y - .5, z0 - .1], [x1 + .1, y + .012, z1 + .1], mod(DECKS, i), { bevel: .03, skip: 'y' });
  for (const [p, q] of [[[x0, z0], [x1, z0]], [[x0, z1], [x1, z1]], [[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]]] as const) s.box([p[0] - .13, y - .2, p[1] - .13], [q[0] + .13, y + .16, q[1] + .13], { scan: 'roof-tiles', tint: mod(TILES, i), wet: .3, grime: .4 }, { bevel: .04, skip: 'y' });
  // a mast at the corner, and the lamp on it
  const m: V3 = [x1 - .35, y, z1 - .35]; s.tube([m, [m[0], y + 2.5, m[2]], [m[0] - .5, y + 2.7, m[2]]], .035, DARK, 6); s.box([m[0] - .62, y + 2.3, m[2] - .12], [m[0] - .38, y + 2.62, m[2] + .12], { scan: 'plain', tint: [1, .7, .4], glow: .35 }, { bevel: .05 }); s.lamp({ at: [m[0] - .5, y + 2.1, m[2]], colour: [1, .7, .42], power: 18, reach: 7, kind: 'lamp' });
}
/** a loft for kites on a roof: boards, a door, and a roof with two slopes */
function loft(s: Shape, { x, z, y, half, high }: (typeof LOFTS)[number], i: number): void {
  s.at([x, y, z], i % 2 ? 90 : 0, () => {
    const w = half, tile: Paint = { scan: 'roof-tiles', tint: mod(TILES, i + 1), wet: .3, grime: .4 }; wallWith(s, [-w, 0, w, high], [[-.5, .05, .5, 2]], CANE, .08);
    s.box([-w, 0, -2 * w], [w, high, -.1], CANE, { skip: 'yZ' }); s.box([-.5, .05, -.35], [.5, 2, -.3], DARK); const e = w + .35, r = high + 1.15;
    for (const k of [-1, 1]) { const a: V3 = [k * e, high - .12, .35], c: V3 = [k * e, high - .12, -2 * w - .35], d: V3 = [0, r, -2 * w - .35], f: V3 = [0, r, .35]; if (k > 0) s.quad(a, c, d, f, tile); else s.quad(c, a, f, d, tile); const o = (p: V3): V3 => [p[0], p[1] - .07, p[2]]; if (k > 0) s.quad(o(c), o(a), o(f), o(d), DARK); else s.quad(o(a), o(c), o(d), o(f), DARK); }
    for (const zz of [.02, -2 * w - .02]) { const n = s.point([-w, high, zz], [0, 0, zz > 0 ? 1 : -1], 0, 0, CANE), m = s.point([w, high, zz], [0, 0, zz > 0 ? 1 : -1], 2 * w, 0, CANE), t = s.point([0, r - .1, zz], [0, 0, zz > 0 ? 1 : -1], w, 1, CANE); if (zz > 0) s.tri(n, m, t); else s.tri(m, n, t); }
    s.tube([[0, r + .03, .4], [0, r + .03, -2 * w - .4]], .09, tile, 7, true); s.lamp({ at: [0, 2.3, .7], colour: [1, .7, .42], power: 16, reach: 6, kind: 'lamp' });
  });
}
/** a lamp on an iron arm out of a wall, over something painted; the wall in the plane z = 0 */
function arm(s: Shape, power: number): void {
  const iron: Paint = { scan: 'metal-flaking', tint: [1.5, .5, .4], wet: .3, grime: .4 }; s.tube([[0, 0, 0], [0, .3, .7], [0, .1, 1.5]], .04, iron, 6); s.box([-.2, -.18, 1.3], [.2, .1, 1.7], iron, { bevel: .06 }); s.box([-.13, -.22, 1.37], [.13, -.17, 1.63], { scan: 'plain', tint: [1, .74, .46], glow: .6 }); s.lamp({ at: [0, -.4, 1.5], colour: [1, .74, .46], power, reach: 11, kind: 'lamp' });
}
/** The engine house: brick between iron bands, windows as tall as two floors with the light of the machines behind them, and a 4 one reads from the roofs */
function hall(s: Shape): void {
  const brick: Paint = { scan: 'paving-blocks', tint: [1.25, .78, .6], wet: .25, grime: .5 }, iron: Paint = { scan: 'metal-flaking', tint: [1.5, .5, .4], wet: .3, grime: .4 }, light: Paint = { scan: 'plain', tint: [1, .62, .3], glow: .3 }, cream: Paint = { scan: 'plain', tint: [.86, .78, .6], grime: .35 }, high = HALL.to - HALL.from;
  for (const [turn, x, z, half, front] of [[-90, HALL.x - HALL.hx, HALL.z, HALL.hz, true], [0, HALL.x, HALL.z + HALL.hz, HALL.hx, false], [90, HALL.x + HALL.hx, HALL.z, HALL.hz, false]] as const) s.at([x, HALL.from, z], turn, () => {
    const cols = [-half * .62, 0, half * .62], low = front ? 6.1 : 11.2, holes = cols.flatMap((c) => (front ? [[c - .8, low, c + .8, low + 4], [c - .8, 13.6, c + .8, 17.4]] : [[c - .8, 13.6, c + .8, 17.4]]) as [number, number, number, number][]);
    wallWith(s, [-half, 0, half, high], front ? [[-1.7, .1, 1.7, 4.1], ...holes] : holes, brick, .28);
    for (const [a, b, c, d] of holes) {
      s.quad([a, b, -.24], [c, b, -.24], [c, d, -.24], [a, d, -.24], light); for (const k of [1, 2]) s.box([a + (c - a) * k / 3 - .03, b, -.2], [a + (c - a) * k / 3 + .03, d, -.14], DARK); for (let y = b + .8; y < d - .2; y += .8) s.box([a, y - .025, -.2], [c, y + .025, -.14], DARK);
      s.box([a - .16, b - .16, -.02], [c + .16, b, .14], cream, { bevel: .02 }); s.box([a - .16, d, -.02], [c + .16, d + .26, .1], cream, { bevel: .03 });
    }
    for (const c of [-half + .22, -half * .31, half * .31, half - .22]) s.box([c - .22, Math.abs(c) > half * .5 ? 0 : front ? 4.6 : 7.4, -.02], [c + .22, high, .2], brick, { bevel: .03 });
    for (const y of [4.5, 11.6, 18.6]) if (front || y > 11) { s.box([-half - .06, y - .16, -.02], [half + .06, y + .16, .27], iron, { bevel: .02 }); for (let c = -half + .5; c < half; c += .8) s.box([c - .05, y - .05, .27], [c + .05, y + .05, .31], iron, { bevel: .02 }); }
    // (over the painting on the side to the roofs, and the same on the back)
    if (!front) { s.at([0, 6.6, 0], 0, () => arm(s, 46)); return; }
    // the door: two iron leaves on a rail, one a hand's breadth open, and light in the gap
    s.quad([-1.7, .1, -.27], [1.7, .1, -.27], [1.7, 4.1, -.27], [-1.7, 4.1, -.27], light); for (const [a, b] of [[-1.72, -.12], [.12, 1.72]] as const) { s.box([a, .1, -.2], [b, 4.1, -.12], iron); for (const y of [.5, 2.1, 3.7]) s.box([a + .05, y - .07, -.12], [b - .05, y + .07, -.07], DARK); }
    s.tube([[-2.1, 4.24, .16], [2.1, 4.24, .16]], .05, DARK, 6, true); s.lamp({ at: [0, 3.6, 1.1], colour: [1, .72, .44], power: 30, reach: 9, kind: 'lamp' });
    // the figure, in three strokes, between the rows of windows
    s.at([0, 12.6, .21], 0, () => { s.box([-.95, -.1, 0], [.95, .1, .03], cream); s.box([.3, -.62, 0], [.54, .72, .03], cream); s.quad([-.95, .06, .03], [-.68, .06, .03], [.42, .72, .03], [.15, .72, .03], cream); });
  });
}
/** where the wind comes out of the ground: a red ring laid into the stones, so that one sees how wide it is */
function ring(s: Shape, { x, z, r }: Gust): void {
  for (let i = 0, n = 44; i < n; i++) {
    const a = i / n * Math.PI * 2, c = (i + .82) / n * Math.PI * 2, p = (t: number, q: number): readonly [number, number] => [x + Math.cos(t) * q, z + Math.sin(t) * q], m = p((a + c) / 2, r), lip = middle(m[1]) - HALF; if (m[0] < lip + .1) continue; const y = m[0] < lip + 2 * HALF ? STREET + .035 : GROUND + .045, q = (t: number, w: number): V3 => { const [u, v] = p(t, w); return [u, y, v]; };
    s.quad(q(c, r - .16), q(c, r + .16), q(a, r + .16), q(a, r - .16), { scan: 'paving-slabs', tint: [1.7, .3, .18], wet: .1, grime: .25 }, { normal: [0, 1, 0] });
  }
}
/** the street on the lip, in strips of two metres; its edge, and posts with a rope: whoever steps over falls into the net */
function street(s: Shape): void {
  /** where the public stair comes up the cliff, no rope runs and no post stands */ const comes = kiteStair();
  /* (lighter, it was white in the noon sun) */ const stone: Paint = { scan: 'paving-slabs', tint: [1, .9, .82], wet: .3, grime: .36 }, y = STREET + .015;
  for (let z = -179.5; z < -97.5; z += 2) {
    const a = middle(z), c = middle(z + 2), n = Math.min(-97.5, z + 2), from = s.points; for (let i = 0; i < 6; i++) { const p = -HALF + i * HALF / 3, q = p + HALF / 3; s.quad([c + p, y, n], [c + q, y, n], [a + q, y, z], [a + p, y, z], stone, { normal: [0, 1, 0], uv: [[c + p, n], [c + q, n], [a + q, z], [a + p, z]] }); }
    // (in cells, each corner in its own tone: so the stones differ, and nothing shows a border)
    s.repaint(from, (_s, _t, at) => { const k = luck('slab', Math.round(at[2]) * 7 + Math.round((at[0] - middle(at[2])) * 3)), [r, g, b] = mod([[1.42, 1.25, 1.1], [1.2, 1.1, 1.22], [1.28, 1.2, 1.26]] as const, Math.floor(k * 3)), l = 1.08 + k * .22; return { tint: [r * l, g * l, b * l] }; });
    s.quad([a - HALF, y - .8, z], [c - HALF, y - .8, z + 2], [c - HALF, y, z + 2], [a - HALF, y, z], { scan: 'concrete-stained', tint: [1.2, 1.1, 1], wet: .4, grime: .7 }); s.box([Math.min(a, c) - HALF - .04, y - .02, z], [Math.max(a, c) - HALF + .2, y + .09, z + 2.01], RED, { bevel: .02 });
    if (GUSTS.some((g) => g.x < 170 && Math.abs(g.z - z) < g.r - .4)) continue; const door = (z < -132 && z + 2 > -132) || (comes && z < -110 && z > -114);
    const x = a - HALF + .1; if (!comes || z !== -111.5) s.tube([[x, y, z], [x, y + 1.05, z]], .05, RED, 7, true); if (!door && !GUSTS.some((g) => g.x < 170 && Math.abs(g.z - z - 2) < g.r - .4)) for (const up of [.55, .98]) slack(s, [x, y + up, z], [c - HALF + .1, y + up, z + 2], .07, .02, ROPE, 5);
  }
}
/** the last of the day over the street: weak, wide and cool, so that it is as light in front as down at the stair */
function dusk(s: Shape): void {
  for (const z of [-169, -160, -151, -142]) s.lamp({ at: [middle(z) - .5, STREET + 5.2, z], colour: [.78, .7, .82], power: 12, reach: 10, kind: 'lamp' });
  // and what falls out of the shops on the left and the kite makers' bays on the right, far over the stones; the far end stays cool
  for (const [off, up, z, power] of [[2.2, 3, -161.5, 26], [2.4, 3, -154, 20], [-2.6, 2.8, -151, 16]] as const) s.lamp({ at: [middle(z) + off, STREET + up, z], colour: [1, .74, .46], power, reach: 9, kind: 'lamp' });
}
/** scraps of paper the wind has left along both edges of the street */
function litter(s: Shape): void {
  for (let i = 0; i < 240; i++) {
    // (every second one lies with others, before a door or a post, the rest anywhere)
    const heap = Math.floor(luck('scrap', i + 900) * 13), z = i % 4 < 2 ? -174 + heap * 5.6 + (luck('scrap', i) - .5) * 2.4 : -178 + luck('scrap', i) * 79, edge = i % 2 ? -1 : 1, x = middle(z) + edge * (HALF - .2 - luck('scrap', i + 200) ** 2 * 1.1), a = luck('scrap', i + 400) * 6.28, w = .06 + luck('scrap', i + 600) ** 2 * .13, y = STREET + .026, t = mod([[.62, .26, .2], [.3, .48, .4], [.7, .52, .25], [.7, .66, .55]] as const, i);
    const p = (q: number, r: number): V3 => [x + Math.cos(a + q) * r, y + luck('scrap', i + q) * .012, z + Math.sin(a + q) * r]; s.quad(p(4.7, w), p(3.1, w * 1.5), p(1.5, w), p(0, w * 1.4), { scan: 'plain', tint: [t[0], t[1], t[2]], grime: .25 }, { normal: [0, 1, 0] });
  }
}
/** the lanes and the yard behind the houses */
function yard(s: Shape): void { for (let z = -170; z < -98; z += 4) for (let x = 174; x < 205; x += 4) if (!HOUSES.some((h) => x > h.x - h.hx && x + 4 < h.x + h.hx && z > h.z - h.hz && z + 4 < h.z + h.hz)) s.box([x === 174 ? Math.min(174, middle(z) + HALF - .3, middle(z + 4) + HALF - .3) : Math.max(x, middle(z) + HALF - 1), GROUND - .1, z], [Math.min(x + 4, 205), GROUND + .02, z + 4], { scan: 'paving-blocks', tint: [1.2, 1.12, .98], wet: .3, grime: .55 }, { skip: 'yxXzZ' }); }
/** The net: ropes the thickness of a thumb on bamboo arms that stand out of the cliff */
function net(s: Shape): void {
  for (const { x0, x1, z0, z1 } of NETS) {
    for (let z = z0; z <= z1; z += .62) slack(s, [x0, NET, z], [x1, NET, z], .05, .016, ROPE, 3); for (let x = x0; x <= x1; x += .62) for (let z = z0; z < z1; z += 5) slack(s, [x, NET, z], [x, NET, Math.min(z1, z + 5)], .04, .016, ROPE, 3);
    if (x1 - x0 > 3) for (let z = z0 + 1; z < z1; z += 5) s.tube([[x1 + 1, NET - 2.6, z], [x0 + .1, NET - .1, z]], .08, CANE, 6, true); for (const x of [x0 + .05, x1 - .05]) s.tube([[x, NET, z0], [x, NET, z1]], .06, CANE, 6);
  }
}
/** a rope on red posts, a little slack: there he goes no further on foot */
function roped(s: Shape, line: readonly V3[], high = 1.05): void {
  line.forEach(([x, y, z], i) => { s.tube([[x, y, z], [x, y + high, z]], .05, RED, 7, true); const n = line[i + 1]; if (n) for (const up of [.55, high - .07]) slack(s, [x, y + up, z], [n[0], n[1] + up, n[2]], .06, .02, ROPE, 5); });
}
/** the street's south end, and the outer rims of the nets, on canes */
function ropes(s: Shape): void {
  const { x0, x1, z } = END, posts = Math.round((x1 - x0) / 2); /* (along the lip the street has its own) */ roped(s, [...Array.from({ length: posts + 1 }, (_, i): V3 => [x0 + (x1 - x0) * i / posts, GROUND, z])]);
  const rim = (y: number, a: readonly [number, number], b: readonly [number, number]): void => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)), at = (i: number, up: number): V3 => [a[0] + (b[0] - a[0]) * i / n, y + up, a[1] + (b[1] - a[1]) * i / n]; for (let i = 0; i <= n; i++) { s.tube([at(i, 0), at(i, 1.15)], .05, CANE, 6, true); if (i < n) for (const up of [.4, .75, 1.08]) slack(s, at(i, up), at(i + 1, up), .07, .016, ROPE, 3); } };
  rim(NET, [161.68, -178.3], [161.68, -113.3]); const { x0: w, x1: e, z0: n0, z1: s0 } = AROUND; for (const line of [[[w, n0], [w, s0], [GAP[0], s0]], [[GAP[1], s0], [e, s0], [e, n0]]] as const) line.forEach((c, i) => { const to = line[i + 1]; if (to) rim(HIGH, c, to); });
  // (the arms under the high net stand out of the engine house's brick)
  for (const [x, z, u, v] of [...[-4, 0, 4].flatMap((k) => [[ENGINE.x + k, s0, 0, -1]] as const), ...[-3.6, 0, 3.6].flatMap((k) => [[w, ENGINE.z + k, 1, 0], [e, ENGINE.z + k, -1, 0]] as const)]) s.tube([[x + u * .1, HIGH - .1, z + v * .1], [x + u * 3.5, HIGH - 2.7, z + v * 3.5]], .08, CANE, 6, true);
  for (const { x0: a, x1: b, z0: c, z1: d } of RING) { for (let z = c; z <= d + .01; z += .62) slack(s, [a, HIGH, z], [b, HIGH, z], .05, .016, ROPE, 3); for (let x = a; x <= b + .01; x += .62) for (let z = c; z < d - .01; z += 5) slack(s, [x, HIGH, z], [x, HIGH, Math.min(d, z + 5)], .04, .016, ROPE, 3); for (const [p, q] of [[a, c], [b, c]] as const) s.tube([[p, HIGH, q], [p, HIGH, d]], .06, CANE, 6); for (const q of [c, d]) s.tube([[a, HIGH, q], [b, HIGH, q]], .06, CANE, 6); }
}
/** where the cliff's face stands at the lanterns' height: it bulges out from under the street */
const LANTERNS = [[165.95, -165.2], [166.45, -149.6], [167.05, -142], [167.6, -136.2], [169.25, -124], [170.05, -119.6]] as const;
/** lanterns on cane arms out of the cliff, closer together towards the stair: they show whoever lies in the net the way out */
function lanterns(s: Shape): void {
  for (const [face, z] of LANTERNS) {
    const x = face - .62, y = 393.5; s.tube([[face + .3, y + .5, z], [x - .08, y + .32, z]], .035, CANE, 5); s.tube([[x, y + .32, z], [x, y + .1, z]], .01, ROPE, 3);
    s.box([x - .13, y - .28, z - .13], [x + .13, y + .1, z + .13], { scan: 'plain', tint: [1, .62, .3], glow: .5 }, { bevel: .06 }); s.lamp({ at: [x - .1, y - .4, z], colour: [1, .66, .36], power: 30, reach: 9, kind: 'lamp' });
  }
}
/** the gate in the cane fence: two posts, a beam over them, a lantern on the lane's side and three brass bells */
function gate(s: Shape): void {
  const x = GATE.x, a = GATE.z - GATE.wide / 2, b = GATE.z + GATE.wide / 2, y = GROUND + 3.3; for (const z of [a, b]) s.tube([[x, GROUND, z], [x, y + .5, z]], .1, RED, 8); s.tube([[x, y, a - .5], [x, y, b + .5]], .09, RED, 8, true); s.tube([[x, y + .36, a - .2], [x, y + .36, b + .2]], .06, RED, 7, true);
  for (const z of [a, b]) { s.tube([[x - .05, y - .1, z], [x - .5, y - .02, z]], .025, CANE, 5); s.at([x - .5, y - .5, z], 0, () => { lantern(s, { size: .22, colour: [.95, .5, .16] }); }); } s.lamp({ at: [x - .8, y - .7, GATE.z], colour: [1, .7, .38], power: 34, reach: 10, kind: 'lamp' });
  for (const k of [-.5, 0, .5]) { s.tube([[x, y, GATE.z + k], [x, y - .24, GATE.z + k]], .006, ROPE, 3); s.box([x - .06, y - .4, GATE.z + k - .06], [x + .06, y - .24, GATE.z + k + .06], { scan: 'plain', tint: [.62, .42, .16], metal: 1, wet: .5 }, { bevel: .04 }); }
}
/** The kite cutters' yard behind the houses: two lanterns on the walls, a line of glass across from wall to wall with what is left of three kites on it, and
 *  cut paper all over the ground. The kites they mean to sell back hang on the north wall (things.ts) */
function cutters(s: Shape): void {
  for (const [x, wall, out] of [[191.6, -130.5, 1], [199.4, -122.6, -1]] as const) {
    const z = wall + out * .7, y = 398.3; s.tube([[x, y + .5, wall], [x, y + .32, z]], .035, CANE, 5); s.tube([[x, y + .32, z], [x, y + .1, z]], .01, ROPE, 3);
    s.box([x - .15, y - .32, z - .15], [x + .15, y + .1, z + .15], { scan: 'plain', tint: [1, .62, .3], glow: .5 }, { bevel: .06 }); s.lamp({ at: [x, y - .5, z + out * .3], colour: [1, .68, .4], power: 34, reach: 10, kind: 'lamp' });
  }
  const a: V3 = [200.6, 399.1, -130.4], b: V3 = [198.4, 398.9, -122.7], on = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .4 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; s.tube(Array.from({ length: 9 }, (_, i) => on(i / 8)), .01, ROPE, 3);
  for (const [t, tint, long] of [[.24, [.74, .24, .14], 1.1], [.5, [.8, .55, .2], .8], [.73, [.16, .42, .42], 1.25]] as const) { const [x, y, z] = on(t), p: Paint = { scan: 'plain', tint: [...tint], grime: .3 }; for (const [d, w, l] of [[-.34, .3, .72], [.02, .26, 1], [.33, .2, .55]] as const) { const q: V3[] = [[x, y, z + d - w / 2], [x, y, z + d + w / 2], [x + .06, y - long * l, z + d + w * .2], [x + .06, y - long * l * .86, z + d - w * .35]]; s.quad(q[0]!, q[1]!, q[2]!, q[3]!, p); s.quad(q[1]!, q[0]!, q[3]!, q[2]!, p); } }
  for (let i = 0; i < 90; i++) { const x = 187.6 + luck('cut', i) * 15, z = -130 + luck('cut', i + 100) * 6.8, a = luck('cut', i + 200) * 6.28, w = .06 + luck('cut', i + 300) ** 2 * .17, y = GROUND + .035 + luck('cut', i + 400) * .008, t = mod([[.62, .26, .2], [.3, .48, .4], [.7, .52, .25], [.7, .66, .55]] as const, i), p = (q: number, r: number): V3 => [x + Math.cos(a + q) * r, y, z + Math.sin(a + q) * r]; s.quad(p(4.7, w), p(3.1, w * 1.6), p(1.5, w * .6), p(0, w * 1.3), { scan: 'plain', tint: [t[0], t[1], t[2]], grime: .25 }, { normal: [0, 1, 0] }); }
}
/** The wind engine's slab and legs: iron, each leg on a plate (its foot is in things.ts), rings of struts with crosses between them, the head on top. As thick as the city's own, on which he stands */
function tower(s: Shape): void {
  const iron: Paint = { scan: 'metal-flaking', tint: [1.75, .5, .36], wet: .25, grime: .35 }, dark: Paint = { scan: 'metal-sheet', tint: [.8, .78, .75], wet: .3, grime: .5 }, slab: Paint = { scan: 'concrete-cast', tint: [1.35, 1.25, 1.1], wet: .25, grime: .5 }, turn = 239.308;
  const on = (leg: (typeof LEGS)[number], y: number): V3 => { const [a, b] = leg, k = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * k, y, a[2] + (b[2] - a[2]) * k]; };
  s.at([ENGINE.x + .05, 0, ENGINE.z], turn, () => { s.box([-4.5, 419.7, -4.5], [4.5, 420.8, 4.5], slab, { bevel: .06 }); for (const e of [-1, 1]) { s.box([-4.56, 420.45, e * 4.5 - .06], [4.56, 420.72, e * 4.5 + .06], iron, { bevel: .02 }); s.box([e * 4.5 - .06, 420.45, -4.56], [e * 4.5 + .06, 420.72, 4.56], iron, { bevel: .02 }); } });
  for (const leg of LEGS) {
    s.at([leg[0][0], 420.8, leg[0][2]], turn, () => { s.box([-1.1, 0, -1.1], [1.1, .4, 1.1], dark, { bevel: .05 }); });
    s.tube([on(leg, 421), on(leg, 435.7)], .4, iron, 8, true); for (const y of [424.6, 429.4, 433.4]) s.tube([on(leg, y - .22), on(leg, y + .22)], .47, dark, 8, true);
  }
  LEGS.forEach((leg, i) => { const next = LEGS[(i + 1) % 4]!; for (const y of [424.6, 429.4, 433.4]) s.tube([on(leg, y), on(next, y)], .13, iron, 6, true); for (const [low, high] of [[424.6, 429.4], [429.4, 433.4]] as const) { s.tube([on(leg, low), on(next, high)], .05, dark, 5); s.tube([on(next, low), on(leg, high)], .05, dark, 5); } });
  s.at([179.591, 436.7, -174.355], turn, () => { s.box([-1.1, -1, -1.7], [1.1, 1, 1.7], iron, { bevel: .12 }); for (const z of [-1.2, 0, 1.2]) s.box([-1.14, -.9, z - .08], [1.14, 1.04, z + .08], dark, { bevel: .02 }); });
}
/** The board at its back: cream planks with a red border, cut like a swallow's tail at the end, and the swallow itself on both sides */
function vane(s: Shape): void {
  /* (from the street and the wind one sees it against the light: so the paint has a little of its own) */ const cream: Paint = { scan: 'plain', tint: [.8, .66, .42], grime: .35, glow: .012 }, edge: Paint = { scan: 'plain', tint: [.62, .1, .05], grime: .3, glow: .012 }, ink: Paint = { scan: 'plain', tint: [.05, .14, .2], grime: .2 }, iron: Paint = { scan: 'metal-flaking', tint: [1.5, .5, .4], wet: .3, grime: .4 };
  s.at([173.14, 436.9, -178.18], 239.308, () => {
    const n = 11, w = 5.2 / n, half = (z: number): number => 1.25 + (z + 2.6) / 5.2 * .85;
    for (let i = 0; i < n; i++) { const z = -2.6 + i * w, h = half(z + w / 2), gap = i >= n - 3 ? (i - n + 4) * .42 : 0, paint = i === 0 || i >= n - 2 ? edge : cream; for (const e of [-1, 1]) s.box([-.05, e > 0 ? gap : -h, z + .012], [.05, e > 0 ? h : -gap, z + w - .012], paint, { bevel: .01 }); }
    for (const e of [-1, 1]) { s.tube([[0, e * half(-2.6), -2.6], [0, e * half(2.6), 2.6]], .09, RED, 6, true); s.tube([[0, e * .7, -2.5], [0, e * .25, -5.2]], .07, iron, 6); }
    // wings, body, tail: flat pieces a finger thick, nose to the engine
    const bird: readonly (readonly [number, number])[][] = [[[-1.5, .1], [-.7, .3], [.5, .08], [.5, -.08], [-.7, -.3], [-1.5, -.1]], [[-.95, .2], [-.3, 1.15], [.55, 1.45], [.05, .85], [-.1, .2]], [[-.95, -.2], [-.3, -1.05], [.55, -1.3], [.05, -.8], [-.1, -.2]], [[.4, .1], [1.35, .55], [.75, .02]], [[.4, -.1], [1.35, -.55], [.75, -.02]]];
    for (const x of [-.062, .062]) for (const f of bird) for (let i = 1; i + 1 < f.length; i++) { const v = (k: number): V3 => [x, f[k]![1], f[k]![0]], [a, b, c] = [v(0), v(i), v(i + 1)]; s.quad(a, b, c, a, ink); s.quad(a, c, b, a, ink); }
  });
}
/** a lamp in a cage, let down on a long wire between the engine's legs: from the street one sees them stand against it */
function engineLamp(s: Shape): void {
  const { x, z, deck } = ENGINE, y = deck + 6.4; s.tube([[x, y + .3, z], [x, y + 8, z]], .02, DARK, 4); s.box([x - .16, y - .2, z - .16], [x + .16, y + .2, z + .16], { scan: 'plain', tint: [1, .72, .42], glow: .6 }, { bevel: .07 }); s.box([x - .26, y + .2, z - .26], [x + .26, y + .3, z + .26], RED, { bevel: .03 });
  s.lamp({ at: [x, y - .4, z], colour: [1, .7, .42], power: 70, reach: 14, kind: 'lamp' });
}
export const shapes: Shapes = () => {
  const b = new Yard({ ground: STREET }), roofs = new Block({ ground: STREET }), ground = new Shape(), out = new Shape();
  HOUSES.forEach((h, i) => { walls(b, h, i); roof(roofs, h, i); }); LOFTS.forEach((l, i) => loft(roofs.walls, l, i)); clock(roofs.walls); chimneys(roofs.walls); hall(roofs.walls); { const w = HOUSES[0]!; roofs.walls.at([182.3, 399.5, w.z - w.hz], 180, () => arm(roofs.walls, 14)); }
  for (const p of PLANKS) for (let k = 0; k < 4; k++) roofs.walls.box([p.x0, p.y - .07, p.z - .5 + k * .26], [p.x1, p.y + luck('plank', k) * .02, p.z - .27 + k * .26], CANE);
  const paints = { wood: { scan: 'wood-planks', tint: [1.3, 1.02, .74], wet: .2, grime: .45 }, red: RED, iron: { scan: 'metal-flaking', tint: [1.5, .5, .4], wet: .4, grime: .35 } } as const; stair(out, paints); climb(out, paints); street(ground); dusk(ground); litter(ground); yard(ground); for (const g of GUSTS) ring(ground, g); net(out); ropes(out); lanterns(out); cutters(out); tower(out); vane(out); engineLamp(out); workshop(out); strings(out);
  // the fence to the gardens: cane, as high as two men, and the gate in it to the bell makers (../bell-round)
  const inGate = (z: number): boolean => ROUND && Math.abs(z - GATE.z) < GATE.wide / 2 + .1; if (ROUND) gate(out);
  for (let z = -170; z <= -98; z += .34) if (!inGate(z)) out.tube([[205.1 + luck('cane', z) * .08, GROUND, z], [205.1, GROUND + 3.4 + luck('cane', z + 400) * .5, z]], .06, CANE, 5); for (const y of [.8, 2.6]) for (const [z0, z1] of ROUND ? [[-170, GATE.z - GATE.wide / 2], [GATE.z + GATE.wide / 2, -98]] as const : [[-170, -98]] as const) out.tube([[204.98, GROUND + y, z0], [204.98, GROUND + y, z1]], .05, DARK, 5);
  const ridge = new Shape(); ridgeLook(ridge, out); riggers(ridge); const sides = new Shape(); towerSides(sides); const all = [b.walls, roofs.walls, ridge, ground, out, sides];
  return { look: { shapes: { 'kite-houses': b.walls, 'kite-roofs': roofs.walls, 'kite-ridge': ridge, 'kite-towers': sides, 'kite-net': out, cable: cable() }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, wet: ground }, prints: [], lamps: all.flatMap((s) => [...s.lamps]), solids: HOUSES.map((h) => ({ x: h.x, y: (GROUND + h.top) / 2, z: h.z, hx: h.hx, hy: (h.top - GROUND) / 2, hz: h.hz })), ground: { solids: solidsOf() } };
};
