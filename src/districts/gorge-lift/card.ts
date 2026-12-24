// W7: the dyers' lift between their hall (211 m) and the river (64 m), and the quay at its foot. (The ten lines of the district are in ../night-market.) What is true only here: whoever goes down passes
// every storey the market stands on, and hears it grow quiet.
import type { Mark } from '../../../pages/one/types';
import type { Box, Card } from '../../zone/city/district';
import { COUNTER } from './plan';
import { DOOR, FOOT, HEAD, HIGH, QUAY, SILL, STANDS, Y } from './where';

const spot = (x: number, z: number, facing: number, y: number = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 }), box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
const { z0, z1, east, west } = QUAY, [[ax, az], [bx, bz]] = DOOR;
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'gorge-lift', partOf: 'night-market', number: 14, name: 'Night Market', stops: {},
  box: box(-42.5, SILL.x1 - .9, Y - 2, HIGH + 4.5, z0, z1 + .4), floor: [[-42.4, z0], [east, z0], [east, z1], [west, z1], [west, 111.6], [-41, 100]],
  walk: [box(-42.4, east + .1, Y - 1, Y + 9, z0, z1), /* the cage, all the way */ box(HEAD.x - 2, SILL.x1, Y - 1, HIGH + 4, HEAD.z - 2, HEAD.z + 2)],
  ways: [], joins: [{ at: { x: SILL.x1, y: HIGH, z: HEAD.z }, to: 'dyers-hall' }, { at: { x: (ax + bx) / 2, y: Y, z: (az + bz) / 2 }, to: 'river-bank' }], rides: [[{ ...HEAD }, { ...FOOT }]],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(-38, 94.8, 0), lift: spot(-36.9, FOOT.z, 90), noodles: spot(COUNTER[0] - 1.5, COUNTER[1], 90), 'noodles-keeper': spot(COUNTER[0] + .9, COUNTER[1], -90), sill: spot(-30.8, HEAD.z, -90, HIGH),
    camp: spot(-36.2, 122, 180), 'find 1': spot(-40, 127.3, 45), 'find 2': spot(-33.1, 92.9, -45),
  },
};
