// The ground of a side story (The Tenth Family), and no district: the freight yard at the company's edge gate, a deck 104 m up at the city's rim. Three tracks where cars
// roll by themselves from shed to shed, a signal box on legs, a gate house with one lit window; and beside it, on a trestle, the line that leaves the city.
import type { Card } from '../../zone/city/district';
import { BOX, DESK, GAP, HOUSE, LIFT, LINE, RIM, START, STAIR, YARD, ZERO } from './where';

const mark = (x: number, y: number, z: number, degrees: number) => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
export const card: Card = {
  id: 'edge-gate-yard', number: 0, story: true, onMap: 'foundry', name: 'The Freight Yard',
  box: { min: { x: LINE.x - 5, y: YARD - 2, z: RIM.north - 1 }, max: { x: RIM.east + .8, y: YARD + 12, z: RIM.south + 1 } },
  walk: [{ min: { x: RIM.west - .5, y: YARD - .5, z: RIM.north - .3 }, max: { x: RIM.east + .5, y: YARD + 9, z: RIM.south + .3 } }], open: true,
  // the gap in the east fence, from the iron stair
  ways: [{ at: { x: RIM.east, y: YARD, z: GAP.z }, facing: Math.PI / 2, wide: GAP.half * 2, high: 2.4, over: 3, to: 'yard-stair' }],
  // what the city had put on its own deck: tracks, cars, a hut and a gate. The deck itself stays
  gone: [{ min: { x: -209, y: YARD - .1, z: RIM.north - 2 }, max: { x: RIM.east + 2.5, y: YARD + 9, z: RIM.south + 2 } }],
  spots: {
    stop: mark(LIFT.x - 3.2, YARD, LIFT.z + 5.5, 270), lift: mark(LIFT.x, YARD, LIFT.z + LIFT.half + .8, 0), start: mark(ZERO.x + START[0], YARD, ZERO.z + START[1], 90), foot: mark((STAIR.west + STAIR.east) / 2, YARD, STAIR.foot - .9, 0),
    box: mark(DESK.x + 1.5, BOX.floor, DESK.z - .3, 270), window: mark(HOUSE.west - 1.1, YARD, (HOUSE.from + HOUSE.to) / 2, 90),
  },
  stops: { stop: 'The Freight Yard' },
};
