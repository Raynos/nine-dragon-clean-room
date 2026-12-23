// The six lanterns on the ridge's kite posts. They burn, or they go out one after the other from the north end on, and stay out: `ridgeLamps` is the one switch.
// Their light is six lamps of the district (ridge-shapes.ts); what hangs there and glows is drawn here, for in a shape a glow can't change.
import * as THREE from 'three/webgpu';
import { POSTS } from './ridge';

/** s from one lantern to the next, and how long one takes */
const APART = .22, TAKES = .35;
let burning = true;
/** all of them on, or off */
export const ridgeLamps = (on: boolean): void => { burning = on; };
/** where a post's lantern hangs, and where its light is */
export const LANTERNS = POSTS.map((p) => ({ x: p.x + .7, y: p.top - .62, z: p.z }));
export interface Lights { group: THREE.Group; draw(dt: number): void; /** how much of its light a post's lamp has, 0 to 1 */ level(post: number): number; end(): void }
/** `on`: as he finds them */
export function lights(on: boolean): Lights {
  burning = on; const group = new THREE.Group(), shape = new THREE.CapsuleGeometry(.15, .14, 3, 10), k: number[] = LANTERNS.map(() => +on); group.name = 'the lanterns on the ridge'; let since = 0, was = on;
  const all = LANTERNS.map(({ x, y, z }) => { const m = new THREE.Mesh(shape, new THREE.MeshStandardNodeMaterial({ color: 0xd8874a, emissive: 0xff9a4a, emissiveIntensity: on ? 1.1 : 0, roughness: .8 })); m.position.set(x, y, z); group.add(m); return m; });
  return {
    group, level: (post) => k[post] ?? 1,
    draw(dt) { if (burning !== was) { was = burning; since = 0; } since += dt; all.forEach((m, i) => { const to = since > (LANTERNS.length - 1 - i) * APART ? +burning : k[i]!, by = dt / TAKES; k[i] = k[i]! + Math.max(-by, Math.min(by, to - k[i]!)); (m.material as THREE.MeshStandardNodeMaterial).emissiveIntensity = 1.1 * k[i]!; }); },
    end() { group.removeFromParent(); shape.dispose(); for (const m of all) (m.material as THREE.Material).dispose(); },
  };
}
