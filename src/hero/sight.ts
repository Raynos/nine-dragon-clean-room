// Whoever is out of the picture is not drawn. Skin, clothes and heads hang on bones, so three cannot know from their corners where they
// are, and drew every part of everybody in every picture, behind the lens too: each of them costs the processor as much as a wall.
import * as THREE from 'three/webgpu';

/** m, for somebody of 1.75 m: round his hips there is room for a leap, a coat that flies and a pole held out */
export const ROOM = 2.6;

/** the lens the player looks through; null: whoever draws a body has a lens of his own, and it moves in every picture */
let lens: THREE.PerspectiveCamera | null = null;
export function looksThrough(camera: THREE.PerspectiveCamera | null): void { lens = camera; }
/** a second lens films for a screen (src/screens/channel.ts, 12 pictures a second): whoever is far off or out of the player's picture may be large on it */
let films = -1e9;
export function filmed(): void { films = performance.now(); }
const /** m, through a lens of 60 degrees: past it he moves in every second picture. `NEAR`: his shadow can still fall into the picture */ FAR = 36, NEAR = 18, WIDE = Math.tan(Math.PI / 6), AT = new THREE.Vector3(), VIEW = new THREE.Frustum(), M = new THREE.Matrix4(), BALL = new THREE.Sphere();
/** In every how many pictures his bones, face and cloth have to move. His place moves in all of them. From 36 m he is some 40 pixels high; out of the picture there is only
 *  his shadow, and whoever comes back into it has moved no more than an eighth of a second before */
export function seldomMoved(at: { x: number; y: number; z: number }, frame?: THREE.Matrix4): 1 | 2 | 8 {
  if (!lens) return 1;
  // An actor in a moving car or a story interior stands in that place's
  // metres. Both the lens and its frustum are in city metres.
  BALL.center.set(at.x, at.y + 0.9, at.z);
  if (frame) BALL.center.applyMatrix4(frame);
  const away = AT.setFromMatrixPosition(lens.matrixWorld).distanceTo(BALL.center); if (away < 6) return 1;
  BALL.radius = ROOM; VIEW.setFromProjectionMatrix(M.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse), lens.coordinateSystem); if (!VIEW.intersectsSphere(BALL)) return away < NEAR || performance.now() - films < 1000 ? 2 : 8;
  const as = away * Math.tan(lens.fov * Math.PI / 360) / lens.zoom / WIDE; return as < FAR ? 1 : 2;
}
/** 0 to 1: how far the player's lens looks down on him from close by. Whoever flies and looks down has his own open umbrella between him and the city */
export function seenFromAbove(at: { x: number; y: number; z: number }): number {
  if (!lens) return 0; AT.setFromMatrixPosition(lens.matrixWorld); const up = AT.y - at.y - 1.6, away = Math.hypot(AT.x - at.x, up, AT.z - at.z);
  return away > 14 || up <= 0 ? 0 : Math.min(1, Math.max(0, (up / away - 0.35) / 0.35));
}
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
