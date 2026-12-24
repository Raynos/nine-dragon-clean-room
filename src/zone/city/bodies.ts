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

/** And the other way round: the city's own pieces that a district hides, and draws nothing where they stand. From afar they are seen, and near by they are in nobody's way, or he runs into nothing.
 *  Their middles, by the same tool, unseen/<city>/<id>.json: whoever changes what a district draws there runs it again */
const GONE = import.meta.glob<readonly (readonly [number, number, number])[]>('./unseen/*/*.json', { eager: true, import: 'default' }), key = (...p: number[]): string => p.map((v) => +v.toFixed(2) || 0).join();
const gone = new Set(Object.entries(GONE).flatMap(([f, list]) => (f.includes(`/${now.city}/`) ? list.map((p) => key(...p)) : [])));
// (asked for each of the city's pieces while it opens: a text for every one of them took half a second. So first by the metre it stands in, and the text only where one is gone)
const metre = (x: number, y: number, z: number): number => ((Math.floor(x) + 2048) * 4096 + Math.floor(y) + 2048) * 4096 + Math.floor(z) + 2048, EDGE = [-0.006, 0.006];
const near = new Set<number>(); for (const k of gone) { const [x, y, z] = k.split(',').map(Number); for (const a of EDGE) for (const b of EDGE) for (const c of EDGE) near.add(metre(x + a, y + b, z + c)); }
export const isUnseen = ({ x, y, z }: { x: number; y: number; z: number }): boolean => near.has(metre(x, y, z)) && gone.has(key(x, y, z));
const marked = new WeakSet<Solid[]>();
/** the city's solid pieces, with those that nobody sees marked. A second time costs nothing */
export function hollows(solids: Solid[]): Solid[] { if (marked.has(solids)) return solids; marked.add(solids); for (const b of solids) if (isUnseen(b)) b.hollow = true; return solids; }
