// Everything of the city that bears or stops him: its own blocks, what each open district sets in, the bodies, the floors and the land, for a test that sets his real body on it (set-down, paving-lies and pockets). Half a minute to load.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { inCity, STOOP } from '../../src/districts/red-door/doorway';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { builtCity, type Packed } from '../../src/page/city-file';
import * as bake from '../../src/zone/city/bake';
import { bodyOf, type Row } from '../../src/zone/city/bodies';
import { EVERY } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import type { Shapes } from '../../src/zone/city/shapes';
import { undress } from '../../src/zone/city/undress';

export type P3 = readonly number[];
/** a district's paving: tells its triangles, in its own metres */ export interface Paving { each(go: (a: P3, b: P3, c: P3) => void): void }
export interface Laid { id: string; /** where its own metres begin */ at: { x: number; y: number; z: number }; wet?: Paving; /** its solids, in the city's metres */ solids: readonly Solid[] }
const zipped = (file: string): ArrayBuffer => new Uint8Array(gunzipSync(readFileSync(file))).buffer, FILM = `.vite/films/${now.file.split('/').pop()!}`;
/** is the city's file here? (Where it is not, whoever asks for it leaves his test out) */ export const here = existsSync(FILM);
const SHAPES = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { import: 'shapes' }), FLOORS = import.meta.glob<{ floors(): Solid[] }>('../../src/districts/*/floors.ts'), BODIES = import.meta.glob<readonly Row[]>('../../src/zone/city/bodies/*/*.json', { import: 'default' });

export async function cityBody(): Promise<{ place: Place; laid: Laid[]; /** all that is solid but the unseen edges */ solids: Solid[] }> {
  const file = JSON.parse(gunzipSync(readFileSync(FILM)).toString()) as Packed; undress(file, EVERY); const solids = [...builtCity(file, places as never).geo.solids] as Solid[], laid: Laid[] = [], add = (more: readonly Solid[]): void => { for (const b of more) if (!b.edge) solids.push(b); };
  for (const { id, open } of EVERY) if (open) {
    const made = (await SHAPES[`../../src/districts/${id}/shapes.ts`]?.())?.({ phone: false }); if (!made) continue; const { x, y, z } = made.at ?? { x: 0, y: 0, z: 0 };
    laid.push({ id, at: { x, y, z }, wet: made.look.wet as unknown as Paving | undefined, solids: (made.ground.solids as readonly Solid[]).map((b) => ({ ...b, x: b.x + x, y: b.y + y, z: b.z + z })) }); add(bake.placed(made));
  }
  for (const get of Object.values(FLOORS)) add((await get()).floors());
  for (const [f, get] of Object.entries(BODIES)) if (f.includes(`/${now.city}/`)) add((await get()).map(bodyOf));
  add(STOOP.map((b) => ({ ...inCity(b), tone: 'wall' }) as Solid));
  const place = new Place(await Physics.create(), { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }), { phys } = place;
  for (const [, tris] of unpackLand(zipped(`src/zone/city/land/${now.city}.land`))) phys.addStatic([], tris);
  phys.step(); phys.refreshQueries(); return { place, laid, solids };
}

/** where the parts of the missions begin, by mission (tools/zone/mission-kit.mjs, told by the walks themselves) */
export async function begins(): Promise<{ BEGINS: Record<string, Record<string, readonly [string, string | null, readonly [number, number, number] | undefined]>> }> {
  for (const get of Object.values(import.meta.glob<unknown>('../../tools/walks/{the-burying,goodnight,the-gate,the-count,nobody-believes-a-screen,left-arm,supper,the-cut,quiet,the-last-day,both-hands,nine-oclock,one-more-cut,six-hundred-and-eleven,the-rent}.mjs'))) await get();
  return await import('../../tools/zone/mission-kit.mjs' as string) as Awaited<ReturnType<typeof begins>>;
}
export type P = readonly [number, number];
export const yawOf = (b: Solid): number => { const q = b.rot; return q ? Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)) : 0; };
/** where a point lies in a body's own metres */ export const local = (b: Solid, [x, z]: P): P => { const t = yawOf(b), c = Math.cos(t), s = Math.sin(t), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; };
