// What a district draws and gave no body: he walked through its shop tables, stalls and altars. Found and written by BAKE=1 in tests/zone/bounds.test.ts (tools/zone/find-bodies.ts), one file for each
// district, bodies/<city>/<id>.json; a look gets them with its own solid things (looksOf, district.ts), so they come and go with it.
import type { Solid } from '../../core/place';
import now from '../../../pages/city/now.json';

/** The middle in the city's metres, half its length, height and depth, and its turn in degrees; for what is no box (a roof, a rock) the corners of the shape round it as well, from its middle */
export type Row = readonly [x: number, y: number, z: number, hx: number, hy: number, hz: number, deg: number, hull?: readonly number[]];
export const bodyOf = ([x, y, z, hx, hy, hz, deg, hull]: Row): Solid => { if (hull) return { tone: 'wall', x, y, z, hx, hy, hz, hull }; const a = deg * Math.PI / 360; return { tone: 'wall', x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }; };
const FILES = import.meta.glob<readonly Row[]>('./bodies/*/*.json', { import: 'default' });
export async function bodiesOf(id: string): Promise<Solid[]> {
  const get = FILES[`./bodies/${now.city}/${id}.json`]; if (!get) return [];
  return (await get()).map(bodyOf);
}

/** And the other way round: the city's own pieces that a district hides, and draws nothing where they stand. They are not there at all (undress.ts), or he runs into nothing. Their middles, by the same
 *  tool, unseen/<city>/<id>.json: whoever changes what a district draws there runs it again */
const GONE = import.meta.glob<readonly (readonly [number, number, number])[]>('./unseen/*/*.json', { eager: true, import: 'default' }), key = (x: number, y: number, z: number): string => `${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(z * 100)}`;
const gone = new Set(Object.entries(GONE).flatMap(([f, list]) => (f.includes(`/${now.city}/`) ? list.map((p) => key(...p)) : [])));
export const isUnseen = (x: number, y: number, z: number): boolean => gone.size > 0 && gone.has(key(x, y, z));
