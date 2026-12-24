// D11, The Foundry: the scrap yard, in the court of the round tower.
//
//   Shape      a round court with a hill of scrap in it that one can climb, and over it a hundred metres of windows.
//   Moving     a claw on a crane: it takes from the hill, swings over the yard and lets go over the press; the press comes down.
//   Light      drums of fire, and what falls out of the windows.
//   Landmark   the hill with a flywheel on top, and the tram in which the dealer lives.
//   Runs it    a dealer who weighs everything, and dogs that let nobody at the copper.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { EAST, GALLERY, HILL, WEST, Y } from './where';

/** shut until it was walked by keys from end to end */ export const STANDS = false;
const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true } : {}), id: 'scrap-yard', partOf: 'foundry', number: 11, name: 'The Foundry', stops: {},
  box: { min: { x: -152, y: 62, z: 95 }, max: { x: -100, y: 88, z: 149 } }, floor: Array.from({ length: 24 }, (_, i) => [-126 + Math.sin(i / 24 * Math.PI * 2) * 28, 122 + Math.cos(i / 24 * Math.PI * 2) * 28] as const),
  // the huts the city had painted all over the court, but not the treads of its stair
  unpainted: [{ min: { x: -147, y: 64.1, z: 98 }, max: { x: -104, y: 67.2, z: 134.5 } }, { min: { x: -123, y: 64.1, z: 134 }, max: { x: -118.6, y: 67.2, z: 137 } }, { min: { x: -147, y: 64.1, z: 134 }, max: { x: -123, y: 67.2, z: 148 } }],
  walk: [{ min: { x: -146, y: 63, z: 102 }, max: { x: -106, y: 81, z: 142 } }, /* the first gallery, all round */ { min: { x: -151, y: 81, z: 97 }, max: { x: -101, y: 87, z: 147 } }, { min: { x: -148, y: 63, z: 95.5 }, max: { x: -137, y: 72, z: 104 } }, { min: { x: -115, y: 63, z: 139 }, max: { x: -104, y: 72, z: 149 } }],
  ways: [{ at: { x: WEST.x, y: 64, z: WEST.z }, facing: WEST.turn * Math.PI / 180, wide: 5, high: 3.6, to: 'slag-road' }, { at: { x: EAST.x, y: 64, z: EAST.z }, facing: EAST.turn * Math.PI / 180, wide: 2.4, high: 3.6, to: 'pot-line' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-141.6, 102.4, 40), top: spot(HILL.x, HILL.z, -110, Y + HILL.top), gallery: spot(GALLERY.x, GALLERY.z, 90, GALLERY.y), 'find 1': spot(HILL.x - .5, HILL.z - .4, 120, Y + HILL.top), 'find 2': spot(-111.6, 130.6, -90), 'find 3': spot(-146.9, 112.3, 65, GALLERY.y) },
};
