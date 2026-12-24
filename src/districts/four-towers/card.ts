// D19, The Four Towers, levels 16 to 18: nine people live in this one tower, and a hundred and forty look after them.
//
//   Shape      four towers in a row on a shelf over the gorge; one straight road before them, and behind them a lane as wide as a tray is long.
//   Moving     along the road without haste. Up and through by what the servants use: small doors, narrow stairs, a lane behind a wall.
//   Light      evening sun off the gorge on pale stone; after dark light without lamps, under a step, in a tree's crown, behind alabaster. No neon, no sign.
//   Landmark   the round ballroom on the first tower's neck, gold and lit from within, 80 m over the road.
//   Trade      none on the road, not even a price. In the lane the kitchen's hatch sells what the staff eat, and one sells what the towers throw away.
//   Runs it    Yeung, the house steward, 63: whatever happens here must not be heard upstairs.
//   People     maids, footmen, gardeners and carriers, all in the house's clothes; of the nine who live here one sees the windows.
//   Only here  empty room is the costly thing: polished stone, one still water, trees cut square. And all that keeps it so, behind one green door.
//   Sound      water that hardly moves, a broom, a cup put down. Behind the door steam, trays, a radio turned low.
//   Next to    Kite Roofs over the cliff, Cloud Gardens beyond the red bridge.
import type { Card } from '../../zone/city/district';
import { FOOT } from '../kite-stair/where';
import { CLIMB, CRADLES, FRONT } from './cradles';
import { CARVED, YEUNG } from './gallery';
import states from './states.json';
import { A, B, BRIDGE, COURT, DOOR, EDGE, HALL, HATCH, LANE, OUT, RAFT, ROAD, ROCK, SHOP, Y, spot } from './plan';

/** Tower Road and its forecourt from above, with the terrace in the west where the stair from Station Road comes up: their boxes lie over one another there. Corner by
 *  corner, down the railing from the north, round the terrace, and back along the towers */
const FLOOR: NonNullable<Card['floor']> = [...EDGE.filter(([, z]) => z <= -107.8), [129.5, -107.4], [120.5, -106.8], [120.5, -99.8], [131, -100.8], ...EDGE.slice(-1), [COURT.x1 + .3, COURT.z1], [COURT.x1 + .3, COURT.z0 - .2], [140, COURT.z0 - .2], [140, ROAD.from],
  // and the ballroom's eastern third, which lies in Kite Roofs' box: there and back over the same line
  EDGE[0]!, [156, HALL.min.z], [OUT.x + 1.95, HALL.min.z], [OUT.x + 1.95, HALL.max.z], [156, HALL.max.z], [156, HALL.min.z]];

/** Free air over the ballroom's lid: the flat and the laundry of Let Him Sleep lie there, solid and drawn only while he is in them */
export const HIGH = { min: { x: 140, y: 447, z: -140 }, max: { x: 158.4, y: 459, z: -110 } } as const;

export const card: Card = {
  // from Tower Road up on the canopy over the green doors
  climb: { name: 'the canopy', sign: { at: [134.2, 335.5, -189.6], turn: 180 }, from: [130.2, 330.05, -194.6], steps: [{ line: 'city/135.1_337.05_-189.68' }], view: 'canopy', prize: 'canopy' },
  id: 'four-towers', number: 19, name: 'The Four Towers',
  box: { min: { x: 126, y: Y - 4, z: -238.6 }, max: { x: 168.4, y: B.top, z: COURT.z1 + 1 } },
  floor: FLOOR,
  walk: [{ min: { x: 120, y: ROCK - .6, z: -108 }, max: { x: 131, y: ROCK + 6, z: -100.4 } }, { min: { x: Math.min(...EDGE.map(([x]) => x)) - .1, y: Y - .6, z: ROAD.from }, max: { x: /* (the fourth tower is turned: its door lies further back) */ 141.2, y: Y + 6, z: ROAD.to } }, { min: { x: 134, y: Y - .6, z: COURT.z0 }, max: { x: COURT.x1, y: Y + 6, z: COURT.z1 } }, { min: { x: 135, y: ROCK - .5, z: LANE.z0 }, max: { x: LANE.x1, y: ROCK + 6, z: LANE.z1 } }, HALL, { min: { x: CARVED.min.x, y: CARVED.min.y - .5, z: CARVED.min.z }, max: CARVED.max }, /* the window cleaners' cradles, and the flat of a side story over the first tower's roof */ CLIMB, HIGH],
  // the terrace where the stair from Station Road comes up, the gap in the hedge where the high bridge does, and the ballroom's one door, onto the red bridge, and the gap in the
  // forecourt's wall, to the public stair up to the Kite Roofs. The road's south end, to the ball court and up to Goodnight Bridge, has a gate of its own as long as that is shut (court.ts)
  ways: [{ at: { x: 120.5, y: ROCK, z: -104.5 }, facing: -Math.PI / 2, wide: 2.6, high: 2.7, over: 3, to: 'station-road-north' }, { at: { x: BRIDGE.at[0], y: Y - .01, z: BRIDGE.at[1] }, facing: BRIDGE.turn * Math.PI / 180, wide: 2.8, high: 3, over: 6, to: 'east-bridge' }, { at: { x: OUT.x, y: A.ball + .03, z: (OUT.z0 + OUT.z1) / 2 }, facing: Math.PI / 2, wide: OUT.z1 - OUT.z0, high: OUT.high, over: 4, to: 'cloud-gardens' }, { at: { x: FOOT.x, y: FOOT.y, z: FOOT.z }, facing: FOOT.facing, wide: FOOT.wide, high: 2.6, over: 6, to: 'kite-stair' }, { at: { x: 136.6, y: Y, z: COURT.z1 + .1 }, facing: 0, wide: 6.6, high: 3, over: 6, to: 'goodnight-bridge-end' }],
  open: true, stops: { stop: 'The Four Towers' },
  // from then on a chair by the ballroom's glass has a black ribbon on it (shapes.ts)
  after: { mission: states.ribbon, card: {} },
  // the long gallery behind the garden tower's glass, one floor up: the house's lift goes there (lift.ts)
  carved: [CARVED],
  // The towers with all the city hangs on them, the road before them, and the lane behind the wall. Of the fourth only the foot and the top: a stair climbs its side to the cliff
  // huts and crates that the plain city puts where the forecourt is empty
  unpainted: [/* (the city's own balcony slabs and awnings, where the window cleaners' cradles hang now) */ ...CRADLES.map((c) => ({ min: { x: FRONT - 2.6, y: c.y - .6, z: c.z0 - 1.6 }, max: { x: FRONT + .6, y: c.y + 4.6, z: c.z1 + 1.6 } })), { min: { x: 133.5, y: Y - .6, z: -110.4 }, max: { x: 156, y: Y + 9, z: -94.6 } }, /* (a hoarding across the corner of the garden tower, and a shed behind the fourth) */ { min: { x: 137.8, y: Y, z: -170.5 }, max: { x: 138.3, y: Y + 3.2, z: -167.1 } }, { min: { x: 159, y: Y - .1, z: -237.3 }, max: { x: 163.9, y: Y + 2.95, z: -232.7 } }],
  covers: [{ min: { x: 126.4, y: Y - 1.15, z: -110 }, max: { x: 140, y: Y + 9.95, z: -95 } }, /* (not what stands east of x 154.5 and south of the first tower: the stair up the cliff to the Kite Roofs, down to its corbels and railings; nor what stands behind both towers, from x 162.9 and 164.3 on: the cliff homes' doors, windows and stairs) */ { min: { x: 126.4, y: Y - 1.15, z: -168.2 }, max: { x: 165.5, y: Y + 9.95, z: -110.1 } }, { min: { x: 126.4, y: Y - 1.15, z: -113 }, max: { x: 154.5, y: Y + 9.95, z: -107.9 } }, { min: { x: 132.8, y: Y + 9.8, z: -140.9 }, max: { x: 162.9, y: A.neck + .6, z: -110.27 } }, /* (its balconies) */ { min: { x: 161, y: Y + 9.8, z: -118 }, max: { x: 164.32, y: 396.2, z: -111.6 } }, { min: { x: 132.8, y: Y + 9.8, z: -113.5 }, max: { x: 154.5, y: A.top + .2, z: -107 } }, { min: { x: 132.8, y: 398, z: -140.9 }, max: { x: 165.5, y: A.top + .2, z: -107 } }, { min: { x: 135.6, y: Y + 9.8, z: -166.4 }, max: { x: 164.25, y: B.top, z: -140.2 } },
    { min: { x: 126.4, y: Y - 1.15, z: -238.6 }, max: { x: 138.6, y: Y + 9.95, z: -166.2 } }, { min: { x: 135.2, y: Y - 1.15, z: -200 }, max: { x: 163.6, y: 458.8, z: -166.3 } }, { min: { x: 135.2, y: Y - 1.15, z: -210.8 }, max: { x: 162, y: 390, z: -198 } },
    { min: { x: 135.2, y: Y - 1.15, z: -238.6 }, max: { x: 165.9, y: Y + 9.95, z: -207 } }, { min: { x: 135.2, y: 404.9, z: -238.6 }, max: { x: 165.9, y: 455, z: -206 } }],
  spots: { /** Yeung's mark, and where whoever has lost to him gets up (src/zone/open/yeung.ts) */ yeung: YEUNG.mark, 'yeung-in': YEUNG.in, start: spot(131.8, -112, 180), house: spot(134, A.z, 90), basin: spot(130.7, A.z, -90), door: spot(DOOR.x - 1, DOOR.z, 90), lane: spot(LANE.x0 + 1.6, -139.2, 90, ROCK), /** he eats here, and the cook behind it (src/zone/open/food.ts) */ noodles: spot(HATCH.x, LANE.z0 + .95, 180, ROCK), 'noodles-keeper': spot(HATCH.x, LANE.z0 - .75, 0, RAFT), /** and before the counter of what the towers throw away */ trader: spot(SHOP.x, SHOP.z0 - .85, 0, ROCK), 'trader-keeper': spot(SHOP.x, LANE.z1 - .34, 180, ROCK), /** where one comes up to them by the travel stop */ /* (he looks up the road between the houses, not at a railing) */ stop: spot(133.4, -141.4, 0), 'lane-end': spot(LANE.x1 - 1.4, -139.2, -90, ROCK), north: spot(132.4, -165, 0) },
};
