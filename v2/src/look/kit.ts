// The kit: named modules at true scale, placed by a transform and a seed, drawn as
// one InstancedMesh per part per chunk. The generator calls add() thousands of
// times; a chunk costs one draw per part it uses, however many instances.
import * as THREE from 'three/webgpu';
import { Geo } from './geo';
import type { Tier } from './tier';

export interface Part {
  /** a Geo, or a ready BufferGeometry (glass and sign quads) */
  geo: Geo | THREE.BufferGeometry;
  /** material key: 'kit' unless said */
  mat?: string;
  /** placed relative to the module's origin */
  local?: THREE.Matrix4;
  /** per-part instance data (x, y, z, w), e.g. a window's width and height */
  data?: [number, number, number, number];
  /** too small to matter in the wet ground's reflection */
  small?: boolean;
}

export interface ModuleDef {
  /** full detail */
  full: (tier: Tier) => Part[];
  /** flat stand-in for far walls; falls back to full */
  lod?: (tier: Tier) => Part[];
  /** one line for the docs */
  about?: string;
  /** nominal size in metres: width, height, depth */
  size?: [number, number, number];
}

export interface AddOpts {
  tint?: [number, number, number];
  lod?: boolean;
  data?: [number, number, number, number];
}

interface Built { geo: THREE.BufferGeometry; mat: string; local: THREE.Matrix4 | null; data: [number, number, number, number]; small: boolean; tris: number }
interface Bucket { part: Built; m: number[]; seed: number[]; tint: number[]; data: number[] }

/** Layer 0 draws everywhere; layer 1 is skipped by the reflection camera. */
export const LAYER_SMALL = 1;

const _m = new THREE.Matrix4();

export class Kit {
  readonly defs = new Map<string, ModuleDef>();
  private built = new Map<string, Built[]>();
  readonly materials: Record<string, THREE.Material>;
  readonly tier: Tier;
  /** instances placed per module, for the budget print */
  readonly counts = new Map<string, number>();

  constructor(tier: Tier, materials: Record<string, THREE.Material>) {
    this.tier = tier;
    this.materials = materials;
  }

  define(name: string, def: ModuleDef): void {
    this.defs.set(name, def);
  }

  has(name: string): boolean { return this.defs.has(name); }

  /** Triangles of one instance of a module. */
  tris(name: string, lod = false): number {
    return this.parts(name, lod).reduce((a, p) => a + p.tris, 0);
  }

  private parts(name: string, lod: boolean): Built[] {
    const def = this.defs.get(name);
    if (!def) throw new Error(`look kit: no module "${name}"`);
    const key = lod && def.lod ? `${name}#lod` : name;
    let b = this.built.get(key);
    if (!b) {
      const raw = (lod && def.lod ? def.lod : def.full)(this.tier);
      b = raw.map(p => {
        const geo = p.geo instanceof Geo ? p.geo.build() : p.geo;
        const tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
        return { geo, mat: p.mat ?? 'kit', local: p.local ?? null, data: p.data ?? [0, 0, 0, 0], small: !!p.small, tris };
      });
      this.built.set(key, b);
    }
    return b;
  }

  /** Start a chunk: a group of instanced meshes built together (a streaming cell, or a scene). */
  chunk(): KitChunk { return new KitChunk(this); }

  /** @internal */
  _parts(name: string, lod: boolean): Built[] { return this.parts(name, lod); }
}

export class KitChunk {
  private buckets = new Map<Built, Bucket>();
  triangles = 0;
  instances = 0;
  constructor(private kit: Kit) {}

  /** Place a module. `m` is its transform, `seed` (0..1) drives every variation. */
  add(name: string, m: THREE.Matrix4, seed = 0, o?: AddOpts): void {
    const parts = this.kit._parts(name, !!o?.lod);
    const t = o?.tint;
    this.kit.counts.set(name, (this.kit.counts.get(name) ?? 0) + 1);
    for (const p of parts) {
      let b = this.buckets.get(p);
      if (!b) { b = { part: p, m: [], seed: [], tint: [], data: [] }; this.buckets.set(p, b); }
      if (p.local) { _m.multiplyMatrices(m, p.local); for (let i = 0; i < 16; i++) b.m.push(_m.elements[i]); }
      else for (let i = 0; i < 16; i++) b.m.push(m.elements[i]);
      b.seed.push(seed);
      if (t) b.tint.push(t[0], t[1], t[2]); else b.tint.push(1, 1, 1);
      const d = o?.data ?? p.data;
      b.data.push(d[0], d[1], d[2], d[3]);
      this.triangles += p.tris;
      this.instances++;
    }
  }

  /** Build the chunk's meshes. One draw per part used. */
  build(): THREE.Group {
    const group = new THREE.Group();
    for (const b of this.buckets.values()) {
      const n = b.seed.length;
      const src = b.part.geo;
      // share the vertex buffers, own the per-instance ones
      const geo = new THREE.BufferGeometry();
      for (const k of Object.keys(src.attributes)) geo.setAttribute(k, src.attributes[k]);
      if (src.index) geo.setIndex(src.index);
      geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(b.seed), 1));
      geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(b.tint), 3));
      geo.setAttribute('aData', new THREE.InstancedBufferAttribute(new Float32Array(b.data), 4));
      const material = this.kit.materials[b.part.mat];
      if (!material) throw new Error(`look kit: no material "${b.part.mat}"`);
      const mesh = new THREE.InstancedMesh(geo, material, n);
      mesh.instanceMatrix.array.set(b.m);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.computeBoundingBox();
      mesh.matrixAutoUpdate = false;
      if (b.part.small) mesh.layers.set(LAYER_SMALL);
      mesh.name = `kit:${b.part.mat}`;
      group.add(mesh);
    }
    return group;
  }
}
