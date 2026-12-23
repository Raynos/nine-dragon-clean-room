// What hangs on the shutter across the street's northern end while Kitchen Line's second half is shut: all who walk north look straight at it. The gate is the
// city's (src/zone/city/gates.ts); once that way is open, gate and paintings are gone.
import type * as THREE from 'three/webgpu';
import { openPosters, type PosterName } from '../../look/catalogue/posters';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/parts/shape';
import { CARDS } from '../../zone/city/district';
import { closed } from '../../zone/city/edge';
import { card } from './card';

const TO = 'kitchen-line-arm';
/** m to its left as one looks at it, up, and out from its middle: the steel stands 16 cm out, its frame 35 */
const HANGS: readonly (readonly [PosterName, number, number])[] = [['painting-rice', 1.9, 2.42], ['painting-carp', -4.3, 1.5], ['masks-column', 6.1, .5]];
export const isShut = (done: (mission: string) => boolean = () => false): boolean => closed(CARDS, done).some((w) => w.to === TO);
export async function paintings(): Promise<THREE.Mesh> {
  const { at, facing } = card.ways!.find((w) => w.to === TO)!, props = await openPosters(), g = new Green(), turn = facing + Math.PI;
  for (const [name, x, up] of HANGS) { const v: V3 = [at.x + Math.cos(turn) * x + Math.sin(turn) * .4, at.y + up, at.z - Math.sin(turn) * x + Math.cos(turn) * .4]; g.at(v, turn * 180 / Math.PI, () => { props.put(g, name); }); }
  const m = props.mesh(g); m.castShadow = false; m.receiveShadow = true; return m;
}
