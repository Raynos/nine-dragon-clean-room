// The missions this page can play. Nobody has to write his in here: it is found by where its file is (types.ts, Mission).
import { CARDS, type Card } from '../../src/zone/city/district';
import type { Free, Mission, ZoneOf } from './types';

const files: Record<string, () => Promise<unknown>> = { m1: () => import('./m1') };
for (const [path, get] of Object.entries(import.meta.glob<{ mission: Mission }>(['../../src/one/m*-play.ts', '../../src/one/m*/index.ts']))) files[/\/(m\d+)(-play|\/index)\.ts$/.exec(path)![1]] = get;
const nth = (id: string): number => Number(id.slice(1));
export const HERE: readonly string[] = Object.keys(files).sort((a, b) => nth(a) - nth(b));
/** the missions the end of the one before leads into: those that have been played on this page from start to end. The others are there with ?m=N */
export const SEEN: readonly string[] = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'];
/** The missions that play inside the city, on its own floors. Only these are offered there: the others still open a small level of their own, and the owner wants one world (23 December 2026).
 *  One is put in here in the same commit that brings it into the city and takes its old level away */
export const INSIDE: readonly string[] = [];
/** those whose look is finished too. Over every other one stands "Rough version. Not finished." */
export const FINISHED: readonly string[] = ['m1'];
/** as the story calls them. index.html has them once more: it shows the name before any script is there */
export const TITLES: Readonly<Record<string, string>> = { m1: 'One Hand', m2: 'The Rent', m3: 'The Door', m4: 'The Show', m5: 'Nine O’Clock', m6: 'One More Cut', m7: 'Six Hundred and Eleven', m8: 'The Burying', m9: 'Goodnight', m10: 'The Gate', m11: 'The Count', m12: 'The First Station', m13: 'Nobody Believes a Screen', m14: 'Left Arm' };
/** the places of the open city: each comes with the mission that is played there (Mission.free), or is a file of its own (src/zone/places). `HOME`: where he enters it the first time */
const places = import.meta.glob<{ free: Free }>('../../src/zone/places/*.ts');
export const HOME = 'stair-street', PLACES: Readonly<Record<string, { mission: string; get?: () => Promise<{ free: Free }> }>> = { [HOME]: { mission: 'm3' }, ...Object.fromEntries(Object.entries(places).map(([path, get]) => [/([^/]+)\.ts$/.exec(path)![1], { mission: 'm3', get }])) };
/** the missions that begin and end in the city, by the small files they bring */
export const ZONES: Readonly<Record<string, ZoneOf>> = Object.fromEntries(Object.entries(import.meta.glob<{ zone: ZoneOf }>(['../../src/one/m*/zone.ts', '../../src/one/m*-zone.ts'], { eager: true })).map(([path, { zone }]) => [/\/(m\d+)(?:\/|-)zone\.ts$/.exec(path)![1], zone]));
/** Where a new player stands after "Play": on Dragon Gate Square, in the one city, on a phone too. index.html has the same for the first picture */
export const ARRIVES = 'city';
/** what a place is called that no district's card names: by its id, `night-market` is Night Market. index.html has these once more, for the moment before the page's script is there, and the two districts a player comes into most */
export const CALLED: Readonly<Record<string, string>> = { [HOME]: 'Stair street', city: 'Nine Dragon', 'dragon-gate': 'Dragon Gate Square', 'new-tower': 'The New Tower' };
/** whose picture and name stand over the way there: in the big city those of the district his spot lies in ('<district>/<name>') */
export const partOf = (place: string, spot?: string | null): string => (place === 'city' && spot?.includes('/') ? spot.split('/')[0] : place);
export const placeName = (id: string): string => CALLED[id] ?? CARDS.find((c) => c.id === id)?.name ?? id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
/** the place he stands in when he goes into the city at that mission's end: where it left him, if that is a place of the city already */
const ENDS: Readonly<Record<string, string>> = { m1: 'night-market' };
export const outOf = (mission: string): string => [ZONES[mission]?.ends?.place, ENDS[mission]].find((x) => x !== undefined && x in PLACES) ?? HOME;
/** A free place that stands in the big city by now, because the district of its name is there and open: then every way to it leads into the city, to the spot of the same name. One the
 *  district doesn't know, or none: to its entrance `in`. So nobody has to change anything on the day a district opens, neither a mission nor a save */
export function inCity(place: string, spot?: string | null, cards: readonly Pick<Card, 'id' | 'open' | 'spots'>[] = CARDS): { place: string; spot?: string } {
  const card = place === 'city' ? undefined : cards.find((c) => c.id === place && c.open); if (!card) return { place, ...(spot ? { spot } : {}) };
  const name = [spot, 'in', 'stop'].find((s) => s && s in card.spots) ?? Object.keys(card.spots)[0]; return { place: 'city', ...(name ? { spot: `${place}/${name}` } : {}) };
}
/** Where he is set down: always in the one city. The street of mission 3 is a small place of its own, entered by a door of the Red Door, and nobody is put there: neither by Play nor by a mission's
 *  beginning or end (23 December 2026: with an old save "Enter the city" ended in it, and the owner looked for the city) */
const DOORS: Readonly<Record<string, string>> = { 'red-door': 'door', foot: 'foot', 'his-door': 'stair' };
export function lands(place: string, spot?: string | null, cards: readonly Pick<Card, 'id' | 'open' | 'spots'>[] = CARDS): { place: string; spot?: string } { const at = place === HOME ? inCity('red-door', DOORS[spot ?? ''] ?? 'rise', cards) : inCity(place, spot, cards); return at.place === 'red-door' ? { place: ARRIVES } : at; }
/** where the missions begin and end as things are now */
export const zonesNow = (cards?: Parameters<typeof inCity>[2]): Readonly<Record<string, ZoneOf>> => Object.fromEntries(Object.entries(ZONES).map(([id, z]) => { const b = lands(z.begins.place, z.begins.at, cards); return [id, { ...z, begins: { ...z.begins, place: b.place, at: b.spot ?? z.begins.at } }]; }));
/** the one after it; null: there is none yet */
export const after = (id: string): string | null => HERE.find((x) => nth(x) === nth(id) + 1 && SEEN.includes(x)) ?? null;
export async function missionOf(id: string): Promise<Mission> {
  if (!files[id]) throw new Error(`there is no mission ${id} here yet: ${HERE.join(', ')}`);
  const { mission } = (await files[id]()) as { mission?: Mission }; if (mission?.id !== id) throw new Error(`the file of ${id} does not export its mission`); return mission;
}
