// Where the stair up the cliff begins and ends, for its own files and for both its neighbours. City metres.
import { COURT, Y } from '../four-towers/plan';

/** the street at the stair's foot, and the Kite Roofs' own street at its head */ export const LOW = Y, TOP = 395;
/** the gap in the forecourt's wall where the bronze gate was, looking out on to the stair */ export const FOOT = { x: COURT.x1, y: Y, z: (COURT.gap[0] + COURT.gap[1]) / 2, facing: Math.PI / 2, wide: COURT.gap[1] - COURT.gap[0] - .54 } as const;
/** the head of the last flight, looking out of the Kite Roofs and down the stair */ export const HEAD = { x: 161.95, y: 394.85, z: -104.8, facing: 1.7645, wide: 2.7 } as const;
