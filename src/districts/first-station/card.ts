// D13, First Station, levels 10 to 12: the power station that everybody above says has drowned.
//
//   Shape      two halls of stone piers, 40 m high, under a river: one for the wheels, one for the people.
//   Moving     along the tables, round the piers; later up on the rim of a wheel.
//   Light      amber, from bulbs on strings. It never goes out: the company can't reach this wire.
//   Landmark   one long table for a whole town, and the cable, as thick as a bus, that goes up out of the hall.
//   Trade      none for money's sake: soup, mending, haircuts, a dentist.
//   Runs it    Captain Yip, who keeps the gate and stamps the tags for tomorrow's rice.
//   Only here  the light belongs to nobody. The river turns it, and a whole town eats under it.
//   Sound      the river going over, a low note from the wheels, chopsticks.
import type { Card } from '../../zone/city/district';
import { BOX, CROSSWAY, DOORS, FLOOR, HALL, LEAF, QUAY_END, SLAB, STAIR, WOOD } from './where';

const mark = (x: number, z: number, deg: number, y = FLOOR) => ({ at: { x, y: y + 0.05, z }, facing: (deg * Math.PI) / 180 });
export const card: Card = {
  id: 'first-station', number: 13, name: 'First Station', box: BOX, walk: [BOX, STAIR, CROSSWAY], covers: [BOX, SLAB, STAIR, QUAY_END], unpainted: [BOX], gone: [WOOD, LEAF], open: true, stops: { stop: 'First Station' },
  // (facing: 0 looks along +z, to the front door; 180 to the far wall)
  spots: {
    stop: mark(-67.5, -7.6, 180), trader: mark(-57.6, -16.6, 90), 'trader-keeper': mark(HALL.x1 + 0.95, -16.6, -90), noodles: mark(-65.6, -4, 0), 'noodles-keeper': mark(-65.6, -2.15, 180),
    // Stand at the head of the west table, with the pan clear of the boards across the threshold.
    view: mark(-69.5, -8.5, 180),
    'find 1': mark(-75.6, -43.1, 230), 'find 2': mark(-62.6, 5.5, 0), 'find 3': mark(-77, 10.95, -60, 12.9), 'find 4': mark(-77.9, -3.6, -90), 'find 5': mark(-69, -55.2, -90), 'find 6': mark(-37.6, -56.4, 135), story: mark(-67.5, -34.1, 0), contract: mark(-58.2, -25.3, 90),
    telephone: mark(-50.4, -47.6, 0), doors: mark(DOORS.x, -56, 0), board: mark(-58.2, -25.3, 90), bunks: mark(-76, -13.2, -90), cable: mark(-76.9, -38.6, 180), front: mark(-75, 5.6, 0, 10), 'warm-wall': mark(-58, 5.6, 0),
  },
};
