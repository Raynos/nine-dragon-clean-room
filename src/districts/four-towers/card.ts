// D19, The Four Towers, levels 16 to 18: nine people live in this one tower, and a hundred and forty look after them.
//
//   Shape      four towers in a row on a shelf over the gorge; one straight road before them, and behind them a lane as wide as a tray is long.
//   Moving     along the road without haste. Up and through by what the servants use: small doors, narrow stairs, a lane behind a wall.
//   Light      evening sun off the gorge on pale stone; after dark light without lamps, under a step, in a tree's crown, behind alabaster. No neon, no sign.
//   Landmark   the round ballroom on the first tower's neck, gold and lit from within, 80 m over the road.
//   Trade      none on the road, not even a price. In the lane the kitchen's hatch sells what the staff eat.
//   Runs it    Yeung, the house steward, 63: whatever happens here must not be heard upstairs.
//   People     maids, footmen, gardeners and carriers, all in the house's clothes; of the nine who live here one sees the windows.
//   Only here  empty room is the costly thing: polished stone, one still water, trees cut square. And all that keeps it so, behind one green door.
//   Sound      water that hardly moves, a broom, a cup put down. Behind the door steam, trays, a radio turned low.
//   Next to    Kite Roofs over the cliff, Cloud Gardens beyond the red bridge.
import type { Card } from '../../zone/city/district';
import { A, B, DOOR, EDGE, HATCH, LANE, RAFT, ROAD, ROCK, Y, spot } from './plan';

export const card: Card = {
  id: 'four-towers', number: 19, name: 'The Four Towers',
  box: { min: { x: 126, y: Y - 4, z: -168.2 }, max: { x: 168.4, y: B.top, z: -107.8 } },
  walk: [{ min: { x: EDGE[0]![0], y: Y - .6, z: ROAD.from }, max: { x: 138.4, y: Y + 6, z: ROAD.to } }, { min: { x: 135, y: ROCK - .5, z: LANE.z0 }, max: { x: LANE.x1, y: ROCK + 6, z: LANE.z1 } }],
  stops: { stop: 'The Four Towers' },
  // the first two towers with all the city hangs on it, the road before it, and the lane behind the wall
  covers: [{ min: { x: 126.4, y: Y - .85, z: -168.2 }, max: { x: 165.5, y: Y + 9.95, z: -107.9 } }, { min: { x: 132.8, y: Y + 9.8, z: -140.9 }, max: { x: 165.5, y: A.top + .2, z: -107 } }, { min: { x: 135.6, y: Y + 9.8, z: -166.4 }, max: { x: 168.4, y: B.top, z: -140.2 } }],
  spots: { start: spot(131.8, -112, 180), house: spot(134, A.z, 90), basin: spot(130.7, A.z, -90), door: spot(DOOR.x - 1, DOOR.z, 90), lane: spot(LANE.x0 + 1.6, -139.2, 90, ROCK), /** he eats here, and the cook behind it (src/zone/open/food.ts) */ noodles: spot(HATCH.x, LANE.z0 + .95, 180, ROCK), 'noodles-keeper': spot(HATCH.x, LANE.z0 - .75, 0, RAFT), /** where one comes up to them by the travel stop */ stop: spot(133.4, -141.4, -90), 'lane-end': spot(LANE.x1 - 1.4, -139.2, -90, ROCK), north: spot(132.4, -165, 0) },
};
