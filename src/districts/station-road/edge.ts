// The edge of Station Road over the drop (drop.ts): its kerb, and its railing, together with the one round the hall's stair, which stands on
// the verge itself.
import { drop } from './drop';
import { STAIR_RAIL } from './hall';
import { CUT, RAILS } from './plan';

/** The middles of the gaps in it (z), and half their width: none. There were three to jump from; nothing lies below them, and whoever went through one fell 30 to 58 m */
export const GAPS: readonly (readonly [number, number])[] = [];
export const { PIECES, kerb, solids, railing } = drop(RAILS, GAPS, CUT ? STAIR_RAIL : []);
