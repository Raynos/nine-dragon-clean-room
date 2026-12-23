// D12, Black Streets, levels 10 to 12: seven dark streets one over the other under the river street, left in one night a year ago.
//
//   Shape      seven rows of arches over a river, homes in the piers and in the rock behind them.
//   Moving     along the edge, over drying decks, up and down four stairwells.
//   Light      none that hangs. Every lamp is in somebody's hand or was set down by somebody. A window he lights stays lit.
//   Landmark   the white line along the edge, and the washing that nobody took in.
//   Trade      what people come back to fetch.
//   Runs it    Fok, watchman: one street, forty doors, two lamps.
//   Only here  forty dark windows to be lit, one after the other.
//   Sound      the river, steps that come back from the other bank, one's own flame.
import type { Card } from '../../zone/city/district';
import river from './covers.json';
import { CLIMB, ROOM, SHAFT } from './climb';
import { DECK, HERE, LOOK, PRIZE, SIGN } from './nest';
import { ABOVE, BOX, BUMPS, DOWN_THERE, FLOOR, GORGE, POLE, QUAY, UPPER, spot } from './where';

export const card: Card = {
  id: 'black-streets', number: 12, name: 'Black Streets', box: BOX,
  covers: [GORGE, ...river.boxes.map(([x0, z0, x1, z1]) => ({ min: { x: x0!, y: river.from_, z: z0! }, max: { x: x1!, y: GORGE.max.y, z: z1! } }))],
  // (from the wooden deck by his line past the second street, 14 m up to where somebody lives)
  climb: { name: 'the nest', sign: SIGN, from: DECK, steps: [{ line: 'nest' }], view: 'nest', prize: 'nest' },
  walk: [BOX, HERE, ...DOWN_THERE, ...(CLIMB ? [SHAFT] : [])], /* (down the stair at the fourth arch, along the quay and in at the warm wall: first-station/stair.ts) */ joins: [{ at: { x: -67, y: FLOOR + QUAY, z: 41.4 }, to: 'first-station' }], gone: [...BUMPS, POLE, ...(CLIMB ? ROOM : [])], open: true, stops: { stop: 'Black Streets' },
  spots: { stop: spot(9, 2.6, -0.2, 90), deck: spot(9, 3.4, 2.2, 90), edge: spot(10, 3, 3.6, -90), bay: spot(9, 4.6, 0.6, 180), upstream: spot(7, 4, 2, -90), downstream: spot(11, 0, 0.2, 90),
    // the trader's table in the bay after the tenth arch; where work is given; the deck's end over the river; what lies hidden; and the way to the station's hall
    shop: spot(10, 4.6, -1.15, 180), 'shop-keeper': spot(10, 4.6, -2.75, 0), contract: spot(11, 0.9, 2.1, 0), /** the counter on the deck: he eats at it with the river before him, and who cooks has it behind */ noodles: spot(9, 5.2, 1.5, 0), 'noodles-keeper': spot(9, 5.2, 3.6, 180), view: spot(11, 2.2, 3.7, 0), 'find 1': spot(8, 6.4, -2.4, 180), 'find 2': spot(12, 6.3, -2.2, 180), 'find 3': spot(5, 5.2, -2.6, 180), 'to-station': spot(12, 5, 0.2, 90),
    // the street above: where the stair comes out, a door for later (behind it is a room of its own), and what lies hidden there
    ...(ABOVE ? { up: spot(8, 0, -0.1, 90, UPPER.up + 0.05), 'wash-house': spot(10, 4.6, -2, 0, UPPER.up + 0.05), 'find 4': spot(9, 6.2, -2.5, 180, UPPER.up + 0.05), 'find 5': spot(5, 3.4, -2.6, 180, UPPER.up + 0.05), 'find 6': spot(12, 6.3, -2.4, 180, UPPER.up + 0.05) } : {}),
    // Fok in the eighth bay, looking to where one comes from the stop; and where he gets up again after a defeat, 12.7 m before him
    fok: spot(8, 3.6, -0.3, 90), 'fok-in': spot(9, 7, -0.1, -90),
    // the lid of the drains, 1.6 m square, with a lamp beside it: the first dungeon's way in
    hatch: spot(12, 4.4, -1.3, 180), nest: LOOK, 'nest-chest': PRIZE },
};
