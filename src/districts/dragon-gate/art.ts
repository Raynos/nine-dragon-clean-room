// What stands on Dragon Gate Square out of the art catalogue: the tea house's front on the corner house's bare west wall, which one looks at from the
// start, and a small shrine against the temple's back, where few come by: before it lies one of the square's finds (finds.ts, 'temple').
import type * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { Green } from '../../look/green/green';
import { openFinds } from '../../look/catalogue/finds';
import { openFronts } from '../../look/catalogue/fronts';
import { openSquare } from '../../look/catalogue/square';
import { FLOOR, HOUSES, TEMPLE } from './plan';
import { STAND } from './work';

const [X, , Z0, Z1] = HOUSES.corner!, Z = (Z0 + Z1) / 2;
/** half as wide as it stands on the ground, how far out (m) */
const HALF = 2.2, OUT = .34, SHRINE = { x: -2.4, z: TEMPLE.z + TEMPLE.hall[1] + .54, hx: .72, hz: .5 } as const;
export const artStops = (): Solid[] => [{ tone: 'wall', x: X - OUT / 2, y: FLOOR + 1.5, z: Z, hx: OUT / 2, hy: 1.5, hz: HALF }, { tone: 'wall', x: SHRINE.x, y: FLOOR + 1.4, z: SHRINE.z, hx: SHRINE.hx, hy: 1.4, hz: SHRINE.hz }, { tone: 'wall', x: STAND.x, y: FLOOR + .85, z: STAND.z, hx: STAND.half, hy: .85, hz: STAND.half * .7 }];
export async function artThings(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  const one = async (put: () => Promise<THREE.Object3D>): Promise<THREE.Object3D[]> => { try { return [await put()]; } catch (e) { console.warn('the square stands without one of its catalogue things:', e); return []; } };
  return (await Promise.all([
    one(async () => { const props = await openFronts('teahouse-front'), g = new Green(); g.at([X - .01, FLOOR, Z], 270, () => { props.put(g, 'teahouse-front'); }); return props.mesh(g); }),
    one(async () => { const props = await openFinds('street-shrine'), g = new Green(); g.at([SHRINE.x, FLOOR, SHRINE.z], 0, () => { props.put(g, 'street-shrine'); }); return props.mesh(g); }),
    // (the stand with the playbills, where the work hangs out)
    one(async () => { const props = await openSquare('poster-stand-lit'), g = new Green(); g.at([STAND.x, FLOOR, STAND.z], STAND.turn, () => { props.put(g, 'poster-stand-lit'); }); return props.mesh(g); }),
  ])).flat();
}
