// D18, Kite Roofs: the bell makers' round, on the ground under the Cloud Gardens. (The ten lines of the district are in ../kite-roofs.)
// What is true only here: the wind that drives the kites comes round the gardens' pier all evening, and the people who live there have hung bells in its way so that they know where it is.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { GATE, ROW, STANDS, Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'bell-round', partOf: 'kite-roofs', number: 18, name: 'Kite Roofs', stops: {},
  box: { min: { x: 205.6, y: Y - 1.5, z: -168.4 }, max: { x: 251, y: 409.8, z: -98 } },
  joins: [{ at: { x: GATE.x + .6, y: Y, z: GATE.z }, to: 'kite-roofs' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(210.6, -131, 0), gate: spot(207.4, -133, 90), bell: spot(241.8, -127.6, 90), north: spot(222, -161, 90), row: spot(ROW.x0, ROW.z + 1.1, 90), view: spot(248.6, -133.4, 70), 'find 1': spot(231.8, -145.4, 180), 'find 2': spot(221.8, -144.3, 90) },
};
