// D12, Black Streets: the west bank of the buried river, across a bridge from the first black street. (The ten lines of the district are in ../black-streets. A folder of its own, so that a phone
// holds only the part he is in.) What is true only here: the one street down there where the lamps never went out, for whoever comes by boat pays no tax and asks no names.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { ABOVE, BRIDGE, Y, Z0, Z1, turnAt, west } from './where';

/** `turn`: 0 looks over the river, 90 upstream, 180 at the houses */
const spot = (n: number, along: number, out: number, turn: number, y = Y): Mark => { const [x, z] = west(n, along, out); return { at: { x, y: y + .05, z }, facing: (turnAt(n) + 180 + turn) * Math.PI / 180 }; };
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
const SPAN = box(-66.5, BRIDGE.east, 11, 30, BRIDGE.z0 - .4, BRIDGE.z1 + .4), BANK = box(-90, -64.6, 11, 31, Z0 - 1, Z1 + 1);
export const card: Card = {
  id: 'black-streets-west', partOf: 'black-streets', number: 12, name: 'Black Streets', stops: { stop: 'Lamp Bank' },
  box: BANK, walk: [BANK, SPAN], joins: [{ at: { x: BRIDGE.east + .3, y: Y, z: (BRIDGE.z0 + BRIDGE.z1) / 2 }, to: 'black-streets' }],
  spots: {
    stop: spot(9, 3.6, 2.2, 180), /** where he gets up after he was beaten */ rise: spot(10, 3.6, 2.4, 90), contract: spot(10, 1, 2.2, -90),
    tea: spot(12, 6.7, 3.6, 0), 'tea-keeper': spot(12, 6.7, 5.7, 180), trader: spot(8, 4.6, 3.5, 0), 'trader-keeper': spot(8, 4.6, 5.6, 180),
    camp: spot(5, 4.4, 2.8, -90), river: spot(13, 6.4, 7.7, 0), up: spot(6, 5.4, -.2, 0, ABOVE), 'find 1': spot(5, 3.4, 5.3, 180), 'find 2': spot(14, 1.6, 7, 180), 'find 3': spot(6, 3.2, -2.2, 0, ABOVE),
  },
};
