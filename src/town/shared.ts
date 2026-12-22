// One set of shaders for the whole street, however many people it has. create() gives everybody their own materials, and each
// of those is a shader built from nothing, though all that differs is how old somebody is, how wet their skin gets, their
// painted face and which sheet holds their cloth. Here the first body's materials are worn by all, and those few things are
// read from whoever is being drawn. A head's face shapes would be part of its shader too, so they are put into its points
// here instead (Shapes). Nothing of the look changes, and the hero kit knows nothing of it.
import * as THREE from 'three/webgpu';
import { Geo } from '../hero/geo';
import type { HeadBuild, HeadMarks } from '../hero/head';
import type { Made } from './tailor';
import type { Hero } from '../hero/hero';
import { givesWay } from './clearing';
import type { LookId } from './looks';
import { tailorLight, threads } from './stitching';

// Restore the methods lost in the worker transfer. Keep the generator behind the worker fallback.
export function headOf({ head }: Made): HeadBuild {
  const { geo, shade, morphs, normals, marks, verts } = head;
  return {
    geo: Object.assign(new Geo(), geo),
    shade: shade && Object.assign(new Geo(), shade),
    morphs, morphNormals: normals ?? null, marks: marks as HeadMarks, verts,
  };
}

/** what the shared shaders read from a mesh */
interface Mine { threads: THREE.Vector4; age: number; skinWet: number; normalRow: number; sheet: THREE.Texture | null; face: THREE.Texture | null }
/** a node whose value can be asked for anew for every mesh drawn */
interface Asked { value: unknown; isNode?: boolean; onObjectUpdate(f: (frame: { object: THREE.Object3D }) => unknown): unknown; traverse(f: (n: Asked) => void): void }
const of = (o: THREE.Object3D): Mine => o.userData.mine as Mine;

export class Shared {
  private readonly worn = new Map<string, THREE.Material>();
  get size(): number { return this.worn.size; }
  /** how wet everybody's clothes and skin are, 0 to 1 */
  wet(k: number): void { if (k === this.soaked) return; this.soaked = k; for (const u of this.soaks) u.value = k; }
  private soaked = 0;
  private readonly soaks: { value: number }[] = [];

  /** `face`: the texture create() was given */
  dress(h: Hero, face: THREE.Texture, look: LookId | null = null): void {
    const gpu = h.clothGPU, sheet = gpu?.tex ?? null, fibre = threads(look);
    for (const o of h.meshes as THREE.Mesh[]) {
      const key = o.name === 'skin' || o.name === 'gear' ? 'body' : o.name === 'head' ? 'head' : o.name === 'eyeShade' ? 'shade' : o.name === 'cloth' && gpu ? 'cloth' : null;
      if (!key) continue;
      // (create() makes them in this order: the body's, the head's, the cloth's)
      const u = h.uniforms[key === 'body' || key === 'shade' ? 0 : key === 'head' ? 1 : h.uniforms.length - 1];
      o.userData.mine = { threads: fibre, age: u.age.value, skinWet: u.skinWet.value, normalRow: gpu?.rows ?? 0, sheet, face } satisfies Mine;
      const had = this.worn.get(key);
      if (had) { o.material = had; continue; }
      const m = o.material as THREE.Material;
      if (key === 'body' || key === 'cloth') tailorLight(m);
      // (a walk through the material does not find those that say where the cloth was)
      if (key === 'cloth' && gpu) for (const n of gpu.reads as Asked[]) n.onObjectUpdate(({ object }) => of(object).sheet);
      if (key === 'cloth' && gpu) gpu.normalRow.onObjectUpdate(({ object }) => object ? of(object).normalRow : gpu.rows);
      this.worn.set(key, givesWay(m, 'body'));
      if (key === 'shade') continue;
      this.soaks.push(u.wet as unknown as { value: number }); u.wet.value = this.soaked;
      const own = u as unknown as Record<'age' | 'skinWet', Asked>;
      own.age.onObjectUpdate(({ object }) => of(object).age);
      own.skinWet.onObjectUpdate(({ object }) => of(object).skinWet);
      for (const part of Object.values(m) as (Asked | null | undefined)[]) if (part?.isNode) part.traverse((n) => {
        if (sheet && n.value === sheet) n.onObjectUpdate(({ object }) => of(object).sheet);
        if (n.value === face) n.onObjectUpdate(({ object }) => of(object).face);
      });
    }
  }
}

/** A smile turns the light on the cheek and the lip. Store the affected
 * vertices sparsely for both positions and, on the leads, normals. */
class Deltas {
  private readonly rest: Float32Array;
  private readonly moves: { i: Uint32Array; d: Float32Array }[];
  constructor(private readonly at: THREE.BufferAttribute, all: THREE.BufferAttribute[]) {
    at.setUsage(THREE.DynamicDrawUsage);
    this.rest = (at.array as Float32Array).slice();
    this.moves = all.map((m) => {
      const a = m.array as Float32Array, i: number[] = [], d: number[] = [];
      for (let k = 0; k < a.length; k += 3) if (Math.abs(a[k]) + Math.abs(a[k + 1]) + Math.abs(a[k + 2]) > 1e-6) { i.push(k); d.push(a[k], a[k + 1], a[k + 2]); }
      return { i: new Uint32Array(i), d: new Float32Array(d) };
    });
  }
  apply(weights: Float32Array): void {
    const p = this.at.array as Float32Array;
    p.set(this.rest);
    this.moves.forEach(({ i, d }, k) => {
      const v = weights[k];
      if (Math.abs(v) > 1e-3) for (let n = 0; n < i.length; n++) { p[i[n]] += d[n * 3] * v; p[i[n] + 1] += d[n * 3 + 1] * v; p[i[n] + 2] += d[n * 3 + 2] * v; }
    });
    this.at.needsUpdate = true;
  }
}

export class Shapes {
  private readonly positions: Deltas;
  private readonly normals?: Deltas;
  private readonly was: Float32Array;
  constructor(private readonly head: THREE.SkinnedMesh) {
    const g = head.geometry, all = (g.morphAttributes.position ?? []) as THREE.BufferAttribute[];
    this.positions = new Deltas(g.attributes.position as THREE.BufferAttribute, all);
    if (g.morphAttributes.normal?.length) this.normals = new Deltas(g.attributes.normal as THREE.BufferAttribute, g.morphAttributes.normal as THREE.BufferAttribute[]);
    this.was = new Float32Array(all.length);
    // (who animates the face still writes here: hero.ts)
    const weights = head.morphTargetInfluences;
    g.morphAttributes = {};
    head.morphTargetInfluences = weights ?? all.map(() => 0);
  }
  /** true if the face has moved */
  apply(): boolean {
    const w = this.head.morphTargetInfluences!, { was } = this;
    let most = 0;
    for (let k = 0; k < was.length; k++) most = Math.max(most, Math.abs(w[k] - was[k]));
    if (most < 0.006) return false;
    was.set(w);
    this.positions.apply(was);
    this.normals?.apply(was);
    return true;
  }
}
