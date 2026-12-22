// The city he is in, for the parts of the open zone that need its ground (src/zone/open/whereabouts.ts). Types only: nothing is loaded by it.
import type { Vec } from '../../core/hook';
import type { Ground } from '../grounds';
import type { CityGround } from './stream';

type Where = (at: Vec) => Ground | null;
let city: CityGround | null = null, asks: Where | null = null;
export const cityNow = (): CityGround | null => city;
export const cityIs = (c: CityGround | null, where: Where | null = null): void => { city = c; asks = where; };
/** the ground of the district he is in, for Free.where; null between them, and where a district brings none */
export const where: Where = (at) => asks?.(at) ?? null;
