// The city he is in, for the parts of the open zone that need its ground (src/zone/open/whereabouts.ts). Types only: nothing is loaded by it.
import type { Vec } from '../../core/hook';
import type { Ground } from '../grounds';
import type { CityGround } from './stream';

type Where = (at: Vec) => Ground | null;
type Comes = (at: Vec) => Promise<void>;
type Stands = (id: string) => boolean;
let city: CityGround | null = null, asks: Where | null = null, dresses: Comes | null = null, stood: Stands | null = null;
export const cityNow = (): CityGround | null => city;
/** `dressed`: the districts by a place are in, look and all; `stands`: does all of that district's look stand there, drawn and solid? */
export const cityIs = (c: CityGround | null, where: Where | null = null, dressed: Comes | null = null, stands: Stands | null = null): void => { city = c; asks = where; dresses = dressed; stood = stands; };
/** Its floors and halls are in the picture: before that, whoever lives there would sit in the air. Where there is no city, nothing is waited for */
export const stands: Stands = (id) => stood?.(id) ?? true;
/** Before he is put there under the cover: its floors and what stands on them. Else he sees bare ground for a second */
export const comesTo: Comes = async (at) => { await city?.round(at); await dresses?.(at); };
/** the ground of the district he is in, for Free.where; null between them, and where a district brings none */
export const where: Where = (at) => asks?.(at) ?? null;
