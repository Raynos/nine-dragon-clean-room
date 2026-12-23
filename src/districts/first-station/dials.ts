// Somewhere else in the city: the wall of dials that Foreman Wu watches (mission 5's hall has it too). It is a closet of its own in the rock east of the supper hall, that nobody
// gets into and the lens sees for three seconds, when the station's light comes back (mission 12).
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Set4 } from '../../look/hall/build';
import type { Paint } from '../../look/hall/paints';
import { SCALE, signs } from '../../look/hall/station-signs';
import { FLOOR as F } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), all = [[0, 0], [-0.75, 0], [0.75, 0], [-1.5, 0], [-0.4, 0.68], [0.4, 0.68], [-1.15, 0.68], [-0.4, -0.68], [0.4, -0.68], [-1.15, -0.68]] as const;
/** The wall looks to +x: the polished dial's middle and its radius, and where he stands who watches it */
export const DIAL = { x: -46, y: F + 1.52, z: -30.2, r: 0.27, wu: V(-45.32, F, -33.4) } as const;
export function closet(s: Set4): void {
  const DARK: Paint = { scan: 'metal-sheet', tint: [0.14, 0.17, 0.16], wet: 0.3, grime: 0.7 }, BRASS: Paint = { scan: 'plain', tint: [0.6, 0.44, 0.16], metal: 1, wet: 0.5 }, OLD: Paint = { ...BRASS, tint: [0.2, 0.15, 0.08], metal: 0.6, wet: 0.1 }, { shape } = s, { x, y, z, r } = DIAL;
  for (const [a, b, y0, y1, c, d] of [[x - 0.5, x, F, F + 3.2, z - 6, z + 3], [x + 3.4, x + 3.8, F, F + 3.2, z - 6, z + 3], [x - 0.5, x + 3.8, F, F + 3.2, z - 6.3, z - 6], [x - 0.5, x + 3.8, F, F + 3.2, z + 3, z + 3.3], [x - 0.5, x + 3.8, F - 0.2, F, z - 6, z + 3], [x - 0.5, x + 3.8, F + 3.2, F + 3.4, z - 6, z + 3]] as const) s.box(a, b, y0, y1, c, d, DARK);
  shape.lamp({ at: [x + 1.1, F + 2.7, z + 0.7], colour: [1, 0.72, 0.4], power: 9, reach: 5, kind: 'lamp' }); shape.lamp({ at: [x + 1.9, F + 2.6, z - 4], colour: [1, 0.72, 0.4], power: 5, reach: 4, kind: 'lamp' });
  for (const [i, [dz, dy]] of all.entries()) shape.tube([[x - 0.01, y + dy, z + dz], [x + 0.05, y + dy, z + dz]], r, i ? OLD : BRASS, 28, true);
}
/** its faces and needles */
export function dials(): THREE.Object3D {
  const { x, y, z, r } = DIAL, g = new THREE.Group();
  g.add(signs('dial', all.map(([dz, dy]) => ({ at: [x + 0.062, y + dy, z + dz] as const, yaw: Math.PI / 2, k: 2 * r })))); const black = new THREE.MeshStandardNodeMaterial({ color: 0x0b0a09, roughness: 0.6 });
  for (const [i, [dz, dy]] of all.entries()) { const n = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.013, r * 0.95).translate(0, 0, -r * 0.3), black); n.add(m); n.position.set(x + 0.08, y + dy, z + dz); n.rotation.x = needleAt(i ? 0.3 + 0.045 * i : 0); if (!i) n.name = NEEDLE; g.add(n); } return g;
}
const NEEDLE = 'the needle';
/** how far it is turned, 0 at nothing and 1 at ten: from the scale's own angle, in a dial that looks to +x (its right hand is -z) */
const needleAt = (k: number): number => SCALE.nothing + (SCALE.full - SCALE.nothing) * k;
/** the polished dial's needle, 0 to 1 */
export const needle = (game: Game, k: number): void => { const n = game.scene.getObjectByName(NEEDLE); if (n) n.rotation.x = needleAt(k); };

