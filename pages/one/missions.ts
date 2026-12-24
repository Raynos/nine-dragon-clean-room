// The missions this page can play. Nobody has to write his in here: it is found by where its file is (types.ts, Mission).
import { CARDS } from '../../src/zone/city/district';
import type { Free, Mission, ZoneOf } from './types';

const files: Record<string, () => Promise<unknown>> = {};
for (const [path, get] of Object.entries(import.meta.glob<{ mission: Mission }>(['../../src/one/m*-play.ts', '../../src/one/m*/index.ts']))) files[/\/(m\d+)(-play|\/index)\.ts$/.exec(path)![1]] = get;
const nth = (id: string): number => Number(id.slice(1));
export const HERE: readonly string[] = Object.keys(files).sort((a, b) => nth(a) - nth(b));
/** the missions the end of the one before leads into: those that have been played on this page from start to end. The others are there with ?m=N */
export const SEEN: readonly string[] = ['m3', 'm6'];
/** The missions that play inside the city, on its own floors. Only these are offered there: the others still open a small level of their own, and the owner wants one world (23 December 2026).
 *  One is put in here in the same commit that brings it into the city and takes its old level away */
export const INSIDE: readonly string[] = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12', 'm13', 'm14', 'm15', 'm16', 'm17', 'm18', 'm19', 'm20'];
/** those whose look is finished too. Over every other one stands "Rough version. Not finished." */
export const FINISHED: readonly string[] = [];
/** as the story calls them. index.html has them once more: it shows the name before any script is there */
export const TITLES: Readonly<Record<string, string>> = { m1: 'One Hand', m2: 'The Rent', m3: 'The Door', m4: 'The Show', m5: 'Nine O’Clock', m6: 'One More Cut', m7: 'Six Hundred and Eleven', m8: 'The Burying', m9: 'Goodnight', m10: 'The Gate', m11: 'The Count', m12: 'The First Station', m13: 'Nobody Believes a Screen', m14: 'Left Arm', m15: 'Supper', m16: 'Their Windows', m17: 'The Cut', m18: 'Quiet', m19: 'The Last Day', m20: 'Both Hands' };
/** The one place there is: the whole city. Its people, its hud and its first words come with mission 3's page (`mission`), its ground is a file of its own */
export const PLACES: Readonly<Record<string, { mission: string; get: () => Promise<{ free: Free }> }>> = { city: { mission: 'm3', get: () => import('../../src/zone/places/city') } };
/** the missions that begin and end in the city, by the small files they bring */
export const ZONES: Readonly<Record<string, ZoneOf>> = Object.fromEntries(Object.entries(import.meta.glob<{ zone: ZoneOf }>(['../../src/one/m*/zone.ts', '../../src/one/m*-zone.ts'], { eager: true })).map(([path, { zone }]) => [/\/(m\d+)(?:\/|-)zone\.ts$/.exec(path)![1], zone]));
/** Where a new player stands after "Play": on Dragon Gate Square, in the one city, on a phone too. index.html has the same for the first picture */
export const ARRIVES = 'city';
/** what a place is called that no district's card names: by its id, `night-market` is Night Market. index.html has these once more, for the moment before the page's script is there, and the two districts a player comes into most */
export const CALLED: Readonly<Record<string, string>> = { city: 'Nine Dragon', 'dragon-gate': 'Dragon Gate Square', 'new-tower': 'The New Tower' };
/** whose picture and name stand over the way there: in the big city those of the district his spot lies in ('<district>/<name>') */
export const partOf = (place: string, spot?: string | null): string => (place === 'city' && spot?.includes('/') ? spot.split('/')[0] : place);
export const placeName = (id: string): string => CALLED[id] ?? CARDS.find((c) => c.id === id)?.name ?? id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
/** the one after it; null: there is none yet */
export const after = (id: string): string | null => HERE.find((x) => nth(x) === nth(id) + 1 && SEEN.includes(x)) ?? null;
export async function missionOf(id: string): Promise<Mission> {
  if (!files[id]) throw new Error(`there is no mission ${id} here yet: ${HERE.join(', ')}`);
  const { mission } = (await files[id]()) as { mission?: Mission }; if (mission?.id !== id) throw new Error(`the file of ${id} does not export its mission`); return mission;
}
