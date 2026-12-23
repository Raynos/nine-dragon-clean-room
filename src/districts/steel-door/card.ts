// D16, the Hanging Village: the ledge at the north end of its second street, where a cable thick as a man comes over the valley and goes into the rock over a steel door.
// One walks on to it from the stair's topmost landing. The door is shut until mission 16; light lies under it, day and night.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { AT, city, faces, GAP, LEDGE } from './where';

const spot = (x: number, z: number, yaw: number): Mark => ({ at: city({ x, y: 0.05, z }), facing: faces(yaw) }), SOUTH = AT.z + LEDGE.hx, NORTH = AT.z - LEDGE.hx;
export const card: Card = {
  id: 'steel-door', partOf: 'hanging-village', number: 16, name: 'Hanging Village', open: true, stops: {},
  box: { min: { x: -179.2, y: 347, z: NORTH - 0.1 }, max: { x: -170.4, y: 361, z: SOUTH } },
  walk: [{ min: { x: -178.5, y: 352.4, z: NORTH }, max: { x: -170.7, y: 360.8, z: SOUTH } }],
  ways: [{ at: { x: (GAP[0] + GAP[1]) / 2, y: AT.y, z: SOUTH }, facing: 0, wide: GAP[1] - GAP[0], high: 2.6, to: 'hanging-village' }],
  // the ropes and pegs that the city hangs along the bare rock there
  covers: [{ min: { x: -179.4, y: 353, z: NORTH }, max: { x: -170.6, y: 361, z: SOUTH } }], unpainted: [{ min: { x: -179.4, y: 353, z: NORTH }, max: { x: -170.6, y: 359.6, z: SOUTH } }],
  spots: { start: spot(-1.4, 5.2, Math.PI), door: spot(0, 2.4, Math.PI), edge: spot(0, 4.8, Math.PI) },
};
