// Irons on Kitchen Line. The first leads from the square up to the ledge by the gate (257 m); from there one goes on to the roofs, where the
// kitchens are. And under the railway, which runs right over the gap between the two rows, hang two rings on chains: one for each way across, 19 m over the street. Each hangs close to
// where it lands, so that whoever stands there is too near to be offered it, and gets the other one.
import type { Hook } from '../../zone/hooks';
import { TOPS } from './plan';

/** the railway's underside, how far a ring hangs from it, and from the ring to where he lands on the far edge */
const RAILS = 272, CHAIN = .4, IN = 2.6;
const swing = (id: string, x: number, z: number, turn: number): Hook => ({ id, at: [x, RAILS - CHAIN, z], turn, floor: TOPS.low, in: IN, hangs: CHAIN });
export const hooks: readonly Hook[] = [
  /* (where the city's rule had one: the climb on the card begins with it) */ { id: 'gate-ledge', at: [-175.8, 258.35, -13.5], turn: 90, floor: 257 },
  /* (0.4 m outside the roof's edge, as the city hangs its own: further in, the overhang stood between it and whoever looked up from the ledge) */ { id: 'to-the-roofs', at: [-174.6, TOPS.low + 1.35, -11.5], turn: 90, floor: TOPS.low, in: 2.4 },
  /* (at the open western end: further east a kitchen's awning hangs before the line) */ swing('across-south', -171.5, 2.6, 0), swing('across-north', -154, -4.2, 180),
];
