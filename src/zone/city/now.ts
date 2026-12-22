// The city he is in, for the parts of the open zone that need its ground (src/zone/open/whereabouts.ts). Types only: nothing is loaded by it.
import type { CityGround } from './stream';

let city: CityGround | null = null;
export const cityNow = (): CityGround | null => city;
export const cityIs = (c: CityGround | null): void => { city = c; };
