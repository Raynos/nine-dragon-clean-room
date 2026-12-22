// The places in the city that have a name: the eleven of pages/city, and the spots of the districts as '<district>/<name>'.
import places from '../../../pages/city/places.json';
import type { Mark } from '../../../pages/one/types';
import { CARDS, SPOTS } from './district';

const RAD = Math.PI / 180;
/** where one can start in the city */ const STARTS: Readonly<Record<string, Mark>> = Object.fromEntries(places.map(({ id, at: [x, y, z], facing }) => [id, { at: { x, y: y + 0.05, z }, facing: facing * RAD }]));
/** where everybody comes into the city the first time, once its square is there */ const HOME = SPOTS['dragon-gate/start'] ?? STARTS.start!;
export const MARKS: Readonly<Record<string, Mark>> = { ...STARTS, ...SPOTS, start: HOME };
/** he has come here by the name of a place, and not back to where he was */
export const came = { byName: false };
/** where he may come in and get up: the spots of the open districts, and as long as there are none, every place with a name */
const OPEN_SPOTS: Readonly<Record<string, Mark>> = Object.fromEntries(CARDS.filter((c) => c.open).flatMap((c) => Object.entries(c.spots).map(([k, m]) => [`${c.id}/${k}`, m] as const))), some = Object.keys(OPEN_SPOTS).length > 0;
export const spot = (name: string): Mark | null => { const m = (some ? OPEN_SPOTS : MARKS)[name] ?? null; came.byName = !!m; return m; };
/** where he gets up: at a district's `rise`, or its `start`, or else at any spot of it */
const UP: readonly Mark[] = [...CARDS.filter((c) => !some || c.open).flatMap((c) => ((up) => (up ? [up] : Object.values(c.spots)))(c.spots.rise ?? c.spots.start)), ...(some ? [] : [HOME, ...Object.entries(STARTS).flatMap(([id, m]) => (id === 'start' ? [] : [m]))])];
/** the nearest of them, for whoever was beaten at `at`. A floor up or down counts double */
export const nearest = (at: { x: number; y: number; z: number }): Mark => { const far = ({ at: b }: Mark): number => Math.hypot(b.x - at.x, (b.y - at.y) * 2, b.z - at.z); return UP.reduce((a, b) => (far(b) < far(a) ? b : a)); };
/** where he comes in: there, or at the open spot nearest to it */
export const FIRST: Mark = some ? nearest(HOME.at) : HOME;
