// Builds shaders before they are needed, in pieces, so that no frame waits for one: those of the whole scene behind the
// loading screen, or of one thing that comes into it later. What is built must be built for the picture it will be drawn
// in, and in the dressed city there are two: the one you see, and the wet ground's mirror.
import type * as THREE from 'three/webgpu';
import type { Look } from '../look/index';

/** three's PassNode, as far as this needs it */
export interface Pass { isPassNode?: boolean; scene: THREE.Scene; renderTarget: THREE.RenderTarget; _mrt?: unknown; compileAsync?(r: THREE.WebGPURenderer): Promise<void> }

/** one thing that is in the scene and not seen yet, for that picture. Only its gathering happens at once; the rest comes in slices */
async function one(r: THREE.WebGPURenderer, o: THREE.Object3D, p: { scene: THREE.Scene; camera: THREE.Camera; target: THREE.RenderTarget; mrt: unknown }): Promise<void> {
  const g = r as any, target = g.getRenderTarget(), mrt = g.getMRT(), seen = o.visible;
  g.setRenderTarget(p.target); g.setMRT(p.mrt ?? null);
  o.visible = true;
  const done = r.compileAsync(o, p.camera, p.scene);
  o.visible = seen;
  g.setRenderTarget(target); g.setMRT(mrt);
  await done;
}

/** is any of it on a layer that this camera sees? */
function seenBy(eye: THREE.Camera, o: THREE.Object3D): boolean { let any = false; o.traverse((x) => { any ||= (x as THREE.Mesh).isMesh === true && eye.layers.test(x.layers); }); return any; }

export async function warmLook(look: Look, r: THREE.WebGPURenderer, only?: THREE.Object3D): Promise<void> {
  const refl = look.ground.reflection as any, base = refl.reflector ?? refl._reflectorBaseNode, eye = base?.getVirtualCamera?.(look.camera), target = eye && base.getRenderTarget?.(eye);
  let pass: Pass | null = null;
  (look.post.pipeline.outputNode as any).traverse((n: Pass) => { if (n.isPassNode && n.scene === look.scene) pass = n; });
  try {
    if (target && only) { if (seenBy(eye, only)) await one(r, only, { scene: look.scene, camera: eye, target, mrt: null }); }
    else if (target) { r.setRenderTarget(target); await r.compileAsync(look.scene, eye); r.setRenderTarget(null); }
    if (pass && only) await one(r, only, { scene: look.scene, camera: look.camera, target: (pass as Pass).renderTarget, mrt: (pass as Pass)._mrt }); else await look.post.compile();
  } catch { r.setRenderTarget(null); /* built at the first draw instead */ }
}
