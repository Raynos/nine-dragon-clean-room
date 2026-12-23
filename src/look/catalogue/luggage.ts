// Old luggage, for the racks of a train or a station: suitcases, a chest, bundles, a kitbag, instrument cases. All of it is one mesh.
//
//   const { mesh, ties } = await layLuggage([{ name: 'suitcase', at: [0, 1.1, 0], turn: 90, paint: 'brown' }, ...]);
//
// `at` is the middle of its foot, so a height puts it on a board or on another piece. `turn` 0 shows its front to +z, 90 to +x.
// `ties[i]` is where a label hangs from piece i, at its handle or knot, in the same space as `at`. LUGGAGE says what there is.
import * as THREE from 'three/webgpu';
import { Green } from '../green/green';
import { opener, type PropFacts, type PutProp } from './catalogue';
import binUrl from './luggage.bin?url';
import list from './luggage.json';
import pageUrl from './luggage.ktx2?url';

type V3 = readonly [number, number, number];
export type LuggageName = keyof typeof list.props;
const FACTS = list.props as unknown as Readonly<Record<LuggageName, PropFacts>>;
/** 'lies': low and flat, others may lie on it. 'stands': high, nothing on top. 'wide': longer than one place on the shelf */
export type Sort = 'lies' | 'stands' | 'wide';
const SORTS: Readonly<Record<LuggageName, Sort>> = {
  suitcase: 'lies', valise: 'lies', 'cane-case': 'lies', bundle: 'stands', kitbag: 'stands', sack: 'stands', satchel: 'stands', 'shoulder-bag': 'stands', parcels: 'stands',
  chest: 'wide', 'long-case': 'wide', 'pipa-case': 'wide', 'erhu-case': 'wide',
};
/** where the label is tied, in parts of its size: across from the middle, up from the foot, forward from the middle */
const TIES: Partial<Record<LuggageName, V3>> = { bundle: [0, .82, .2], kitbag: [.42, .5, .3], sack: [0, .8, .2], satchel: [0, .86, .3], 'shoulder-bag': [.2, .42, .5], parcels: [.1, .98, .3], 'pipa-case': [0, .55, .5], 'erhu-case': [0, .55, .5] };

export interface LuggageFacts { /** metres: wide, high, deep */ size: V3; sort: Sort; paints: readonly string[]; tie: V3 }
export const LUGGAGE = Object.fromEntries((Object.keys(FACTS) as LuggageName[]).map((name) => {
  const { size, paints } = FACTS[name], [w, h, d] = size as unknown as V3, [x, y, z] = TIES[name] ?? [.12, .55, .5]; return [name, { size: [w, h, d], sort: SORTS[name], paints, tie: [x * w, y * h, z * d] }];
})) as unknown as Readonly<Record<LuggageName, LuggageFacts>>;

const openLuggage = opener(FACTS, binUrl, pageUrl);
export interface LaidPiece extends Pick<PutProp, 'paint' | 'dirt'> { name: LuggageName; at: V3; /** degrees */ turn?: number }
export async function layLuggage(pieces: readonly LaidPiece[]): Promise<{ mesh: THREE.Mesh; ties: V3[]; triangles: number }> {
  const all = await openLuggage(), g = new Green(); let triangles = 0;
  const ties = pieces.map(({ name, at, turn = 0, ...o }): V3 => {
    g.at(at, turn, () => { triangles += all.put(g, name, o); }); const [x, y, z] = LUGGAGE[name].tie, a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [at[0] + x * c + z * s, at[1] + y, at[2] + z * c - x * s];
  });
  const mesh = all.mesh(g); mesh.name = 'luggage'; return { mesh, ties, triangles };
}
