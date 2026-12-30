// The city he is in, for the parts of the open zone that need its ground (src/zone/open/whereabouts.ts). Types only: nothing is loaded by it.
import type { Vec } from '../../core/hook';
import type { Deck } from '../../move/deck';
import type { Ground } from '../grounds';
import type { Air, Burns } from './indoors';
import type { Lends } from './lent';
import type { CityGround } from './stream';

type Where = (at: Vec) => Ground | null;
type Comes = (at: Vec) => Promise<void>;
type Stands = (id: string) => boolean;
/** all of it has to be said: what was left out here once made people sit in the air again, and nothing showed it */
interface Dressed { /** the ground of the district at a place */ where: Where; /** the grounds that have something near that place (beside.ts); left out (tests): none */ beside?: (at: Vec) => readonly Ground[]; /** the districts by a place are in, look and all */ round: Comes; /** does all of that district's look stand there, drawn and solid? */ stands: Stands; anew?: (mission: string) => Promise<void>; phone: boolean; weather: Weather; /** a district's power, off or on again; false: it has none here, or it is day and nothing would show it */ power(id: string, on: boolean, secs?: number): boolean; /** he is in a room with these lamps, and the city round it isn't drawn; null: he is out again */ indoors(lamps: readonly Burns[] | null, sunless: boolean, air: Air | null): void; /** lamps of something that a story has put up outside; null: it is gone */ lends?(lamps: readonly Lends[] | null): void }
/** What that mission changes in the city once it is over, now and without a load: its districts' cards, their pieces that are gone, their look. For a mission that is played on to its end in what it has
 *  left there. The save is not asked and does not hear of it. Under the dark, in pieces; done when all of it stands */
export const anew = (mission: string): Promise<void> => by?.anew?.(mission) ?? Promise.resolve();
/** the rain over the city (shower.ts): how hard it falls, 0 for none; where it is dry; and a shower of so many seconds */
export interface Weather { readonly now: number; /** water still on exposed surfaces, 0–1 */ readonly wet?: number; dry(p: Vec): boolean; /** `hard`: how hard, 1 for a wet evening; left out: a shower */ begins(secs: number, hard?: number): void }
let city: CityGround | null = null, by: Dressed | null = null;
export const cityNow = (): CityGround | null => city;
export const cityIs = (...[c, dressed]: [c: CityGround, dressed: Dressed] | [c: null]): void => { city = c; by = dressed ?? null; };
/** he plays on a phone: fewer of whatever there are many of */
export const onPhone = (): boolean => by?.phone ?? false;
/** `secs`: all of it goes in that time, whatever the hour; left out: street after street, and not by day */
export const power = (id: string, on: boolean, secs?: number): boolean => by?.power(id, on, secs) ?? false;
export const indoors = (lamps: readonly Burns[] | null, /** no window lets the sun in, and nothing of the city shades it */ sunless = false, /** a sky of the room's own */ air: Air | null = null): void => { by?.indoors(lamps, sunless, air); };
/** the lamps of a house front or a yard that a story has put up in the city: the nearest four burn (lent.ts). null: it is gone again */
export const lends = (lamps: readonly Lends[] | null): void => { by?.lends?.(lamps); };
export const weather = (): Weather | null => by?.weather ?? null;
/** Rain stops before the pylon. The car brings its soaked roof under
 *  the beam with it. Use the same drying time as the visible metal. */
export function surfaceWater(p: Vec, deck: Deck | null): number {
  const rain = weather();
  if (!rain) return 0;
  const falling = rain.now > .15 && !rain.dry(p) ? rain.now : 0;
  const film = rain.wet ?? 0;
  return film > .15 && film > falling && deck?.surface(p) ? film : falling;
}
/** Its floors and halls are in the picture: before that, whoever lives there would sit in the air. Where there is no city, nothing is waited for */
export const stands: Stands = (id) => by?.stands(id) ?? true;
/** Before he is put there under the cover: its floors and what stands on them. Else he sees bare ground for a second */
export const comesTo: Comes = async (at) => {
  /* (side by side, as when the city opens: one after the other, he stood in the dark for both. The district first: it hides the city's own pieces where it will stand, or they would be made for nothing) */ const dressed = by?.round(at), ground = city?.round(at);
  await Promise.all([dressed, ground]); /* (a district that did not come gives those pieces back: then they are waited for too. Else all of it is there, and this is over at once) */ await city?.round(at);
};
/** the ground of the district he is in, for Free.where; null between them, and where a district brings none */
export const where: Where = (at) => by?.where(at) ?? null;
/** the grounds of the districts that have something near him, for Free.beside */
export const beside = (at: Vec): readonly Ground[] => by?.beside?.(at) ?? [];
