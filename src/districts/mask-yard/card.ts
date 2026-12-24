// D4, Red Door: its mask yard, the players' stage under the open sky, from the terrace's stair tower to the ledge under Station Road's stair. (The ten lines of the district are in ../red-door.)
// What is true only here: great paper masks look over the gorge, and when the wrong people take the stage, the audience stays seated.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { FRONT, GATE, NORTH, on, STAGE, TEA, TO, Y } from './where';

const spot = (x: number, z: number, facing: number, up = 0): Mark => ({ at: { x, y: Y + up + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  id: 'mask-yard', partOf: 'red-door', number: 4, name: 'Red Door', open: true, stops: { stop: 'Mask Yard' },
  box: { min: { x: 118, y: 187, z: -10.4 }, max: { x: 141.5, y: 203, z: 20 } },
  walk: [{ min: { x: 118.4, y: 190.8, z: -5.6 }, max: { x: 140.8, y: 200.5, z: 16.8 } }, { min: { x: 129.4, y: 190.8, z: 11 }, max: { x: 135.8, y: 200.5, z: 21.4 } }, { min: { x: 131.4, y: 190.8, z: -10.8 }, max: { x: 138.6, y: 200.5, z: -4.6 } }],
  ways: [{ at: { x: GATE.x, y: Y, z: GATE.z }, facing: .747, wide: 7, high: 3.4, over: 8.6, to: 'red-door' }, { at: { x: NORTH.x, y: Y, z: NORTH.z }, facing: Math.PI, wide: NORTH.wide, high: 3.4, over: 5, to: 'stair-to-red-door' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(132.6, 15, 200), /** (by the tea counter: nobody is attacked round a stop, and by the stage that kept the gang from whoever stood below them) */ stop: spot(133, -2.2, 330), tea: spot(TEA[0] - 1.5, TEA[1], 89), 'tea-keeper': spot(TEA[0] + .75, TEA[1], -91), camp: spot(...on(0, .3), FRONT, STAGE.high),
    seat: spot(...on(-1.4, 10.4), TO), gorge: spot(127.4, -1.1, FRONT + 90), towers: spot(128.4, 15.1, TO), 'find 1': spot(136.8, -7.3, -90), 'find 2': spot(...on(-7.4, -1.6), 100), 'find 3': spot(134.4, 16.4, -90),
  },
};
