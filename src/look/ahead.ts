// Shaders written before they are needed: whatever comes into a place in the middle of play (a body, somebody of a story, what a film's lens will see) is handed
// over first. three.js writes them a slice at a time if it is asked beforehand, and all in one picture if not (Zhen's first in C2: 1.4 s).
//
// It works for the target that is set when it is called, and between two slices it sets that one again: the page's pictures would then go into the pass and not
// on to the screen, and all is black. So after every slice the page's own target is put back.
//
// Both the missions' places (pages/one/stage.ts) and the big city (src/zone/city/open.ts) make with it. Until 23 December 2026 the city had an empty one in its
// place, and everybody who made something beforehand there made nothing.
import * as THREE from 'three/webgpu';
import { Workshop, type Line } from './workshop';

export interface Ahead {
  /** what it is made of, hidden or not */ makes(o: THREE.Object3D): Promise<void>;
  /** the whole place, before its first picture: only what shows */ prepares(): Promise<void>;
  readonly shop: Workshop;
}
interface Pass { renderTarget: THREE.RenderTarget; options: { samples?: number }; setSize(w: number, h: number): void; getMRT(): unknown }
/** `pass`: what the place is drawn into; `drawn`: how many of its pictures there were */
export function aheadOf(screen: Line & { readonly renderer: unknown }, scene: THREE.Scene, camera: THREE.Camera, pass: () => unknown, drawn: () => number): Ahead {
  const shop = new Workshop(screen);
  const made = (o: THREE.Object3D, whole: boolean): Promise<void> => shop.does(async () => {
    const r = screen.renderer as THREE.WebGPURenderer & { _finishPreCompile?(): void }, slice = r._finishPreCompile, p = pass() as Pass | null; /* (what it needs is that this place has been drawn once: then the pass has its target. Not that the light is `ready`: its grids are written again and again, and for the first seconds of every place nothing was made beforehand at all) */ if (!slice || !p || (!drawn() && !whole)) return;
    /* (never drawn: the pass gets the target its first drawing would give it, as three's own PassNode.setup and updateBefore do) */ if (!drawn()) { const rt = p.renderTarget, size = r.getDrawingBufferSize(new THREE.Vector2()); rt.samples = p.options.samples ?? r.samples; rt.texture.type = r.getOutputBufferType(); p.setSize(size.x, size.y); }
    const target = r.getRenderTarget(), mrt = r.getMRT(), was = new Map<THREE.Object3D, [boolean, boolean]>(), back = (): void => { r.setRenderTarget(target); r.setMRT(mrt as never); };
    o.traverse((x) => { was.set(x, [x.visible, x.frustumCulled]); if (!whole) x.visible = true; x.frustumCulled = false; const g = (x as THREE.Mesh).geometry; if (g && !g.boundingSphere) g.computeBoundingSphere(); });
    r._finishPreCompile = function () { slice.call(this); back(); };
    try {
      let done: Promise<unknown>; try { r.setRenderTarget(p.renderTarget); r.setMRT(p.getMRT() as never); done = r.compileAsync(o, camera, scene); } finally { back(); for (const [x, [seen, culled]] of was) { x.visible = seen; x.frustumCulled = culled; } }
      await done;
    } finally { r._finishPreCompile = slice; back(); }
  });
  return { makes: (o) => made(o, false), prepares: () => made(scene, true), shop };
}
