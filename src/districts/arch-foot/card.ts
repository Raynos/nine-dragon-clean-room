// The ground of a side story (The Eleventh Guard): the yard of a medicine store between the two feet of the great arch, west of Coffin Row. One comes down to it from
// the public stair's level landing (`temple-stair`).
import type { Card } from '../../zone/city/district';
import { BACK, FAR, GATE, LANDING, RIM, TOP, YARD, ZERO } from './where';

const NORTH = Math.PI, SOUTH = 0, WEST = -Math.PI / 2, mark = (x: number, y: number, z: number, facing: number) => ({ at: { x, y: y + .05, z }, facing });
export const card: Card = {
  id: 'arch-foot', number: 0, story: true, name: 'Medicine Yard', open: true,
  box: { min: { x: RIM.west - .5, y: YARD - 1, z: FAR.north - .3 }, max: { x: RIM.east + .8, y: LANDING + 6, z: FAR.south + .1 } },
  spots: {
    rise: mark(-133.6, TOP, -46.6, WEST - .45), landing: mark(-117, LANDING, -42.4, NORTH), stair: mark(-127.6, TOP, -42.95, Math.PI / 2), gate: mark(GATE.x + .9, YARD, -54.9, NORTH), yard: mark(ZERO[0] + 1, YARD, ZERO[1] + 4.6, NORTH),
    wall: mark(-127.4, YARD, RIM.north + 2.6, NORTH), corner: mark(-135.6, YARD, -67.4, SOUTH + .8), view: mark(-136.4, YARD, -57.9, WEST),
  },
  // the city's terrace is a skin of rock over the back stair: he walked on level where the steps go down
  rooms: [{ c: [(BACK.landing.west - BACK.steps * BACK.run) / 2 + BACK.landing.west / 2 - .8, LANDING - .5, (BACK.north + BACK.south) / 2], half: [BACK.steps * BACK.run / 2 + .8, 2, (BACK.south - BACK.north) / 2 + .04], yaw: 0, hole: true }],
  stops: {},
  ways: [{ at: { x: (BACK.landing.west + BACK.landing.east) / 2, y: LANDING, z: BACK.landing.south }, facing: SOUTH, wide: 2, high: 2.3, over: 4, to: 'temple-stair' }],
};
