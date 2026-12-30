// A sun's shadow map is drawn anew whenever he has gone some metres: some 350 things and three and a half million triangles on top of the picture they fall in, and the open
// city has two such suns (the districts' own, and the plain city's round them). Here a map waits a picture when another sun draws its own in this one, and what is too small or too
// far off to throw a shadow anybody sees is left out of it.
//
//   sun.shadow.shadowNode = new ShadeInTurns(sun);   before the first picture
//   inTurns(sun);                                    instead of sun.shadow.needsUpdate = true, when it may wait
//
// Until then the old map stands with its own matrix, and it is right: it only lies a few metres behind. Whoever sets needsUpdate alone gets it in the next picture, as before.
//
// Drawing a map in pieces, one a picture, was tried and lost (24 December 2026): each piece goes through the whole scene once more, 3 ms of the processor against 4.6 for all of it, and
// two laps of the Night Market were no quicker for it.
import * as THREE from 'three/webgpu';

/** of its distance: a thing whose ball is smaller than that throws no shadow. At 25 m that is a ball half a metre round the middle, eight dots of the map */
export const SMALL = 0.02;
/** m: a body farther off than this throws none */
export const BODY = 30;
const BALL = new THREE.Sphere(), SPOT = new THREE.Vector3();
/** Too small from there to throw a shadow. Whatever holds many things in one, or has no ball of its own, always throws one */
export function tooSmall(o: THREE.Object3D, at: THREE.Vector3): boolean {
  const { geometry: g, isBatchedMesh, isInstancedMesh, isSkinnedMesh } = o as THREE.Mesh & { isBatchedMesh?: boolean; isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
  if (isSkinnedMesh) return SPOT.setFromMatrixPosition(o.matrixWorld).distanceTo(at) > BODY;
  if (!g?.boundingSphere || g.boundingSphere.radius <= 0 || isBatchedMesh || isInstancedMesh || (g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) return false;
  BALL.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); return BALL.radius < BALL.center.distanceTo(at) * SMALL;
}

type Sun = THREE.DirectionalLight; type Draw = (object: THREE.Object3D, ...rest: unknown[]) => void; type SetDraw = Parameters<THREE.WebGPURenderer['setRenderObjectFunction']>[0];
interface Frame { renderer: THREE.WebGPURenderer; frameId: number }
const Base = THREE.ShadowNode as unknown as new (light: THREE.Light, shadow?: THREE.LightShadow | null) => THREE.Node & { renderShadow(frame: Frame): void; getShadowMaterial(): THREE.NodeMaterial };

const waits = new WeakSet<THREE.LightShadow>(); let busy = -1;
// The first encounter with a material can cost as much as a whole frame.
// The gate picks it after the previous picture. Keep that next picture
// clear of optional maps, even when both suns have been waiting.
const preparing = new WeakSet<object>();
export function shaderNext(renderer: THREE.WebGPURenderer): void { preparing.add(renderer); }

export function inTurns(sun: Sun): void { if (!sun.shadow.needsUpdate) waits.add(sun.shadow); sun.shadow.needsUpdate = true; }
/** in the next picture after all, though somebody has said it may wait */
export function atOnce(sun: Sun): void { waits.delete(sun.shadow); sun.shadow.needsUpdate = true; }

// A map can be the first use of a caster during play. The graphics driver
// compiles its shader beside the frame and omits that draw. A cached map
// then kept the gap for as long as he stood still. Wait for all the missing
// shaders of this camera together and give its sun one more turn.
const linking = new WeakMap<THREE.Camera, { sun: Sun; pending: Set<Promise<unknown>> }>();
export function castAfter(camera: THREE.Camera, done: Promise<unknown>): void {
  const map = linking.get(camera);
  if (!map || map.pending.has(done)) return;
  map.pending.add(done);
  const finish = (): void => {
    map.pending.delete(done);
    if (!map.pending.size) inTurns(map.sun);
  };
  void done.then(finish, finish);
}

export class ShadeInTurns extends Base {
  /** what the lens can't see and the sun can: shown while the map is drawn, and only then */ around: ((on: boolean) => void) | null = null;
  /** maps drawn so far, for whoever measures */ maps = 0;
  constructor(private readonly sun: Sun) {
    super(sun);
    linking.set(sun.shadow.camera, { sun, pending: new Set() });
  }
  override updateBefore(frame: THREE.NodeFrame): undefined {
    if (frame.renderer && preparing.delete(frame.renderer)) busy = frame.frameId;
    const { shadow } = this.sun; if (shadow.needsUpdate) { if (busy === frame.frameId && waits.has(shadow)) return; busy = frame.frameId; waits.delete(shadow); }
    super.updateBefore(frame);
  }
  override renderShadow(frame: Frame): void {
    const { renderer } = frame, was = renderer.getRenderObjectFunction() as unknown as Draw, eye = this.sun.target.getWorldPosition(new THREE.Vector3()); this.maps++;
    renderer.setRenderObjectFunction(((object, ...rest) => { if (!tooSmall(object, eye)) was(object, ...rest); }) as Draw as unknown as SetDraw); this.around?.(true);
    try { super.renderShadow(frame); } finally { this.around?.(false); renderer.setRenderObjectFunction(was as unknown as SetDraw); }
  }
}
