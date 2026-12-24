// D11, The Foundry: the upper galleries of the round tower, over the scrap yard.
//
//   Shape      four rings of shops and rooms round a well of air, each 20 m over the last, and a stair that winds from one to the next.
//   Moving     the plumb line: a hundred metres of lanterns that swing through the whole tower, once there and back in twenty seconds.
//   Light      each ring has its own: fire, brass, the blue of the night shift, and morning.
//   Landmark   the bronze bob over the scrap yard, and the crown it hangs from.
//   Runs it    nobody; the lamplighter goes round, and whoever wants to know what is straight asks the line.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { on, STANDS } from './where';

/** he stands there and looks to the tower's middle */ const spot = (deg: number, r: number, y: number, turn = 180): Mark => { const p = on(deg, r, y); return { at: { ...p, y: y + .05 }, facing: (deg + turn) % 360 * Math.PI / 180 }; };
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'round-tower', partOf: 'foundry', number: 11, name: 'The Foundry', stops: {},
  box: { min: { x: -161, y: 88, z: 87 }, max: { x: -91, y: 206, z: 157 } }, walk: [{ min: { x: -158, y: 88, z: 90 }, max: { x: -94, y: 187, z: 154 } }],
  joins: [{ at: on(218, 18.9, 88.3), to: 'scrap-yard' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(127, 23.4, 100), line: spot(315, 22.2, 120), down: spot(300, 22.2, 164),
    'find 1': spot(240, 24, 100), 'find 2': spot(30, 24, 142), 'find 3': spot(200, 24, 164),
  },
};
