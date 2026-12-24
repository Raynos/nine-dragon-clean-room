// D2, West Market: Rope Street, the porters' street under their road, and the public stair down to it. (The ten lines of the district are in ../west-market. A folder of its own, so that a
// phone holds only the part he is in.) What is true only here: the loads come past the stair on ropes 70 m long, and whoever lives here counts them as they go by.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { LEVELS, on, PASS, rimAt, SEA, TEA, TO, Y, type Level } from './where';

const RAD = Math.PI / 180, spot = (x: number, z: number, turn: number): Mark => ({ at: { x, y: Y + .05, z }, facing: turn * RAD }), up = (l: Level, a: number, b: number, turn: number): Mark => { const [x, z] = on(a, b); return { at: { x, y: LEVELS[l] + .05, z }, facing: turn * RAD }; };
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'rope-street', partOf: 'west-market', number: 2, name: 'West Market', stops: { stop: 'Rope Street' },
  box: box(-226, -192, 178, 253.5, 175, 249.9), /* the porters' road lies over its western side */ floor: [[-217.6, 175], [-192, 175], [-192, 249.9], [-217.6, 249.9]],
  walk: [box(-217.6, -192.6, 179, 254, 177.6, 194.6), box(-215.2, -198, 179, 191, 192, SEA + .4), /* the narrow stair in the rock, up to 231 */ box(-225.6, -212.6, 179.2, 235, PASS[0] - 2.6, 234.6)],
  // the stair with its homes; and the houses of the street, which are drawn anew
  covers: [...stair, box(-212.2, -206.8, 179.9, 189, 195, 221.1)],
  // the plank that led from the stair to the ledge, and the house right behind the porters' gate; what is painted where the deck lies
  gone: [box(-205, -202.3, 179.9, 181.5, 191.6, 196.7), box(-214.9, -206.4, 249.9, 256.3, 176.5, 185)], unpainted: [box(-216, -206, 250.05, 257, 176, 186), box(-212.2, -202.8, 180.05, 189.4, 194.8, 221.3), box(-215.4, -203, 180.05, 185, 221, 249.8), /* windows on the bare rock of the back lane */ box(-217.5, -214.4, 180.05, 193, 192.5, 221.5)],
  ways: [{ at: { x: -217.4, y: LEVELS[0], z: 181.7 }, facing: -90 * RAD, wide: 5.2, high: 3.6, to: 'porters-row' }, /* the stair goes on down to the Foundry one day */ { at: { x: -203.6, y: Y, z: 190.15 }, facing: TO.west * RAD, wide: 2.7, high: 2.6, over: 2, to: 'foundry-stair' }],
  spots: {
    stop: spot(-202.6, 201.4, 0), /** where he gets up after he was beaten */ rise: spot(-198.4, 184.2, 0), tea: spot(TEA[0] + 1.5, TEA[1], -90), 'tea-keeper': spot(TEA[0] - .75, TEA[1], 90),
    camp: spot(-206.6, 230.2, 180), chief: spot(-207.4, 243.6, 180), gorge: spot(rimAt(208.3) - .75, 208.3, 90), sea: spot(-207.9, SEA - .8, 0), 'find 1': spot(-213.4, 194.9, 180), 'find 2': { at: { x: -214.6, y: 230.95, z: 225.6 }, facing: 90 * RAD }, 'find 3': spot(-213.2, 245.4, -90),
    load: up(2, .3, 4.4, TO.west), road: up(0, 0, 1.6, TO.west),
  },
};
