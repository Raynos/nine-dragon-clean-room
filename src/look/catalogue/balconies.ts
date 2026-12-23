// What hangs on the towers' walls, out of the art catalogue: a window with its cage balcony, a railing, washing,
// coolers, flower boxes, a tea umbrella. For whoever draws a
// hundred of them past a cable car: plain shapes and one page of pictures, no material and no light.
//
//   const { page, kinds } = await openBalconies();
//   kinds['cage-window'].near    // position, normal, uv, paint: up to about 12 m
//   kinds['cage-window'].flat    // the same in 60 to 440 triangles, with the shadows it throws on itself drawn in
//
// Each stands with the middle of the wall's line at the floor's height at the origin, +z out of the wall, metres. Colour: the page's
// colour times paint.xyz; paint.w, 0 to 1, is how much of a colour of its own a copy may put on top (concrete, cloth, tin).
import type * as THREE from 'three/webgpu';
import { opener, type PropFacts } from './catalogue';
import binUrl from './balconies.bin?url';
import list from './balconies.json';
import pageUrl from './balconies.ktx2?url';

export type BalconyName = keyof typeof list.props;
export const BALCONIES = list.props as unknown as Readonly<Record<BalconyName, PropFacts>>;
export const BALCONY_NAMES = Object.keys(BALCONIES) as BalconyName[];
export interface BalconyKind { near: THREE.BufferGeometry; flat: THREE.BufferGeometry; /** metres: wide, high, out from the wall */ size: readonly number[] }
export interface Balconies { page: THREE.Texture; kinds: Readonly<Record<BalconyName, BalconyKind>> }

const open = opener(BALCONIES, binUrl, pageUrl);
let laid: Promise<Balconies> | null = null;
export const openBalconies = (): Promise<Balconies> => laid ??= open().then((props) => ({
  page: props.picture,
  kinds: Object.fromEntries(BALCONY_NAMES.map((name) => [name, { near: props.geometry(name, 2), flat: props.geometry(name, 0), size: BALCONIES[name].size }])) as unknown as Record<BalconyName, BalconyKind>,
})).catch((e: Error) => { laid = null; throw e; });
