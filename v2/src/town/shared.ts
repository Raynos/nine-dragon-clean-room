// One set of shaders for the whole street. create() gives everybody their own materials, and each of those is a shader built
// from nothing, though all that differs is how old somebody is, how wet their skin gets and which sheet holds their cloth.
// Here the first body's materials are worn by all, and those few things are read from whoever is being drawn. Heads keep
// their own: the shapes of a face are part of its shader. Nothing of the look changes, and the hero kit knows nothing of it.
import type * as THREE from 'three/webgpu';
import type { Hero } from '../hero/hero';

/** what the shared shaders read from a mesh */
interface Mine { age: number; skinWet: number; sheet: THREE.Texture | null }
/** a node whose value can be asked for anew for every mesh drawn */
interface Asked { value: unknown; onObjectUpdate(f: (frame: { object: THREE.Object3D }) => unknown): unknown; traverse(f: (n: Asked) => void): void }
const of = (o: THREE.Object3D): Mine => o.userData.mine as Mine;

export class Shared {
  private readonly worn = new Map<string, THREE.Material>();
  get size(): number { return this.worn.size; }

  dress(h: Hero): void {
    const [skin] = h.uniforms, gpu = h.clothGPU, mine: Mine = { age: skin.age.value, skinWet: skin.skinWet.value, sheet: gpu?.tex ?? null };
    for (const o of h.meshes as THREE.Mesh[]) {
      // (how long a sheet is, is written into its shader)
      const key = o.name === 'skin' || o.name === 'gear' ? 'body' : o.name === 'eyeShade' ? 'shade' : o.name === 'cloth' && gpu ? `cloth ${gpu.cols} ${gpu.rows}` : null;
      if (!key) continue;
      o.userData.mine = mine;
      const had = this.worn.get(key);
      if (had) { o.material = had; continue; }
      const m = o.material as THREE.Material;
      this.worn.set(key, m);
      if (key === 'shade') continue;
      const own = (key === 'body' ? skin : h.uniforms[h.uniforms.length - 1]) as unknown as Record<'age' | 'skinWet', Asked>;
      own.age.onObjectUpdate(({ object }) => of(object).age);
      own.skinWet.onObjectUpdate(({ object }) => of(object).skinWet);
      for (const part of Object.values(m) as (Asked | null | undefined)[]) if (mine.sheet && (part as { isNode?: boolean } | null)?.isNode) part!.traverse((n) => { if (n.value === mine.sheet) n.onObjectUpdate(({ object }) => of(object).sheet); });
    }
  }
}
