// Where everything stands on the first street, by hand: s metres north of the bridge, q metres out from the road's middle (where.ts).
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import { dice } from '../../look/stand/street';
import { facade } from '../../look/street/dress';
import { beamScale, coils, gate, hoistTower, lamp, load, openSack, poleRack, roofBoard, roofedStall, ropeRail, sacks, yoke } from './made';
import { southEnd } from './end';
import { lodge } from './lodge';
import { FIRST, FROM, HOUSE_SIDES, KIT_TOP, SIDES, TO, YARD } from './plan';
import { BEHIND, HOUSES, NORTH_GATE, NORTH_STALLS, RAIL_STALLS, YARD_STALLS } from './stalls';
import { GATE, HALF, HOIST, ROAD, SHELF, east, spot } from './where';

const STONE: Paint = { scan: 'paving-slabs', tint: [.74, .7, .66], wet: .5, grime: .5 }, YARDS: Paint = { scan: 'paving-slabs', tint: [.56, .5, .44], wet: .45, grime: .75 }, KERB: Paint = { scan: 'concrete-stained', tint: [.95, .9, .84], wet: .4, grime: .6 }, IRON: Paint = { scan: 'metal-flaking', tint: [.6, .56, .52], wet: .6, grime: .8 };
/** the road's stones are this much smaller than the scan has them */
const FINE = 1.7;
/** the paving: the road, its kerb, and the shelf behind it up to the walls. Into the street's wet floor */
export function paving(wet: Shape): void {
  const r = dice(41), step = 2.4, n = Math.round((TO - FROM) / step), at = (s: number, q: number, up: number): V3 => { const v = spot(s, q); return [v[0], up, v[2]]; };
  for (let i = 0; i < n; i++) {
    const a = FROM + (TO - FROM) * i / n, b = FROM + (TO - FROM) * (i + 1) / n, u = (a - FROM), back = a > YARD.from - 1 && a < YARD.to + 1 ? 15.5 : a > FIRST - 1 ? 17.5 : 9.8;
    for (let q = -HALF; q < HALF - .01; q += 2) { const worn = Math.abs(q + .6) < 1.7, k = .82 + r() * .34; wet.quad(at(a, q + 2, ROAD + .012), at(b, q + 2, ROAD + .012), at(b, q, ROAD + .012), at(a, q, ROAD + .012), { ...STONE, tint: [.92 * k, .84 * k, .75 * k], wet: worn ? .75 + r() * .25 : .35 + r() * .3, grime: worn ? .35 : .6 }, { uv: [[u, q + 2], [u + step, q + 2], [u + step, q], [u, q]].map(([x, y]) => [x! * FINE, y! * FINE] as const) }); }
    wet.quad(at(a, -HALF - .26, ROAD + .03), at(a, -HALF, ROAD + .03), at(b, -HALF, ROAD + .03), at(b, -HALF - .26, ROAD + .03), KERB, { u0: 0, v0: u }); wet.quad(at(b, -HALF - .26, SHELF), at(a, -HALF - .26, SHELF), at(a, -HALF - .26, ROAD + .03), at(b, -HALF - .26, ROAD + .03), KERB, { u0: u });
    for (let q = -HALF - .26; q > -back; q -= 2.4) wet.quad(at(a, q, SHELF + .03), at(b, q, SHELF + .03), at(b, q - 2.4, SHELF + .03), at(a, q - 2.4, SHELF + .03), YARDS, { u0: u + 7, v0: q });
  }
}
/** hands the street kit's block all that is ours */
export function byHand(b: Block): void {
  const s = b.walls, kerb = ROAD - SHELF; b.at(GATE.at, GATE.turn, () => gate(b)); b.at(spot(HOIST.s, HOIST.q), east(HOIST.s), () => hoistTower(b));
  RAIL_STALLS.forEach(([a, wide, cloth, sells], i) => b.at(spot(a, HALF - .32, .012), east(a) + 180, () => roofedStall(b, { seed: 11 + i * 5, wide, cloth, sells, ground: ROAD, reach: 2, behind: BEHIND })));
  YARD_STALLS.forEach(([a, q, wide, cloth, out, sells], i) => b.at(spot(a, q, .03), east(a) + (out ? 0 : 180), () => roofedStall(b, { seed: 73 + i * 7, wide, cloth, sells, ground: ROAD - kerb, reach: 1.8 })));
  // rice stands open before the shops, and the rows' boards stand on their roofs
  for (const [a, q, n] of [[-12.6, -12.3, 4], [-3.6, -12.9, 5], [3.8, -12.4, 3], [28.9, -8, 3], [36.6, -8.4, 4], [-25.6, -7.4, 3], [21.2, -5.2, 4]] as const) for (let i = 0; i < n; i++) b.at(spot(a + i * .62, q + (i % 2) * .16, .03), a * 9 + i * 70, () => openSack(s, Math.round(a * 5) + i * 3 + 90, .24 + (i % 3) * .02));
  for (const [a, q, up, sign, wide, high] of [[-1.7, -14.3, 4.95, 'rice', 3.9, 1.5], [-9.6, -13.9, 4.5, 'tea', 2.6, 1.1], [7.6, -13.4, 4.4, 'herbal', 2.8, 1.1]] as const) b.at(spot(a, q, up), east(a), () => roofBoard(b, sign, wide, high, Math.round(a + 40)));
  SIDES.forEach((w, i) => facade(b, { left: w.left, right: w.right, from: SHELF + 3.4, top: KIT_TOP, seed: 61 + i, reach: 1 })); bridge(b);
  // lamps the homes have hung out over the yard: they show the rock
  for (const [a, q, up] of [[-12, -18.4, 8], [-4.6, -18.8, 14], [1.4, -18.6, 7.5], [9.6, -17.6, 11], [-9, -18.6, 21], [5.6, -18.2, 23], [30.4, -15, 7], [36.6, -14.6, 12]] as const) { const at = spot(a, q, up); s.tube([[at[0], at[1] + .1, at[2]], [at[0] - 1.6, at[1] + .5, at[2] + .3]], .025, IRON, 5); s.tube([[at[0], at[1] - .08, at[2]], [at[0], at[1] + .12, at[2]]], .15, { scan: 'metal-green', tint: [.9, 1, .9], grime: .6 }, 10, true); s.lamp({ at: [at[0], at[1] - .3, at[2]], colour: [1, .7, .42], power: 120, reach: 15, kind: 'lamp' }); }
  // north of the painted gate: stalls, what the porters leave lying in the open yard, cloth before the houses, lanterns from house to rail
  NORTH_STALLS.forEach(([a, wide, cloth, sells], i) => b.at(spot(a, HALF - .32, .012), east(a) + 180, () => roofedStall(b, { seed: 131 + i * 5, wide, cloth, sells, ground: ROAD, reach: 2, behind: BEHIND })));
  HOUSE_SIDES.forEach((w, i) => facade(b, { left: w.left, right: w.right, from: SHELF + w.from, top: SHELF + w.top, seed: 81 + i, reach: .9 }));
  for (const [a, q, wide, high, turn] of [[44, -15.4, 3, 5, 0], [54.2, -15.4, 3, 6, 0], [91.3, -7.3, 2, 5, 4]] as const) b.at(spot(a, q, .03), east(a) + turn, () => sacks(b, { wide, high, seed: Math.round(a * 10 + 200) }));
  // what the gangs have at the edge of their camps: at the toll a pole for a barrier and a tin for the money; where loads are emptied, sacks, one of them burst
  b.at(spot(-7, 2.72, .47), east(-7), () => { s.tube([[-1.3, 0, .02], [-.4, .012, 0], [.5, .01, 0], [1.35, 0, -.03]], .028, { scan: 'wood-planks', tint: [1.1, .82, .5], wet: .3, grime: .5 }, 7, true); }); s.at(spot(-5.95, 2.6, .43), 0, () => { s.tube([[0, 0, 0], [0, .15, 0]], .085, { scan: 'metal-flaking', tint: [.5, .07, .05], grime: .5 }, 12); s.tube([[0, 0, 0], [0, .06, 0]], .08, { scan: 'metal-flaking', tint: [.72, .55, .2], metal: .8 }, 10, true); });
  b.at(spot(-30.2, -7.6, .03), east(-30), () => sacks(b, { wide: 2, high: 2, seed: 61 })); b.at(spot(-28.9, -7.3, .03), east(-29) + 25, () => { openSack(s, 64, .27); turned(s, [.42, 0, .3], [[.52, 0], [.36, .035], [.16, .085], [.01, .11]], { scan: 'plaster-mossy', tint: [1.3, 1.15, .8], grime: .2 }, 13); }); load(b, 'basket', spot(-31.4, -7, .03), 40, 9);
  lodge(b); southEnd(b);
  for (const [a, q, turn, cans] of [[57.6, -5.6, 0, 1], [69.6, -5.7, 4, 0], [92.4, -6.2, 60, 0]] as const) b.at(spot(a, q, .03), east(a) + turn, () => yoke(b, { seed: Math.round(a * 3 + 90), cans: !!cans }));
  b.at(spot(49.2, -16, .03), east(49), () => poleRack(s, 411, 13));
  for (const [a, q, wide, seed] of [[58.6, -9.35, 3.9, 74], [62.6, -9.3, 3.7, 79], [67.2, -9.15, 3.9, 83], [73, -8.6, 3.8, 88], [77.8, -8.5, 3.6, 92], [83.4, -9.1, 3.8, 97], [88.2, -8.95, 3.9, 104]] as const) b.at([0, -kerb, 0], 0, () => { const v = spot(a, q, 3.05); b.draw('awning', [v[0], v[1] + kerb, v[2]], east(a), { seed, wide, reach: 1.7 + seed % 3 * .25 }); });
  // the scale where loads are weighed before they go up, and what waits for it
  b.at(spot(-3.4, -8.6, .03), east(-3.4) + 8, () => beamScale(b));
  for (const [a, q, wide, high, turn] of [[-1.2, -11.2, 3, 5, 4], [-5.6, -11.3, 2, 4, -8], [.6, -8.2, 2, 3, 85], [6.9, -11.6, 3, 6, 0], [7.6, -8.6, 2, 3, -20], [28.6, -6.6, 2, 4, 6], [-16.3, -10.4, 2, 5, 90]] as const) b.at(spot(a, q, .03), east(a) + turn, () => sacks(b, { wide, high, seed: Math.round(a * 10 + 200) }));
  for (const [a, q, turn, cans] of [[-6.3, -8.7, 20, 0], [10.6, -8.8, 70, 1], [6.1, -6.7, 70, 0], [-15.6, -5.6, 4, 1], [16, -5.3, 8, 0], [38.2, -6.6, 80, 0]] as const) b.at(spot(a, q, .03), east(a) + turn, () => yoke(b, { seed: Math.round(a * 3 + 90), cans: !!cans }));
  for (const [a, q, turn] of [[-1, -13.6, 0], [10.6, -11, 70], [-26.6, -8.1, 0]] as const) b.at(spot(a, q, .03), east(a) + turn, () => poleRack(s, Math.round(a * 7 + 300)));
  for (const [a, q] of [[-14.6, -12.6], [9.2, -12.6], [30.2, -7.4], [-24.9, 3.2]] as const) b.at(spot(a, q, .03), a * 20, () => coils(s, Math.round(a + 50), 4));
  // loose loads along the kerb and between the stalls
  for (const [a, q, what, turn] of [[-31.2, 3.1, 'basket', 0], [-20.9, 3.2, 'basket', 40], [-20.4, 2.7, 'basket', 10], [-14.6, 3.2, 'bale', 80], [11, 3.2, 'basket', 0], [21.5, 3.2, 'bale', 85], [21.4, 2.6, 'sack', 20], [32.9, 3.2, 'basket', 70], [-10.4, -5.2, 'basket', 0], [-7, -5.6, 'basket', 30], [6.6, -5.4, 'bale', 12], [5.6, -12.4, 'bale', 4], [5.6, -12.9, 'bale', 9], [12.8, -5.6, 'basket', 0], [13.4, -5.3, 'basket', 60], [18.4, -5.6, 'bale', 6], [25.9, -5.4, 'basket', 0], [-17.3, -7.1, 'bale', 0], [-28.2, -6.4, 'basket', 0], [35.9, -7.4, 'bale', 30]] as const) load(b, what, spot(a, q, q < -HALF ? .03 : .015), east(a) + turn, Math.round(a * 11 + 500));
  for (const [a, q] of [[-26, 3.4], [-15.4, 3.3], [15.4, 3.3], [27, 3.3], [28, 3.35]] as const) b.draw('crates', spot(a, q, .015), east(a) + 180 + a, { seed: Math.round(a * 3 + 120) });
  // green where nobody sells, along the rail and on the kerb
  for (const [a, n] of [[-6.6, 4], [6, 4], [16.8, 3], [38.4, 5]] as const) for (let i = 0; i < n; i++) b.draw('pot', spot(a + i * .55, 3.5 - (i % 2) * .08, .015), i * 77, { seed: Math.round(a) * 3 + i * 5 + 40, high: .45 + (i * 5 % 4) * .12 });
  // the shops' cloth over the yard and before the towers
  for (const [a, q, wide, seed] of [[-12, -14.45, 3.9, 3], [-8, -14.35, 3.6, 8], [-3.9, -14.9, 4, 14], [.4, -14.85, 3.6, 21], [4.6, -14.2, 3.6, 30], [8.3, -13.8, 3.6, 37], [15.4, -7.25, 3.6, 41], [22.8, -6.8, 3.7, 44], [-25, -8.65, 3.9, 52], [30, -8.75, 3.9, 57], [34.4, -9.2, 3.6, 62], [38.6, -9.8, 3.4, 66], [-33, -9.5, 3.8, 71]] as const) b.at([0, -kerb, 0], 0, () => { const v = spot(a, q, 3.05); b.draw('awning', [v[0], v[1] + kerb, v[2]], east(a), { seed, wide, reach: 1.7 + seed % 3 * .25 }); });
  strings(b);
}
/** The bridge's western half, from the gate back towards the square: planks over the city's plain slab, and a railing on both sides */
export const BRIDGE = { from: [-196, 142] as const, west: [-212.4, 138.7] as const, east: [-136, 141.2] as const, half: 3.72 } as const;
function bridge(b: Block): void {
  const s = b.walls, legs = [[BRIDGE.west, BRIDGE.from], [BRIDGE.from, BRIDGE.east]] as const, r = dice(77);
  for (const [i, [p, q]] of legs.entries()) { const long = Math.hypot(q[0] - p[0], q[1] - p[1]), turn = Math.atan2(-(q[1] - p[1]), q[0] - p[0]) * 180 / Math.PI; b.at([p[0], SHELF, p[1]], turn, () => {
    for (let x = i ? 0 : -.75; x < long; x += .42) { const k = .75 + r() * .45, e = (r() - .5) * .1; s.box([x, .012, -BRIDGE.half - .36 + e], [Math.min(long, x + .4), .05 + r() * .008, BRIDGE.half + .36 + e], { scan: 'wood-planks', tint: [1.2 * k, .98 * k, .76 * k], wet: .5, grime: .6, turn: true }, { skip: 'y' }); }
    for (const z of [-1, 1]) s.at([i ? 0 : 1.6, .04, z * BRIDGE.half], 0, () => ropeRail(s, long - (i ? 0 : 1.6), 3 + i * 5 + z)); }); }
}
/** lanterns on cords from the towers to the hoist and the gate, and lamps on posts along the railing */
function strings(b: Block): void {
  const s = b.walls, cord = (a: V3, z: V3, n: number, sag: number, lit: number): void => { const at = (t: number): V3 => [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (z[2] - a[2]) * t]; s.tube(Array.from({ length: 13 }, (_, i) => at(i / 12)), .011, { scan: 'plain', tint: [.03, .03, .03] }, 4); for (let i = 1; i <= n; i++) { const p = at(i / (n + 1)), q = .17 + (i * 7 % 3) * .025; lamp(s, [p[0], p[1] - q * 2 - .05, p[2]], q, i % 4 === 2 ? [1, .5, .1] : [1, .17, .05]); if (i % lit === 1) s.lamp({ at: [p[0], p[1] - .7, p[2]], colour: [1, .45, .2], power: 30, reach: 9, kind: 'lamp' }); } };
  for (const [a, from, z, up] of [[47, -14, 48.4, 6.5], [55.8, -9.5, 53.8, 9], [63, -9.4, 61.4, 8.2], [70.2, -8.7, 72.6, 8.4], [79, -8.5, 80, 7.8], [87, -9, 88.4, 9.5], [90.8, -9, 97, 6.6]] as const) cord(spot(a, from, up), spot(z, 3.7, 4.6), 6, .8, 3);
  const top = spot(HOIST.s, HOIST.q + 1.6, 13), mid = spot(HOIST.s, HOIST.q + 1.6, 9.5), g = GATE.at, up = (v: V3, y: number): V3 => [v[0], v[1] + y, v[2]];
  cord(top, spot(-18.8, -8.2, 9.4), 9, 1.7, 4); cord(top, spot(12.6, -7.1, 9), 5, .7, 3); cord(mid, up([g[0] - 1.1, g[1], g[2] - 3.6], 5.5), 6, .9, 3); cord(mid, up([g[0] + .9, g[1], g[2] + 3.6], 5.5), 6, 1, 3); cord(spot(-18.9, -8.2, 6.4), spot(-13.4, 3.7, 4.6), 5, .7, 3); cord(spot(26.4, -6.5, 6), spot(29, 3.7, 4.6), 4, .5, 2); cord(spot(15.2, -7.1, 6.6), spot(17.6, 3.7, 4.6), 4, .6, 2);
  for (const a of [-31.1, -13.4, 17.6, 29, 40, 48.4, 53.8, 61.4, 72.6, 80, 88.4, 97]) { const at = spot(a, 3.72); s.tube([at, [at[0], at[1] + 4.7, at[2]]], .05, IRON, 8, true); if (a === -31.1 || a === 40 || a === 61.4 || a === 88.4) b.at(at, east(a) + 180, () => { s.tube([[0, 4.5, 0], [0, 4.62, .5], [0, 4.5, 1]], .025, IRON, 6); s.tube([[0, 4.32, 1], [0, 4.5, 1]], .17, { scan: 'metal-green', tint: [.9, 1, .9], grime: .5 }, 12, true); s.lamp({ at: [0, 4.15, 1], colour: [1, .72, .42], power: 70, reach: 12, kind: 'lamp' }); }); }
}
/** What stops feet: [s, q, up, half along the road, half its height, half across it, degrees more than the road's own turn] */
type Stop = readonly [s: number, q: number, up: number, along: number, high: number, out: number, more?: number];
export const STOPS: readonly Stop[] = [
  ...RAIL_STALLS.map(([a, w]): Stop => [a, HALF - .85 - BEHIND, 0, w / 2, .5, .5]), ...YARD_STALLS.map(([a, q, w, , out]): Stop => [a, q + (out ? .55 : -.55), 0, w / 2, .5, .5]),
  ...NORTH_STALLS.map(([a, w]): Stop => [a, HALF - .85 - BEHIND, 0, w / 2, .5, .5]), ...[-1, 1].map((k): Stop => [NORTH_GATE.s, k * NORTH_GATE.half, 0, .7, 2.2, .14]), [44, -15.9, 0, 1.2, .55, .5], [54.2, -15.9, 0, 1.2, .65, .5], [91.3, -7.8, 0, .8, .55, .5, 4], [-30.2, -8, 0, .8, .25, .5],
  ...[[-1.7, 1.8], [-11.7, 1.3], [4.4, 1]].map(([a, l]): Stop => [a!, -12.5, 0, l!, .25, .3]),
  [-1.2, -11.7, 0, 1.2, .55, .5, 4], [-5.6, -11.8, 0, .8, .45, .5, -8], [6.9, -12.1, 0, 1.2, .65, .5], [28.6, -7.1, 0, .8, .45, .5], [-3.4, -8.6, 0, .85, .65, .55, 8],
];
export const SHOPS = [[-10.1, -16.4, 4.1, 2.25], [-1.75, -16.8, 4.4, 2.45], [6.4, -15.9, 3.8, 2.2], [-31.4, -11.3, 3.7, 2.5], [34, -11.3, 6.6, 2.3]] as const;
