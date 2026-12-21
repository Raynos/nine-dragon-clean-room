// The kit: named modules at true scale, placed by a transform and a seed, drawn as
// one InstancedMesh per part per chunk. The generator calls add() thousands of
// times; a chunk costs one draw per part it uses, however many instances.
// One-off pieces (a temple, a tower's core) go in by addGeo() and merge into one
// mesh per chunk.
import * as THREE from 'three/webgpu';
import { Geo, PackedGeo } from './geo';
import type { CoveredWalls } from './covered-walls';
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
  /** how many of them the flat stand-in keeps apart (it is one for all when this is not given) */
  lodVariants?: number;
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
  /** with `lod`: the stand-in is all this tier draws of a near thing, so its lamps and steam stay */
  keep?: boolean;
  /**
   * What hangs over a bay's wall and shades it (surface.ts): 1 the slab of a balcony over the storey, 2 the bay's
   * own awning, 3 the roof's edge. It rides in the whole part of the instance's seed: no attribute of its own.
   */
  shade?: 0 | 1 | 2 | 3;
}

interface Built { geo: THREE.BufferGeometry; mat: string; local: THREE.Matrix4 | null; data: [number, number, number, number]; small: boolean; tris: number }
interface Bucket { part: Built; m: number[]; seed: number[]; tint: number[]; data: number[]; /** set when it is packed (KitBatch) */ box?: THREE.Box3; visible?: boolean }

function staticAttribute(values: number[], width: number, compact: boolean): THREE.BufferAttribute {
  if (compact && values.length > width && values.every((value, i) => value === values[i % width])) {
    // A draw with no instancing still reads element zero of this attribute.
    return new THREE.InstancedBufferAttribute(new Float32Array(values.slice(0, width)), width);
  }
  return new THREE.BufferAttribute(new Float32Array(values), width);
}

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
  readonly nativeHalf?: typeof Float16Array;
  /** instances placed per module, for the budget print */
  readonly counts = new Map<string, number>();
  sinks: KitSinks = {};

  constructor(tier: LookTier, materials: Record<string, THREE.Material>, readonly backend: 'webgl' | 'webgpu' = 'webgl') {
    this.tier = tier;
    this.materials = materials;
    if (backend === 'webgpu' && typeof Float16Array === 'function') this.nativeHalf = Float16Array;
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

type PositionBinding = (positions: THREE.BufferAttribute, first: number) => void;

export class KitChunk {
  readonly buckets = new Map<Built, Bucket>();
  private statics = new Map<string, { geo: Geo | PackedGeo; seed: number[]; tint: number[]; small: boolean; veil: boolean; bind?: ((p:THREE.BufferAttribute)=>void)[] }>();
  triangles = 0;
  instances = 0;
  constructor(readonly kit: Kit) {}

  /** Place a module. `m` is its transform, `seed` (0..1) drives every variation. */
  add(name: string, m: THREE.Matrix4, seed = 0, o?: AddOpts): void {
    const def = this.kit.defs.get(name);
    if (!def) throw new Error(`look kit: no module "${name}"`);
    const nv = def.variants ?? 1;
    // far off, one variant stands for all: fewer parts, so fewer draws
    const picked = o?.variant ?? Math.min(nv - 1, Math.floor(((seed * 7.31) % 1) * nv));
    const variant = o?.lod ? (def.lodVariants ? picked % def.lodVariants : 0) : picked;
    const parts = this.kit._parts(name, !!o?.lod, variant);
    const t = o?.tint;
    this.kit.counts.set(name, (this.kit.counts.get(name) ?? 0) + 1);
    for (const p of parts) {
      let b = this.buckets.get(p);
      if (!b) { b = { part: p, m: [], seed: [], tint: [], data: [] }; this.buckets.set(p, b); }
      if (p.local) { _m.multiplyMatrices(m, p.local); for (let i = 0; i < 16; i++) b.m.push(_m.elements[i]); }
      else for (let i = 0; i < 16; i++) b.m.push(m.elements[i]);
      b.seed.push(o?.shade && p.mat === 'kit' ? seed - Math.floor(seed) + 2 * o.shade : seed);
      if (t) b.tint.push(t[0], t[1], t[2]); else b.tint.push(1, 1, 1);
      const d = o?.data ?? p.data;
      b.data.push(d[0], d[1], d[2], d[3]);
      this.triangles += p.tris;
      this.instances++;
    }
    const s = this.kit.sinks;
    const ls = o?.lampScale ?? 1;
    if (def.lamps && s.lamp && ls > 0 && (!o?.lod || o.keep)) for (const l of def.lamps) {
      _v.set(l.x, l.y, l.z).applyMatrix4(m);
      s.lamp({ ...l, x: _v.x, y: _v.y, z: _v.z, power: l.power * ls, flicker: l.flicker ? seed + 0.01 : 0 });
    }
    if (def.steam && s.steam && (!o?.lod || o.keep)) for (const e of def.steam) {
      _v.set(e[0], e[1], e[2]).applyMatrix4(m);
      s.steam(_v.x, _v.y, _v.z, e[3]);
    }
    if (def.anchors && s.anchor) for (const a of def.anchors) {
      _v.set(a[0], a[1], a[2]).applyMatrix4(m);
      s.anchor(_v.x, _v.y, _v.z, name);
    }
  }

  /**
   * Merge a one-off piece into the chunk's static mesh for its material. `small` leaves it out of mirrors and
   * shadows; 'veil' is a cloth roof, a mesh of its own (`userData.veil`) that throws no shadow of the usual kind:
   * the day lets part of the sun through it (day.ts).
   */
  addGeo(geo: Geo, m?: THREE.Matrix4, seed = 0, tint: [number, number, number] = [1, 1, 1], mat = 'kit', small: boolean | 'veil' = false, bind?: PositionBinding): void {
    const key = `${mat}:${small === 'veil' ? 2 : small ? 1 : 0}`;
    let s = this.statics.get(key);
    if (!s) {
      const packed = this.kit.tier.name === 'phone' && (this.kit.backend === 'webgl' || this.kit.nativeHalf);
      s = { geo: packed ? new PackedGeo() : new Geo(), seed: [], tint: [], small: small === true, veil: small === 'veil' };
      this.statics.set(key, s);
    }
    const n0 = s.geo.vertexCount;
    s.geo.add(geo, m);
    // A local moving part can keep its range in the shared draw. Resolve
    // after packing so a resize never leaves a stale position buffer.
    if (bind) (s.bind ??= []).push(p => bind(p,n0));
    const n = s.geo.vertexCount;
    s.seed.length = n;
    s.seed.fill(seed, n0);
    s.tint.length = n * 3;
    for (let i = n0 * 3; i < n * 3; i += 3) {
      s.tint[i] = tint[0]; s.tint[i + 1] = tint[1]; s.tint[i + 2] = tint[2];
    }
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

  /** Move the chunk's one-off geometry into a mesh per material. Drop the
   * source lists once the typed buffers exist. */
  buildStatics(): THREE.Group {
    const group = new THREE.Group();
    const compact = this.kit.tier.name === 'phone' && this.kit.backend === 'webgl';
    for (const [key, s] of this.statics) {
      const mat = key.split(':')[0];
      const geo = s.geo instanceof PackedGeo ? s.geo.build(this.kit.nativeHalf) : s.geo.build();
      if (s.bind) for (const bind of s.bind) bind(geo.getAttribute('position') as THREE.BufferAttribute);
      geo.setAttribute('aSeed', staticAttribute(s.seed, 1, compact));
      geo.setAttribute('aTint', staticAttribute(s.tint, 3, compact));
      const material = this.kit.materials[mat];
      if (!material) throw new Error(`look kit: no material "${mat}"`);
      const mesh = new THREE.Mesh(geo, material);
      mesh.matrixAutoUpdate = false;
      if (s.small) mesh.layers.set(LAYER_SMALL);
      mesh.receiveShadow = true;
      mesh.castShadow = !s.small && !s.veil;
      if (s.veil) mesh.userData.veil = true;
      mesh.name = `static:${mat}`;
      group.add(mesh);
    }
    this.statics.clear();
    return group;
  }
}

/**
 * A dressed bucket's lists as typed arrays, in place, and the box all of it stands in: nothing is added to a chunk
 * once it is shown. A bucket is shown many times over; packed once, it is copied and not converted a number at a time,
 * and a mesh's bounds are a few boxes put together and not every instance gone through again.
 */
function pack(b: Bucket): void {
  const o = b as unknown as Record<'m' | 'seed' | 'tint' | 'data', ArrayLike<number>>, m = new Float32Array(b.m), box = new THREE.Box3();
  const geo = b.part.geo;
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  const c = geo.boundingSphere!.center, r = geo.boundingSphere!.radius;
  for (let i = 0; i < m.length; i += 16) {
    // (the part's own sphere, moved and scaled by this instance)
    const x = m[i] * c.x + m[i + 4] * c.y + m[i + 8] * c.z + m[i + 12], y = m[i + 1] * c.x + m[i + 5] * c.y + m[i + 9] * c.z + m[i + 13], z = m[i + 2] * c.x + m[i + 6] * c.y + m[i + 10] * c.z + m[i + 14];
    const k = r * Math.sqrt(Math.max(m[i] * m[i] + m[i + 1] * m[i + 1] + m[i + 2] * m[i + 2], m[i + 4] * m[i + 4] + m[i + 5] * m[i + 5] + m[i + 6] * m[i + 6], m[i + 8] * m[i + 8] + m[i + 9] * m[i + 9] + m[i + 10] * m[i + 10]));
    if (x - k < box.min.x) box.min.x = x - k; if (y - k < box.min.y) box.min.y = y - k; if (z - k < box.min.z) box.min.z = z - k;
    if (x + k > box.max.x) box.max.x = x + k; if (y + k > box.max.y) box.max.y = y + k; if (z + k > box.max.z) box.max.z = z + k;
  }
  o.m = m; o.seed = new Float32Array(b.seed); o.tint = new Float32Array(b.tint); o.data = new Float32Array(b.data);
  b.box = box;
}

interface Cell extends Bucket { visible: boolean; seen: number }

// A district-wide batch may contain several hundred copies of the same intricate
// bracket. Group nearby copies once and stream just those cells the eye or sun sees.
function neighbours(b: Bucket, neighbourhoods: WeakMap<Bucket, Cell[]>, metres: number): Cell[] {
  const existing = neighbourhoods.get(b);
  if (existing) return existing;
  const bins = new Map<number, Cell>();
  for (let i = 0; i < b.seed.length; i++) {
    const x = Math.floor(b.m[i * 16 + 12] / metres), y = Math.floor(b.m[i * 16 + 13] / metres), z = Math.floor(b.m[i * 16 + 14] / metres);
    const key = x * 65536 + y * 256 + z;
    let c = bins.get(key);
    if (!c) bins.set(key, (c = { part: b.part, m: [], seed: [], tint: [], data: [], visible: false, seen: -Infinity }));
    for (let j = 0; j < 16; j++) c.m.push(b.m[i * 16 + j]);
    c.seed.push(b.seed[i]);
    for (let j = 0; j < 3; j++) c.tint.push(b.tint[i * 3 + j]);
    for (let j = 0; j < 4; j++) c.data.push(b.data[i * 4 + j]);
  }
  const cells = [...bins.values()];
  for (const c of cells) { pack(c); c.box!.expandByScalar(.4); }
  neighbourhoods.set(b, cells);
  return cells;
}

/**
 * The instanced half of a streamed city's chunks, kept between changes: one mesh a part for good, with room to
 * grow. When a cell comes or goes only the parts it uses are written again. Making every mesh anew held the frame
 * each time a street was dressed, since three.js sets up each new mesh, its buffers and its bindings at first draw.
 */
export class KitBatch {
  readonly group = new THREE.Group();
  private readonly neighbourhoods = new WeakMap<Bucket, Cell[]>();
  private readonly parts = new Map<Built, { mesh: THREE.InstancedMesh; room: number; from: Bucket[]; cells?: Cell[] }>();
  private readonly contents = new WeakMap<THREE.InstancedMesh, Bucket[]>();
  /** parts that are the same shape in the same material are one mesh: every pane of glass in the city is one draw */
  private readonly same = new Map<string, Built>();
  constructor(private readonly kit: Kit) {}

  /** show exactly these chunks; returns how many parts were written */
  set(chunks: readonly KitChunk[]): number {
    const all = new Map<Built, Bucket[]>();
    const one = (part: Built): Built => { const k = `${part.geo.id}|${part.mat}|${part.small ? 1 : 0}`; let c = this.same.get(k); if (!c) this.same.set(k, (c = part)); return c; };
    for (const c of chunks) for (const [part, b] of c.buckets) { const key = one(part), l = all.get(key); if (l) l.push(b); else all.set(key, [b]); }
    let wrote = 0;
    for (const [part, p] of this.parts) if (!all.has(part)) {
      this.contents.delete(p.mesh);
      p.from = []; p.cells = undefined; p.mesh.count = 0; p.mesh.visible = false;
    }
    for (const [part, list] of all) {
      let p = this.parts.get(part);
      // a chunk's buckets never change once it is dressed, so the same buckets mean the same parts
      if (p && p.from.length === list.length && list.every((b, i) => b === p!.from[i])) continue;
      wrote++;
      const n = list.reduce((a, b) => a + b.seed.length, 0);
      if (!p || p.room < n) {
        if (p) { this.group.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.dispose(); }
        p = { mesh: this.make(part, Math.ceil(n * 1.5) + 8), room: Math.ceil(n * 1.5) + 8, from: [] };
        this.parts.set(part, p);
        this.group.add(p.mesh);
      }
      p.cells = undefined;
      this.write(p.mesh, list);
      p.from = list;
    }
    return wrote;
  }

  /** The street's normal kit parts have no mirror layer. Glass and signs stay whole. */
  cull(eye: THREE.Frustum, sun: THREE.Frustum | null, now: number, walls?: CoveredWalls): void {
    // On a narrow phone even a handful of small fixtures in opposite streets
    // can span the frustum while none of the individual fixtures are in view.
    const phone = this.kit.tier.name === 'phone';
    for (const [part, p] of this.parts) {
      if (!p.from.length || part.mat !== 'kit' || (!phone && p.room * part.tris < 8500)) continue;
      let changed = !p.cells;
      const cells = p.cells ??= p.from.flatMap(b => neighbours(b, this.neighbourhoods, phone ? 5 : 10));
      for (const c of cells) {
        if ((eye.intersectsBox(c.box!) && !walls?.hidden(c.box!)) || (sun && p.mesh.castShadow && sun.intersectsBox(c.box!))) c.seen = now;
        const visible = now - c.seen < 220;
        if (visible !== c.visible) { c.visible = visible; changed = true; }
      }
      if (changed) this.write(p.mesh, cells);
    }
  }

  private write(mesh: THREE.InstancedMesh, list: Bucket[]): void {
    const g = mesh.geometry;
    const before = this.contents.get(mesh), shown: Bucket[] = [];
    let at = 0, firstChanged: number | undefined;
    const seed = g.getAttribute('aSeed') as THREE.InstancedBufferAttribute, tint = g.getAttribute('aTint') as THREE.InstancedBufferAttribute, data = g.getAttribute('aData') as THREE.InstancedBufferAttribute;
    const box = (mesh.boundingBox ??= new THREE.Box3()).makeEmpty();
    for (const b of list) {
      if (b.visible === false) continue;
      if (!b.box) pack(b);
      if (b !== before?.[shown.length]) firstChanged ??= at;
      if (firstChanged !== undefined) {
        seed.array.set(b.seed, at);
        tint.array.set(b.tint, at * 3);
        data.array.set(b.data, at * 4);
        mesh.instanceMatrix.array.set(b.m, at * 16);
      }
      shown.push(b);
      at += b.seed.length;
      box.union(b.box!);
    }
    this.contents.set(mesh, shown);
    if (!at) { mesh.count = 0; mesh.visible = false; return; }
    if (firstChanged !== undefined) for (const a of [seed, tint, data, mesh.instanceMatrix]) {
      // Several visibility updates can precede a render. Retain any earlier range still pending on the buffer.
      const start = Math.min(a.updateRanges[0]?.start ?? Infinity, firstChanged * a.itemSize);
      a.clearUpdateRanges();
      a.addUpdateRange(start, at * a.itemSize - start);
      a.needsUpdate = true;
    }
    mesh.count = at;
    mesh.visible = true;
    box.getBoundingSphere((mesh.boundingSphere ??= new THREE.Sphere()));
  }

  private make(part: Built, room: number): THREE.InstancedMesh {
    const geo = new THREE.BufferGeometry(), src = part.geo, material = this.kit.materials[part.mat];
    if (!material) throw new Error(`look kit: no material "${part.mat}"`);
    // share the vertex buffers, own the per-instance ones
    for (const key of Object.keys(src.attributes)) geo.setAttribute(key, src.attributes[key]);
    if (src.index) geo.setIndex(src.index);
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(room), 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3));
    geo.setAttribute('aData', new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4));
    const mesh = new THREE.InstancedMesh(geo, material, room);
    mesh.matrixAutoUpdate = false;
    if (part.small) mesh.layers.set(LAYER_SMALL);
    mesh.receiveShadow = true;
    mesh.castShadow = !part.small && this.kit.tier.name !== 'phone';
    mesh.name = `kit:${part.mat}`;
    return mesh;
  }
}
