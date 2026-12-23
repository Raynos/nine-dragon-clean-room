// The places in the city that have a name: the eleven of pages/city, and the spots of the districts as '<district>/<name>'.
import places from '../../../pages/city/places.json';
import type { Mark } from '../../../pages/one/types';
import { CARDS, SPOTS, settles, whose } from './district';
import { knows } from './known';

const RAD = Math.PI / 180;
/** where one can start in the city */ const STARTS: Readonly<Record<string, Mark>> = Object.fromEntries(places.map(({ id, at: [x, y, z], facing }) => [id, { at: { x, y: y + 0.05, z }, facing: facing * RAD }]));
/** where everybody comes into the city the first time, once its square is there */ const HOME = SPOTS['dragon-gate/start'] ?? STARTS.start!;
export const MARKS: Readonly<Record<string, Mark>> = {};
settles(() => { const all = MARKS as Record<string, Mark>, { stood } = all; for (const k of Object.keys(all)) delete all[k]; Object.assign(all, STARTS, SPOTS, { start: HOME }, /* (the game he is in may have begun there) */ stood && { stood }); });
/** The city's marks as its game gets them, and the one he begins at: that name, or the spot where he stood when he was last here. It has to be this one list:
 *  the districts' parts read all of it (names and all) for whoever stands and fights there */
export function marksFor(at: string, stood: { x: number; y: number; z: number } | null): { marks: Readonly<Record<string, Mark>>; mark: string } {
  if (!stood) return { marks: MARKS, mark: at }; (MARKS as Record<string, Mark>).stood = { at: { ...stood }, facing: 0 }; return { marks: MARKS, mark: 'stood' };
}
/** he has come here by the name of a place, and not back to where he was */
export const came = { byName: false };
/** where he may come in and get up: the spots of the open districts, and as long as there are none, every place with a name */
let some = false, openSpots: Readonly<Record<string, Mark>> = {}, up: readonly { m: Mark; /** the district whose it is */ of?: string }[] = [];
export const spot = (name: string): Mark | null => { const m = (some ? openSpots : MARKS)[name] ?? null; came.byName = !!m; return m; };
/** `up`, where he gets up: at a district's `rise`, or its `start`, or its `stop`. Only one that has none of them gives all its spots, and among those are its keepers', behind their counters */
settles(() => {
  openSpots = Object.fromEntries(CARDS.filter((c) => c.open).flatMap((c) => Object.entries(c.spots).map(([k, m]) => [`${c.id}/${k}`, m] as const))); some = Object.keys(openSpots).length > 0;
  up = [...CARDS.filter((c) => !some || c.open).flatMap((c) => ((at) => (at ? [at] : Object.values(c.spots)))(c.spots.rise ?? c.spots.start ?? c.spots.stop).map((m) => ({ m, of: c.partOf ?? c.id }))), ...(some ? [] : [HOME, ...Object.entries(STARTS).flatMap(([id, m]) => (id === 'start' ? [] : [m]))].map((m) => ({ m })))];
});
/** Where he will stand once it is built, so that this place is built and no other: the spot he travels to by its name, or else where he was when he was last here; null: where one starts.
 *  (Only the second was known here. So on the way from the street to Temple Street the square was laid out first, and then Temple Street, 2 s more: 23 December 2026) */
export function firstAt(at: string, told: { /** the name he travels by */ comes?(): string | null; stood?(): { x: number; y: number; z: number } | null }): { x: number; y: number; z: number } | null {
  if (at !== 'start') return null; const name = told.comes?.(), there = name ? spot(name) : null; return there?.at ?? (came.byName ? null : told.stood?.() ?? null);
}
let has: ((mission: string) => boolean) | undefined;
/** the missions of whoever is in the city: `nearest` goes by them */ export const tells = (done: typeof has): void => { has = done; };
/** The nearest of them, for whoever was beaten at `at`. A floor up or down counts double. A district he has not been told of yet is left out, for whoever got up there
 *  would have it given away. Not so the one he was beaten in: that one he has found */
export function nearest(at: { x: number; y: number; z: number }, done = has): Mark {
  const by = done && whose(at, null), own = by && (by.partOf ?? by.id), far = ({ at: b }: Mark): number => Math.hypot(b.x - at.x, (b.y - at.y) * 2, b.z - at.z), told = done ? up.filter(({ of }) => !of || of === own || knows(of, done)) : up; return (told.length ? told : up).map(({ m }) => m).reduce((a, b) => (far(b) < far(a) ? b : a));
}
/** where he comes in: there, once the square is open, or else at the nearest place to get up. (Never asked of `nearest` alone: it knows only the places after a defeat) */
export const FIRST: Mark = openSpots['dragon-gate/start'] ?? (some ? nearest(HOME.at) : HOME);
