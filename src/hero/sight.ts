// Whoever is out of the picture is not drawn. Skin, clothes and heads hang on bones, so three cannot know from their corners where they
// are, and drew every part of everybody in every picture, behind the lens too: each of them costs the processor as much as a wall.
import * as THREE from 'three/webgpu';

/** m, for somebody of 1.75 m: round his hips there is room for a leap, a coat that flies and a pole held out */
export const ROOM = 2.6;
const drawn = (r: unknown): number => (r as THREE.WebGPURenderer).info.render.drawCalls;

/** From now on `mesh` is left out while `ball` (in its own space, moved by whoever moves the body) is out of the picture */
export function inSight(mesh: THREE.Mesh, ball: THREE.Sphere): void { (mesh as THREE.Mesh & { boundingSphere: THREE.Sphere }).boundingSphere = ball; mesh.frustumCulled = true; }

/** The same, but only once it has really been drawn: a part that is first drawn when it comes into sight comes late by as long as its shader takes.
 *  three passes over a mesh whose shader is still being made without a word, so only the count of what was drawn tells */
export function onceDrawn(mesh: THREE.Mesh, ball: THREE.Sphere): void {
  mesh.frustumCulled = false; let calls = Infinity, done = false;
  mesh.onBeforeRender = (r): void => { calls = drawn(r); };
  mesh.onAfterRender = (r, scene): void => { if (done || scene.overrideMaterial || drawn(r) <= calls) return; done = true; inSight(mesh, ball); };
}
