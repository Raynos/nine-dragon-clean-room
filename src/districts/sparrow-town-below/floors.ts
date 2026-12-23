// The floors laid on the dark stair, in the city's metres, for whoever feels where one can stand (tools/zone, src/ways): the sixteen steps with the level behind
// them, the two rows of beams over them, the crates by which one gets up there, and what stands about.
import type { Solid } from '../../core/place';
import { laid } from './shapes';

export const floors = (): Solid[] => laid();
