// Irons on Kitchen Line. From the street the city's rule leads up to the ledge by the gate (257 m); from there one iron goes on to the roofs, where the
// kitchens are. And under the railway, which runs right over the gap between the two rows, hang two rings on chains: one for each way across, 19 m over the street.
import type { Hook } from '../../zone/hooks';
import { TOPS } from './plan';

/** the railway's underside, how far a ring hangs from it, and from the ring to where he lands on the far edge */
const RAILS = 272, CHAIN = .4, IN = 4.8;
const swing = (id: string, x: number, z: number, turn: number): Hook => ({ id, at: [x, RAILS - CHAIN, z], turn, floor: TOPS.low, in: IN, hangs: CHAIN });
export const hooks: readonly Hook[] = [
  { id: 'to-the-roofs', at: [-173.3, TOPS.low + 1.35, -7], turn: 90, floor: TOPS.low, in: 1.9 },
  swing('across-south', -159.5, .4, 0), swing('across-north', -154, -2, 180),
];
