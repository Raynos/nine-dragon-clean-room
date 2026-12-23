// Is the public stair to the Hanging Village open? Both its neighbours ask: then Kitchen Line leaves the stair's pieces to it, and the village takes down the old steps tied across the flight to the yards.
import { CARDS } from '../../zone/city/district';

export const cliffStair = (): boolean => CARDS.some((c) => c.id === 'cliff-stair' && c.open);
