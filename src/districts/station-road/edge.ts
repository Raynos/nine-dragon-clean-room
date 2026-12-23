// The edge of Station Road over the drop (drop.ts): its kerb, and its railing with three gaps, together with the one round the hall's stair, which stands on
// the verge itself.
import { drop } from './drop';
import { STAIR_RAIL } from './hall';
import { CUT, RAILS } from './plan';

/** the middles of the gaps (z), and half their width: where a jump down or over leads somewhere */
export const GAPS = [[11.5, 1.9], [-15.5, 1.9], [-38, 1.9]] as const;
export const { PIECES, kerb, solids, railing } = drop(RAILS, GAPS, CUT ? STAIR_RAIL : []);
