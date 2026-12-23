// Old canvas over the ring of counters in the hall. Its front ends at 14.1 m from the middle, on the counters' outer half: the fight's lens looks over the inner one.
import * as THREE from 'three/webgpu';
import { awning } from '../../look/parts/parts';
import type { Set4 } from '../../one/m4/build';
import { P } from '../../one/m4/paints';
import { round } from './where';

const RAD = Math.PI / 180;
/** Old canvas over seven of the ring's counters, no two at one height: counter, how wide, how high its back is, how far one side has sunk (degrees), and its cloth. The gaps leave the hanging fish to be seen */
const CLOTHS = [[1, 3.6, 3.05, 2, 0], [2, 2.8, 3.45, -3, 2], [4, 4.2, 3.2, 1.5, 1], [5, 3, 2.9, -2, 0], [8, 4.4, 3.35, -1.5, 2], [9, 3.2, 3, 3, 1], [11, 3.8, 3.3, 2, 0]] as const, CANVAS: readonly (readonly [number, number, number])[] = [[.41, .04, .057], [.017, .153, .185], [.68, .5, .256]];
export function cloths({ shape }: Set4): void {
  for (const [k, wide, high, sunk, hue] of CLOTHS) {
    const [x, z] = round(k * 30, 16.15), u = wide / 2 - .12, lean = Math.tan(sunk * RAD) * u; shape.at([x, 0, z], k * 30 + 180, () => {
      shape.at([0, high, 0], 0, () => awning(shape, { wide, out: 2, drop: .45, tint: CANVAS[hue]! }), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), sunk * RAD));
      for (const e of [-1, 1]) { shape.tube([[e * u, 0, 0], [e * u, high + e * lean, 0]], .035, P.iron, 5); shape.tube([[e * u, 1.25, 1.88], [e * u, high - .43 + e * lean, 1.88]], .025, P.iron, 5); }
    });
  }
}
