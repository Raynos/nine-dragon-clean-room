// What one sees through and has two sides, three draws twice: first its back, then its front, each with a shader of its own. Of the 152 shaders of the first
// place 23 were such second ones (23 December 2026), and every glow, wisp of steam and pane cost two draws. That order only matters for what hides itself, so for
// what writes into the depth. What doesn't (light in the air, smoke, marks) is drawn in one go here. Said once, before anything is drawn, for every material there will be.
import * as THREE from 'three/webgpu';

type Draws = (object: unknown, scene: unknown, camera: unknown, geometry: unknown, material: THREE.Material, ...rest: unknown[]) => void;
/** needs no second pass: seen through, both sides, and nothing in the depth */
export const flat = (m: THREE.Material): boolean => m.transparent && m.side === THREE.DoubleSide && !m.depthWrite;

export function onePass(renderer: object): void {
  const r = renderer as { renderObject: Draws }, was = r.renderObject;
  r.renderObject = function (object, scene, camera, geometry, material, ...rest) { if (!material.forceSinglePass && flat(material)) material.forceSinglePass = true; was.call(this, object, scene, camera, geometry, material, ...rest); };
}
