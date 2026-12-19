// The kit: named modules at true scale, placed by a transform and a seed, drawn as
// one InstancedMesh per part per chunk. The generator calls add() thousands of
// times; a chunk costs one draw per part it uses, however many instances.
// One-off pieces (a temple, a tower's core) go in by addGeo() and merge into one
// mesh per chunk.
import * as THREE from 'three/webgpu';
import { Geo } from './geo';
import type { Lamp } from './lamps';
import type { LookTier } from './tier';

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
  /** one line for the docs */
  about: string;
  /** nominal size in metres: width, height, depth */
  size: [number, number, number];
  /** full detail; `variant` is 0..variants-1 */
  full: (tier: LookTier, variant: number) => Part[];
  /** flat stand-in for far walls; falls back to full */
  lod?: (tier: LookTier, variant: number) => Part[];
  /** how many geometry variants; the seed picks one */
  variants?: number;
  /** lamps the module carries, in its own space; baked and pooled when placed */
  lamps?: Omit<Lamp, never>[];
  /** grapple anchor points, in its own space, for the engine to read */
  anchors?: [number, number, number][];
  /** steam sources: x, y, z, size */
  steam?: [number, number, number, number][];
}

export interface AddOpts {
  tint?: [number, number, number];
  lod?: boolean;
  data?: [number, number, number, number];
  /** force a geometry variant instead of taking it from the seed */
  variant?: number;
  /** scale the module's lamps (0 = switched off) */
  lampScale?: number;
}

interface Built { geo: THREE.BufferGeometry; mat: string; local: THREE.Matrix4 | null; data: [number, number, number, number]; small: boolean; tris: number }
interface Bucket { part: Built; m: number[]; seed: number[]; tint: number[]; data: number[] }

/** Layer 0 draws everywhere; layer 1 is skipped by the reflection camera. */
export const LAYER_SMALL = 1;

const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();

export interface KitSinks {
  lamp?: (l: Lamp) => void;
  steam?: (x: number, y: number, z: number, size: number) => void;
  anchor?: (x: number, y: number, z: number, module: string) => void;
}

export class Kit {
  readonly defs = new Map<string, ModuleDef>();
  private built = new Map<string, Built[]>();
  readonly materials: Record<string, THREE.Material>;
  readonly tier: LookTier;
  /** instances placed per module, for the budget print */
  readonly counts = new Map<string, number>();
  sinks: KitSinks = {};

  constructor(tier: LookTier, materials: Record<string, THREE.Material>) {
    this.tier = tier;
    this.materials = materials;
  }

  define(name: string, def: ModuleDef): void {
    this.defs.set(name, def);
  }

  has(name: string): boolean { return this.defs.has(name); }

  /** Triangles of one instance of a module. */
  tris(name: string, lod = false, variant = 0): number {
    return this._parts(name, lod, variant).reduce((a, p) => a + p.tris, 0);
  }

  /** @internal */
  _parts(name: string, lod: boolean, variant: number): Built[] {
    const def = this.defs.get(name);
    if (!def) throw new Error(`look kit: no module "${name}"`);
    const useLod = lod && !!def.lod;
    const key = `${name}#${variant}${useLod ? '#lod' : ''}`;
    let b = this.built.get(key);
    if (!b) {
      const raw = (useLod ? def.lod! : def.full)(this.tier, variant);
      b = raw.map(p => {
        const geo = p.geo instanceof Geo ? p.geo.build() : p.geo;
        const tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
        return { geo, mat: p.mat ?? 'kit', local: p.local ?? null, data: p.data ?? [0, 0, 0, 0], small: !!p.small, tris };
      });
      this.built.set(key, b);
    }
    return b;
  }

  /** Start a chunk: a group of meshes built together (a streaming cell, or a scene). */
  chunk(): KitChunk { return new KitChunk(this); }
}

export class KitChunk {
  private buckets = new Map<Built, Bucket>();
  private statics = new Map<string, { geo: Geo; seed: number[]; tint: number[]; small: boolean }>();
  triangles = 0;
  instances = 0;
  constructor(readonly kit: Kit) {}

  /** Place a module. `m` is its transform, `seed` (0..1) drives every variation. */
  add(name: string, m: THREE.Matrix4, seed = 0, o?: AddOpts): void {
    const def = this.kit.defs.get(name);
    if (!def) throw new Error(`look kit: no module "${name}"`);
    const nv = def.variants ?? 1;
    // far off, one variant stands for all: fewer parts, so fewer draws
    const variant = o?.lod ? 0 : o?.variant ?? Math.min(nv - 1, Math.floor(((seed * 7.31) % 1) * nv));
    const parts = this.kit._parts(name, !!o?.lod, variant);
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
    const s = this.kit.sinks;
    const ls = o?.lampScale ?? 1;
    if (def.lamps && s.lamp && ls > 0 && !o?.lod) for (const l of def.lamps) {
      _v.set(l.x, l.y, l.z).applyMatrix4(m);
      s.lamp({ ...l, x: _v.x, y: _v.y, z: _v.z, power: l.power * ls, flicker: l.flicker ? seed + 0.01 : 0 });
    }
    if (def.steam && s.steam && !o?.lod) for (const e of def.steam) {
      _v.set(e[0], e[1], e[2]).applyMatrix4(m);
      s.steam(_v.x, _v.y, _v.z, e[3]);
    }
    if (def.anchors && s.anchor) for (const a of def.anchors) {
      _v.set(a[0], a[1], a[2]).applyMatrix4(m);
      s.anchor(_v.x, _v.y, _v.z, name);
    }
  }

  /** Merge a one-off piece into the chunk's static mesh for its material. */
  addGeo(geo: Geo, m?: THREE.Matrix4, seed = 0, tint: [number, number, number] = [1, 1, 1], mat = 'kit', small = false): void {
    const key = `${mat}:${small ? 1 : 0}`;
    let s = this.statics.get(key);
    if (!s) { s = { geo: new Geo(), seed: [], tint: [], small }; this.statics.set(key, s); }
    const n0 = s.geo.vertexCount;
    s.geo.add(geo, m);
    for (let i = n0; i < s.geo.vertexCount; i++) { s.seed.push(seed); s.tint.push(tint[0], tint[1], tint[2]); }
    this.triangles += geo.triangleCount;
  }

  /** Build the chunk's meshes. One draw per part used, plus one per static material. */
  build(): THREE.Group {
    const group = KitChunk.instanced([this]);
    for (const m of [...this.buildStatics().children]) group.add(m);
    return group;
  }

  /**
   * The instanced half of many chunks as one group: one draw per part however many chunks use it. A streamed
   * city keeps a chunk per cell and calls this again when a cell comes or goes.
   */
  static instanced(chunks: readonly KitChunk[]): THREE.Group {
    const group = new THREE.Group();
    if (!chunks.length) return group;
    const kit = chunks[0].kit, all = new Map<Built, Bucket[]>();
    for (const c of chunks) for (const [part, b] of c.buckets) { const l = all.get(part); if (l) l.push(b); else all.set(part, [b]); }
    for (const [part, list] of all) {
      const n = list.reduce((a, b) => a + b.seed.length, 0), src = part.geo;
      const seed = new Float32Array(n), tint = new Float32Array(n * 3), data = new Float32Array(n * 4), mats = new Float32Array(n * 16);
      let at = 0;
      for (const b of list) { seed.set(b.seed, at); tint.set(b.tint, at * 3); data.set(b.data, at * 4); mats.set(b.m, at * 16); at += b.seed.length; }
      // share the vertex buffers, own the per-instance ones
      const geo = new THREE.BufferGeometry();
      for (const key of Object.keys(src.attributes)) geo.setAttribute(key, src.attributes[key]);
      if (src.index) geo.setIndex(src.index);
      geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
      geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
      geo.setAttribute('aData', new THREE.InstancedBufferAttribute(data, 4));
      const material = kit.materials[part.mat];
      if (!material) throw new Error(`look kit: no material "${part.mat}"`);
      const mesh = new THREE.InstancedMesh(geo, material, n);
      mesh.instanceMatrix.array.set(mats);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.computeBoundingBox();
      mesh.matrixAutoUpdate = false;
      if (part.small) mesh.layers.set(LAYER_SMALL);
      mesh.receiveShadow = true;
      mesh.castShadow = !part.small && kit.tier.name !== 'phone';
      mesh.name = `kit:${part.mat}`;
      group.add(mesh);
    }
    return group;
  }

  /** The chunk's one-off geometry, a mesh per material: built once, owned by the chunk. */
  buildStatics(): THREE.Group {
    const group = new THREE.Group();
    for (const [key, s] of this.statics) {
      const mat = key.split(':')[0];
      const geo = s.geo.build();
      geo.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(s.seed), 1));
      geo.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(s.tint), 3));
      const material = this.kit.materials[mat];
      if (!material) throw new Error(`look kit: no material "${mat}"`);
      const mesh = new THREE.Mesh(geo, material);
      mesh.matrixAutoUpdate = false;
      if (s.small) mesh.layers.set(LAYER_SMALL);
      mesh.receiveShadow = true;
      mesh.castShadow = !s.small;
      mesh.name = `static:${mat}`;
      group.add(mesh);
    }
    return group;
  }
}
