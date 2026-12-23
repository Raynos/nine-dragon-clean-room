// Irons in the Drowned Market, from ring 1 up on the roofs of its low houses: the lowest beside the way in, the one from which he drops on the camp on the
// ring, and a high one across the hall, for whoever looks up. The rule for the whole city finds nothing in here. Hall degrees as in where.ts.
import type { Hook } from '../../zone/hooks';
import { RING, TURN, round, toCity } from './where';

/** what the city's houses are higher than ours are drawn (ring.ts `home`): he stands on theirs, and the roof's slab goes up to it */
export const SLAB = .3;
/** the roofs: hall degrees of the house and its height over the ring. He lands to the right of its middle, where neither tank nor cooler stands */
export const ROOFS = { low: [28.1, 4.2], camp: [61.9, 7.2], far: [-129.4, 10.2] } as const;
const OUT = .3, IN = .95, ASIDE = -.9;
export const hooks: readonly Hook[] = Object.entries(ROOFS).map(([id, [deg, high]]) => { const [x, z] = round(deg + ASIDE, RING.front - OUT), up = RING.y + high + SLAB, p = toCity(x, up + 1.35, z); return { id: `${id}-roof`, at: [p.x, p.y, p.z], turn: deg + TURN, floor: p.y - 1.35, in: IN }; });
