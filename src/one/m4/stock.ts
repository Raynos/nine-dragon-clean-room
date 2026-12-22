// What stands about in the theatre and in the flooded hall, from the art catalogue (src/look/catalogue/red-door.ts): the coats of the evening, the store behind
// the stage, the stools of the noodle bar. Only seen; what one can walk into is a box of the place's own. Without a page there is none of it.
import * as THREE from 'three/webgpu';
import type { Props } from '../../look/catalogue/catalogue';
import { openHomes, openTheatre, type HomesName, type TheatreName } from '../../look/catalogue/red-door';
import { Green } from '../../look/green/green';

type Put<K extends string> = (name: K, at: readonly [number, number, number], turn?: number, paint?: string, over?: boolean) => void;
const OVER = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
type Draws<K extends string> = (put: Put<K>, apart: (name: string, draw: (put: Put<K>) => void) => void) => void;
/** the name of the one coat that Kang takes off the rail */
export const TAKEN = 'the coat that is taken';
/** `draw` puts everything that stands still; what it draws under `apart` is a mesh of its own, by that name */
async function from<K extends string>(open: () => Promise<Props<K>>, draw: Draws<K>): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  try {
    const props = await open(), all: THREE.Object3D[] = [], into = (g: Green): Put<K> => (name, at, turn = 0, paint, over) => g.at([at[0], at[1], at[2]], turn, () => { props.put(g, name, paint ? { paint } : {}); }, over ? OVER : undefined);
    const still = new Green(); draw(into(still), (name, more) => { const g = new Green(); more(into(g)); const m = props.mesh(g); m.name = name; all.push(m); }); all.push(props.mesh(still)); return all;
  } catch (e) { console.warn('a place stands without its things:', e); return []; }
}
/** from the theatre's list, and from that of the flats and roofs */
export const stock = (draw: Draws<TheatreName>): Promise<THREE.Object3D[]> => from(openTheatre, draw);
export const household = (draw: Draws<HomesName>): Promise<THREE.Object3D[]> => from(openHomes, draw);
