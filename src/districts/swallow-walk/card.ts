// D17, Sparrow Town: the swallow walk, a hundred metres along the cliff at 192 m, from the half-way terrace of the east stairs to Red Door. (The ten lines of the district are in ../sparrow-town.)
// What is true only here: three hundred paper swallows fly over one's head, all the same way, and by them one knows where Red Door is.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { GATE, OVER, rim, START, TEA, Y } from './where';

const spot = (x: number, z: number, facing: number, y: number = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  id: 'swallow-walk', partOf: 'sparrow-town', number: 17, name: 'Sparrow Town', open: true, stops: { stop: 'Swallow Walk' },
  box: { min: { x: 176, y: 185, z: 74.2 }, max: { x: 204, y: 203, z: 169.8 } },
  walk: [{ min: { x: 187.5, y: 190.5, z: 122 }, max: { x: 202, y: 201, z: 170 } }, { min: { x: 176.6, y: 190.5, z: 98 }, max: { x: 196, y: 201, z: 122.4 } }, { min: { x: 176.6, y: 190.5, z: 69.4 }, max: { x: 189, y: 201, z: 98.4 } }],
  // a drinks stand on the truss bridge, where the steps go over it, and a ladder stair up to its end
  unpainted: [{ min: { x: 183.4, y: 195.9, z: 128 }, max: { x: 193.6, y: 203, z: 139 } }, { min: { x: 187, y: 191.9, z: 123 }, max: { x: 200.5, y: 197.6, z: 170 } }, { min: { x: 176.8, y: 191.4, z: 74 }, max: { x: 195.5, y: 197.4, z: 123 } }],
  gone: [{ min: { x: 183.4, y: 195.9, z: 129 }, max: { x: 193.4, y: 203, z: 138 } }, { min: { x: 194, y: 192.05, z: 123 }, max: { x: 203, y: 197, z: 128.4 } }],
  ways: [{ at: { x: START.x, y: Y, z: START.z }, facing: START.facing, wide: 5.2, high: 3.4, over: 3, to: 'east-stairs' }, { at: { x: GATE.x, y: Y, z: GATE.z }, facing: GATE.facing, wide: 6, high: 3.4, over: 8.6, to: 'red-door' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(196.6, 165, 180), stop: spot(196.8, 162.4, 180), tea: spot(TEA[0] - 1.44, TEA[1] - .45, 108), 'tea-keeper': spot(TEA[0] + .72, TEA[1] + .22, -72), camp: spot(181.6, 85, 0),
    gorge: spot(rim(155.05) + .72, 155.05, -90), bridge: spot(OVER.x0 + .9, 133.6, -90, OVER.y), 'find 1': spot(199.6, 149.2, -82), 'find 2': spot(OVER.x1 - .6, 136.4, -120, OVER.y), 'find 3': spot(185.6, 75.4, -60),
  },
};
