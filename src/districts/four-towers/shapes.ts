// The Four Towers' shapes: all that is drawn and reckoned, without a picture, so that a worker can do it (src/zone/city/shapes.ts).
import type { Solid } from '../../core/place';
import { Block } from '../../look/kit/block';
import { Shape } from '../../look/parts/shape';
import { overWay } from '../../look/street/over-way';
import { settledBy } from '../../zone/city/district';
import type { Shapes } from '../../zone/city/shapes';
import { cradles, cradleSolids } from './cradles';
import { shadeOfGallery, solidsInGallery } from './gallery';
import { bridgeEnd } from '../goodnight-bridge-end/open';
import { kiteStair } from '../kite-stair/open';
import { openCrossings } from '../linen-walk/guards';
import { GATES, POSTS, SILL, WALLS, court, courtFloor } from './court';
import { lane, laneFloor } from './lane';
import { A, B, BASIN, BENCHES, BRIDGE, C, COLUMN, COLUMNS, COLUMNS_B, COURT, D, DICE, DOOR, HALL, HATCH, HEDGED, HOUSES, LANE, LIFT, LIFT_B, LOBBY, OUT, RAFT, ROAD, ROCK, SHOP, TERRACE, TREE, TREES, Y, east, edge, moved, onTerrace } from './plan';
import { BAND, BAR, R, RIBBON, TABLES, mourned, party, round, seats } from './party';
import states from './states.json';
import { furniture, paving, railRuns, rails, treeAt, water } from './road';
import { north } from './north';
import { LIGHTS, TERRACE_RUNS, house, terrace, terraceFloor } from './terrace';
import { ballroom, gardenTower, tower } from './tower';

export interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
/** from one corner to the other */
const span = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Flat => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, yaw: 0 });
/** the ballroom's glass, 80 m over the road: 32 panes all round, but for the hole to the red bridge */
export function glass(): Flat[] {
  const n = 32, r = A.r - .3, y = (A.ball + A.lid) / 2, hy = (A.lid - A.ball) / 2, step = Math.PI * 2 / n;
  const panes = Array.from({ length: n }, (_, i) => i).filter((i) => i !== 7 && i !== 8).map((i): Flat => { const t = (i + .5) * step, q = r * Math.cos(step / 2); return { x: A.x + Math.sin(t) * q, y, z: A.z + Math.cos(t) * q, hx: r * Math.sin(step / 2) + .05, hy, hz: .11, yaw: t }; });
  const wide = Math.sin(step) * r + .1; return [...panes, span(OUT.x - .4, A.ball, OUT.z1, OUT.x + .2, A.lid, A.z + wide), span(OUT.x - .4, A.ball, A.z - wide, OUT.x + .2, A.lid, OUT.z0)];
}
/** what stands in the ballroom: tables, chairs, the bar and its shelves, the stage */
export function furnishings(): Flat[] {
  const y = A.ball, turned = (deg: number, r: number, hx: number, high: number, hz: number): Flat => ({ ...round(deg, r), y: y + high / 2, hx, hy: high / 2, hz, yaw: deg * Math.PI / 180 }), n = 6, w = (BAR.to - BAR.from) / n;
  return [
    ...TABLES.map((d) => turned(d, R, .68, .77, .68)), ...TABLES.flatMap((d) => seats(d).map(({ x, z, look }): Flat => ({ x, z, y: y + .47, hx: .22, hy: .47, hz: .22, yaw: look * Math.PI / 180 }))),
    ...Array.from({ length: n }, (_, i) => BAR.from + (i + .5) * w).flatMap((d) => [turned(d, BAR.r, BAR.r * Math.tan(w / 2 * Math.PI / 180) + .05, BAR.high, BAR.half), turned(d, BAR.back, BAR.back * Math.tan(w / 2 * Math.PI / 180), 1.98, .22)]),
    turned(BAND.deg, BAND.r, BAND.half, BAND.high, BAND.deep), turned(BAND.deg, BAND.r + BAND.deep - .5, BAND.half, 1.5, .1),
  ];
}
/** the same at another tower (Shape.at's turn) */
const there = (t: { x: number; z: number; turn: number }, q: Flat): Flat => ({ ...q, ...moved(t, q.x, q.z), yaw: q.yaw + t.turn * Math.PI / 180 });
/** the lobby's glass and the columns before it */
const FOOT: readonly Flat[] = [span(LOBBY.x - .05, RAFT, -136.8, LOBBY.x + .15, RAFT + 9.4, -110.8), ...COLUMNS.map((q) => span(COLUMN.x - COLUMN.half, RAFT, q - COLUMN.half, COLUMN.x + COLUMN.half, A.sill, q + COLUMN.half))];
export const stops = ({ yaw, ...q }: Flat): Solid => ({ tone: 'wall', ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
/** The ballroom without its tower, in the city's metres, for a mission that is danced in it: what one sees from within with its lamps, and all that is solid there. In the
 *  city the floor, the eight columns and the lifts in the middle are the city's own pieces; here they come along */
export function ballroomAlone(): { shape: Shape; solids: Solid[] } {
  const shape = new Shape(); ballroom(shape, true); party(shape);
  const columns = Array.from({ length: 8 }, (_, i): Flat => { const t = (i + .5) / 8 * Math.PI * 2; return { x: A.x + Math.cos(t) * 11.2, y: (A.ball + A.lid) / 2, z: A.z + Math.sin(t) * 11.2, hx: .8, hy: (A.lid - A.ball) / 2, hz: .8, yaw: -t }; });
  return { shape, solids: [span(HALL.min.x, A.ball - .5, HALL.min.z, HALL.max.x, A.ball, HALL.max.z), span(A.x - 2.76, A.ball, A.z - 2.76, A.x + 2.76, A.lid, A.z + 2.76), ...columns, ...glass(), ...furnishings()].map(stops) };
}
const LOBBY_B: readonly Flat[] = (() => { const { z, half: w, high, back } = LIFT_B, x0 = LOBBY.x - .05, x1 = LOBBY.x + .15, top = RAFT + 9.4; return [
  span(x0, RAFT, -165.5, x1, top, z - w), span(x0, RAFT, z + w, x1, top, -141.5), span(x0, RAFT + high, z - w, x1, top, z + w), span(x0, RAFT - .1, z - w, back, RAFT + .014, z + w),
  span(back, RAFT, z - w - .1, back + .1, RAFT + high, z + w + .1), ...[-1, 1].map((e) => span(x1, RAFT, z + e * (w + .05) - .05, back, RAFT + high, z + e * (w + .05) + .05)), span(x1, RAFT + high, z - w - .1, back + .1, RAFT + high + .1, z + w + .1)];
})();
/** what of ours one bumps into or stands on */
export function solidsOf(): Flat[] {
  const { x, z, wide, high } = DOOR, top = ROCK + LANE.high + .12, e = wide / 2;
  return [
    ...glass(), ...furnishings(), ...[...railRuns(), ...TERRACE_RUNS].map(({ at: [a, foot, c], turn, long }): Flat => { const t = turn * Math.PI / 180; return { x: a + Math.cos(t) * long / 2, y: foot + .56, z: c - Math.sin(t) * long / 2, hx: long / 2, hy: .56, /* (no thicker than .16: tools/zone/find-rails.ts takes nothing else for a railing, and would lay no edge over it) */ hz: .15, yaw: t }; }),
    // the terrace's threshold over the gap, and its two posts
    ...[[(TERRACE.gap[0] + TERRACE.gap[1]) / 2, 0, (TERRACE.gap[1] - TERRACE.gap[0]) / 2, .13, TERRACE.gate, Y - .118] as const, ...LIGHTS.map(([a, b]) => [a, b, .26, 1.1, .26, ROCK + 1.1] as const)].map(([a, b, hx, hy, hz, y]): Flat => { const [x, z] = onTerrace(a, b); return { x, y, z, hx, hy, hz, yaw: TERRACE.turn * Math.PI / 180 }; }),
    ...TREES.map((q) => span(treeAt(q) - TREE.half, Y, q - TREE.half, treeAt(q) + TREE.half, Y + .6, q + TREE.half)), ...TREES.map((q) => span(treeAt(q) - .08, Y + .6, q - .08, treeAt(q) + .08, Y + 2, q + .08)),
    ...BENCHES.map((q) => span(treeAt(q) - .34, Y, q - .95, treeAt(q) + .14, Y + .5, q + .95)), /* (higher than its rim, or he walks up and stands on the water) */ span(BASIN.x0, Y, BASIN.z0, BASIN.x1, Y + .95, BASIN.z1),
    // the lobby's glass, the columns, the garden wall with its hole and the open leaf
    ...WALLS.map(([a, c, d, e], i) => span(a - (a === d ? .3 : 0), ROCK, c - (c === e ? .3 : 0), d + (a === d ? .3 : 0), Y + (!i ? .55 : i < 3 ? 2.3 : 1.5), e + (c === e ? .3 : 0))), ...POSTS.map(([a, c, h]) => span(a - .27, ROCK, c - .27, a + .27, Y + h, c + .27)), ...GATES.map(([a, c, d, e, h]) => span(a, ROCK, c, d, Y + h, e)), span(SILL.x0, Y - .45, SILL.z0 - .2, SILL.x1, Y + .008, SILL.z1 + .2), ...[SILL.z0 - .12, SILL.z1 + .12].map((z) => span(SILL.x0 + .5, Y, z - .11, SILL.x1, Y + SILL.high, z + .11)),
    ...[0, 1, 2, 3].map((k): Flat => ({ x: COURT.pine[0], y: Y + .22, z: COURT.pine[1], hx: COURT.ring, hy: .23, hz: COURT.ring * Math.tan(Math.PI / 8), yaw: k * Math.PI / 4 })), span(COURT.pine[0] - .3, Y, COURT.pine[1] - .3, COURT.pine[0] + .3, Y + 3, COURT.pine[1] + .3),
    ...FOOT, ...[C, D].flatMap((t) => FOOT.map((q) => there(t, q))), ...HOUSES.map((h) => span(h.x0, ROCK, h.z0, h.x1, h.top, h.z1)), span(136.3, ROCK, -200.1, 136.6, ROCK + 3.5, -197.2), span(136.3, ROCK, -167.2, 136.6, ROCK + 3.5, -165.6),
    // (the garden tower's lobby: its glass, open where the lift is, and the lift's car; the gallery it goes to is no Flat: solidsInGallery)
    ...LOBBY_B, span(HEDGED.x - .3, Y, HEDGED.from, HEDGED.x + .3, Y + 1.7, BRIDGE.z0), span(HEDGED.x - .3, Y, BRIDGE.z1, HEDGED.x + .3, Y + 1.7, HEDGED.to), ...COLUMNS_B.map((q) => span(COLUMN.x - COLUMN.half, RAFT, q - COLUMN.half, COLUMN.x + COLUMN.half, A.sill, q + COLUMN.half)),
    span(x, ROCK, LANE.z0 - .3, x + .3, top, z - e), span(x, ROCK, z + e, x + .3, top, LANE.z1 + .3), span(x, ROCK + high, z - e, x + .3, top, z + e), span(x + .3, ROCK, z - e - .1, x + .3 + wide - .06, ROCK + high, z - e + .02),
    span(LANE.x0, ROCK, LANE.z1, LANE.x1, top, LANE.z1 + .16), span(LANE.x0, ROCK, LANE.z0 - .16, LANE.x1, top, LANE.z0), span(LANE.x1, ROCK, LANE.z0 - .2, LANE.x1 + .2, ROCK + 9, LANE.z1 + .2), span(LIFT.x, ROCK, LANE.z0 - .2, LANE.x1, ROCK + 9, LIFT.z - LIFT.half), span(LIFT.x, ROCK, LIFT.z + LIFT.half, LANE.x1, ROCK + 9, LANE.z1 + .2), span(LIFT.x, ROCK + LIFT.high, LIFT.z - LIFT.half, LANE.x1, ROCK + 9, LIFT.z + LIFT.half), span(HATCH.x - 1.35, ROCK + HATCH.from - .06, LANE.z0, HATCH.x + 1.35, ROCK + HATCH.from, LANE.z0 + .34),
    // what stands along the lane's walls
    span(138, ROCK, LANE.z1 - .62, 139.45, ROCK + 1.1, LANE.z1), span(SHOP.x - SHOP.half, ROCK, SHOP.z0, SHOP.x + SHOP.half, ROCK + SHOP.high, SHOP.z1), span(SHOP.x - SHOP.mirror - .42, ROCK, LANE.z1 - .32, SHOP.x - SHOP.mirror + .42, ROCK + 1, LANE.z1), span(SHOP.x + SHOP.mirror - .36, ROCK, LANE.z1 - .14, SHOP.x + SHOP.mirror + .36, ROCK + 1.72, LANE.z1), span(153.2, ROCK, LANE.z0, 154, ROCK + 1.1, LANE.z0 + .55), ...DICE.carts.map((a) => span(a, ROCK, DICE.z0, a + DICE.long, ROCK + 1.2, DICE.z1)), span(DICE.x - .22, ROCK, DICE.z - .22, DICE.x + .22, ROCK + .62, DICE.z + .22),
  ];
}
/** Where the dressed road ends he could leap over gate, hedge or railing, and the city would set him back: so nothing one sees goes on upwards there, for him alone */
export const UNSEEN: readonly Flat[] = [span(bridgeEnd() ? 140.2 : 132.2, Y, COURT.z1 + .3, COURT.x1 + .3, Y + 9, COURT.z1 + .4), ...(kiteStair() ? [[COURT.z0 - .5, COURT.gap[0] + .27], [COURT.gap[1] - .27, COURT.z1 + .4]] as const : [[COURT.z0 - .5, COURT.z1 + .4]] as const).map(([a, b]) => span(COURT.x1, Y, a, COURT.x1 + .1, Y + 9, b)), span(130.4, Y, ROAD.from - .1, 139.6, Y + 9, ROAD.from)];
/** Over every railing at the drop, and over the hedge: what holds him, and him alone, when he leaps at it at a run (`edge`, src/core/physics.ts). It lets him back in from outside.
 *  tools/zone/rails.mjs lays none on the road: there the city's slab goes on for a foot behind the railing, and it takes that for no drop */
export const edges = (): Solid[] => [...railRuns().map((r) => ({ ...r, more: .1, inside: (z: number) => [edge(z) + 4, z] as const })), ...TERRACE_RUNS.map((r, i) => ({ ...r, more: [2, 6].includes(i) ? .3 : .1, inside: () => onTerrace([2, 6].includes(i) ? 7.4 : 4.6, 0) })), /* (and both sides of the sill to the cliff's stair) */ ...[SILL.z0 - .12, SILL.z1 + .12].map((z) => ({ at: [COURT.x1, Y, z] as const, turn: 0, long: SILL.x1 - COURT.x1, more: 0, inside: () => [155.7, -105] as const }))].map(({ at: [x, foot, z], turn, long, more, inside }): Solid => {
  const t = turn * Math.PI / 180, mx = x + Math.cos(t) * long / 2, mz = z - Math.sin(t) * long / 2, [ix, iz] = inside(mz);
  return { ...stops({ x: mx, y: foot + 1.12 + 4, z: mz, hx: long / 2 + more, hy: 4, hz: .06, yaw: t }), /* (which side the drop is on) */ edge: Math.sin(t) * (ix - mx) + Math.cos(t) * (iz - mz) > 0 ? -1 : 1 };
}).flatMap(openCrossings);
/** the tower itself, for the light alone: the city keeps its body */
const BODY: readonly Flat[] = [span(LOBBY.back, RAFT, -132.8, 158.2, A.sill, -114.8), span(136.2, A.sill, -136.8, 162.2, 368, -110.8), span(139.6, 368, -133.4, 158.8, 373.2, -114.2), span(137.2, 373.2, -135.8, 161.2, A.neck, -111.8), span(134, 406, -139, 164.4, A.top, -108.6),
  span(LOBBY.back, RAFT, -161.6, 157.8, A.sill, -145.4), ...shadeOfGallery().map(({ x, y, z, hx, hy, hz }): Flat => ({ x, y, z, hx, hy, hz, yaw: 0 })), ...B.bodies.slice(1).map(([x, deep, wide, y0, y1]) => span(x - deep, y0, B.z - wide, x + deep, y1, B.z + wide)),
  ...[C, D].map((t) => there(t, span(LOBBY.back, RAFT, -132.8, 158.2, A.sill, -114.8))), there(C, span(136.2, A.sill, -136.8, 162.2, C.podium, -110.8)), ...C.slabs.map(([off, top]) => there(C, span(A.x + off - C.deep, C.podium, -136.8, A.x + off + C.deep, top, -110.8))),
  ...D.bodies.map(([q, y0, y1]) => there(D, span(A.x - q, y0, A.z - q, A.x + q, y1, A.z + q)))];
export const drawn = (): { b: Block; wet: Shape } => { const b = new Block({ ground: Y }), wet = new Shape(); paving(wet); courtFloor(wet); water(wet); laneFloor(wet); terraceFloor(wet); terrace(b.walls); house(b); rails(b.walls); furniture(b); tower(b.walls); gardenTower(b.walls, b.leaves); cradles(b.walls); north(b); party(b.walls); lane(b); court(b); return { b, wet }; };
export const shapes: Shapes = () => {
  const { b, wet } = drawn(), own = solidsOf(), after = settledBy().includes(states.ribbon), seat = round(RIBBON.deg, RIBBON.r); if (after) mourned(b.walls);
  const shade = [...own.filter((q) => q.hx * q.hz > .2 && q.y < A.ball), ...BODY];
  const way = [ROAD.from + .5, -222, -213, -204, -195, -186, -177, -168, -157, -145, -137, -129, -121, -113, -105, ROAD.to - .5].map((z) => ({ at: [(edge(z) + east(z)) / 2 + .7, Y, z] as const, free: 4 })), open = [139, 143, 147.2, 151, 154].map((x) => ({ at: [x, Y, -106.6] as const, free: 4 })), back = [LANE.x0 + .6, 145, 154, LIFT.x - .4].map((x) => ({ at: [x, ROCK, (LANE.z0 + LANE.z1) / 2] as const, free: 2.2 }));
  // (and out of the pine's crown, whose lowest branches hang over the ring's rim: a leaf half a metre before the lens is as large as a man)
  const [px, pz] = COURT.pine, crown = [22, 67, 112, 157].map((deg) => ({ x: px - .9, y: Y + 4.2, z: pz - .25, hx: 2.95, hy: 2.05, hz: 1.25, yaw: deg * Math.PI / 180 }));
  const lens = [...[way, open, back].flatMap((w) => overWay([b.walls, b.awnings], shade, w)), ...crown];
  return { look: { shapes: { 'four-towers': b.walls }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, rock: b.rock, wet, lens }, lamps: b.walls.lamps, prints: [], solids: shade, ground: { solids: [...[...own, ...UNSEEN, ...(after ? [{ x: seat.x, y: A.ball + .5, z: seat.z, hx: .22, hy: .5, hz: .22, yaw: 0 }] : [])].map(stops), ...edges(), ...cradleSolids(), ...solidsInGallery()] } };
};
