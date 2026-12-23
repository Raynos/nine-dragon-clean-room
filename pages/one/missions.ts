// The missions this page can play. Nobody has to write his in here: it is found by where its file is (types.ts, Mission).
import type { Free, Mission, ZoneOf } from './types';

const files: Record<string, () => Promise<unknown>> = { m1: () => import('./m1') };
for (const [path, get] of Object.entries(import.meta.glob(['../../src/one/m*-play.ts', '../../src/one/m*/index.ts']))) files[/\/(m\d+)(-play|\/index)\.ts$/.exec(path)![1]] = get;
const nth = (id: string): number => Number(id.slice(1));
export const HERE: readonly string[] = Object.keys(files).sort((a, b) => nth(a) - nth(b));
/** the missions the end of the one before leads into: those that have been played on this page from start to end. The others are there with ?m=N */
export const SEEN: readonly string[] = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
/** those whose look is finished too. Over every other one stands "Rough version. Not finished." */
export const FINISHED: readonly string[] = ['m1'];
/** as the story calls them. index.html has them once more: it shows the name before any script is there */
export const TITLES: Readonly<Record<string, string>> = { m1: 'One Hand', m2: 'The Rent', m3: 'The Door', m4: 'The Show', m5: 'Nine O’Clock', m6: 'One More Cut' };
/** the places of the open city: each comes with the mission that is played there (Mission.free), or is a file of its own (src/zone/places). `HOME`: where he enters it the first time */
const places = import.meta.glob<{ free: Free }>('../../src/zone/places/*.ts');
export const HOME = 'stair-street', PLACES: Readonly<Record<string, { mission: string; get?: () => Promise<{ free: Free }> }>> = { [HOME]: { mission: 'm3' }, ...Object.fromEntries(Object.entries(places).map(([path, get]) => [/([^/]+)\.ts$/.exec(path)![1], { mission: 'm3', get }])) };
/** the missions that begin and end in the city, by the small files they bring */
export const ZONES: Readonly<Record<string, ZoneOf>> = Object.fromEntries(Object.entries(import.meta.glob<{ zone: ZoneOf }>(['../../src/one/m*/zone.ts', '../../src/one/m*-zone.ts'], { eager: true })).map(([path, { zone }]) => [/\/(m\d+)(?:\/|-)zone\.ts$/.exec(path)![1], zone]));
/** THE SWITCH: where a new player stands after "Enter the city". 'city' sets him down on Dragon Gate Square, in the one city and with no door before it. To be turned on the day Red Door's
 *  terrace and West Market are open; and the first picture in index.html (`HOME` there) with it */
export const ARRIVES: string = HOME;
/** what a place or a district is called before it is open: by its id, `night-market` is Night Market. index.html has these once more */
export const CALLED: Readonly<Record<string, string>> = { [HOME]: 'Stair street', city: 'Nine Dragon', 'dragon-gate': 'Dragon Gate Square', 'new-tower': 'The New Tower' };
/** whose picture and name stand over the way there: in the big city those of the district his spot lies in ('<district>/<name>') */
export const partOf = (place: string, spot?: string | null): string => (place === 'city' && spot?.includes('/') ? spot.split('/')[0] : place);
export const placeName = (id: string): string => CALLED[id] ?? id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
/** the place he stands in when he goes into the city at that mission's end: where it left him, if that is a place of the city already */
const ENDS: Readonly<Record<string, string>> = { m1: 'night-market' };
export const outOf = (mission: string): string => [ZONES[mission]?.ends?.place, ENDS[mission]].find((x) => x !== undefined && x in PLACES) ?? HOME;
/** the one after it; null: there is none yet */
export const after = (id: string): string | null => HERE.find((x) => nth(x) === nth(id) + 1 && SEEN.includes(x)) ?? null;
export async function missionOf(id: string): Promise<Mission> {
  if (!files[id]) throw new Error(`there is no mission ${id} here yet: ${HERE.join(', ')}`);
  const { mission } = (await files[id]()) as { mission?: Mission }; if (mission?.id !== id) throw new Error(`the file of ${id} does not export its mission`); return mission;
}
