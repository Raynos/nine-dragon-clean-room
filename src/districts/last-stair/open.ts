// Is the way up to Engine Row open? Both its neighbours ask: the village's topmost rail has a gap where the bridge begins, and the row's gate at the stair's head goes.
import { CARDS } from '../../zone/city/district';

export const lastStair = (): boolean => CARDS.some((c) => c.id === 'last-stair' && c.open);
/** And may one go into the last street from its rock? Then the board wall across its end has a gap (plan.ts) */
export const lastStreet = (): boolean => CARDS.some((c) => c.id === 'engine-row-last' && c.open);
