// D10, Riverside: the shadow players' yards, east of the floating market. (The ten lines of the district are in ../riverside. A folder of its own, so that a phone holds only the part he is in.)
// What is true only here: a play without a word on a glowing sheet, and a second sheet where whoever walks before the lamp is as tall as a house.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'shadow-yard', partOf: 'riverside', number: 10, name: 'Riverside', open: true, stops: { stop: 'Shadow Yard' },
  box: box(3.4, 39.2, 62.5, 86, -96, -62.8),
  // what the city had painted on the bare earth between the houses
  unpainted: [box(3.4, 39.2, Y - .13, Y + 3.9, -96, -62.8)],
  joins: [{ at: { x: 3.4, y: Y, z: -83.6 }, to: 'floating-market' }, { at: { x: 10.2, y: Y, z: -67.7 }, to: 'lantern-yard' }, { at: { x: 22.4, y: Y, z: -62.8 }, to: 'carousel-yard' }],
  spots: { stop: spot(7.6, -84.3, 88), /** where he gets up after he was beaten */ rise: spot(11.4, -84.6, 90), stage: spot(19.7, -84.9, 0), lamp: spot(19.7, -67.8, 180), camp: spot(31.2, -86.4, -90), 'find 1': spot(9.4, -94.9, 160), 'find 2': spot(18.4, -64.4, 180), 'find 3': spot(36.6, -69.6, -90) },
};
