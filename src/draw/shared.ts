// Many meshes with one material, kept in one set of buffers (row B9b). The processor then sets the material and the buffers
// once, and each piece costs it one short call instead of a whole draw. A piece still counts as a draw, is left out by
// itself when it is out of view, and may move.
//
//   const walls = new SharedMeshes(material, { shadow: true });
//   scene.add(walls.group);
//   walls.add(id, geometry, matrix);  walls.move(id, matrix);  walls.remove(id);
//
// All pieces must have the same attributes and an index. The geometry is copied: the caller may drop it at once.
// Never read `normal` as four numbers in the material: in shared buffers three.js gives 1 for the fourth. It knows an
// attribute only by its name, and meets its own three-number normal first. Give the fourth number an attribute of its own.
//
// Pieces come and go all the time. THREE.BatchedMesh leaves a hole where one was, and closing holes sends every buffer
// again. So a hole is kept, and given to the next piece that fits in it. When none fits and the buffers are full, another
// set of buffers is opened, and never a big copy made in the middle of a frame.
import * as THREE from 'three/webgpu';
import { Indexed } from './indexed';
import { WallTiles } from './wall-tiles';
import { oneBuild } from './one-build';

export interface SharedOptions {
  /** how much one set of buffers holds. A piece larger than this gets a set of its own */
  vertices?: number; indices?: number; pieces?: number;
  /** Who knows what is still to come says how large the next set has to be, and then nothing is left empty: each piece gets exactly its room, for none comes into
   *  another's place. Without it, a set has room for `vertices` and `indices` however little is put into it */
  opens?(): { vertices: number; indices: number };
  /** what its sets are called, where its material has no name or wears more than this */ name?: string;
  /** throws and receives shadows */
  shadow?: boolean;
  /** near pieces first: saves the graphics chip work, costs the processor some */
  sort?: boolean;
  /** Tighter bounds for the long, flat pieces of scanned districts. */
  walls?: boolean;
}
interface Hole { geometry: number; vertices: number; indices: number }
interface Set { mesh: THREE.BatchedMesh; holes: Hole[]; live: number; /** where its pieces' own corners lie */ box: THREE.Box3 }
interface Piece { set: Set; geometry: number; instance: number; vertices: number; indices: number; shown: boolean; empty: boolean }

// Three issues a draw for every visible range in the batch, even when
// the occlusion or distance cut left no triangles. Keep the range's
// state separate from requests to hide the piece for a particular pass.
function rangeChanged(p: Piece, count: number): void {
  const empty = count === 0;
  if (p.empty === empty) return;
  p.empty = empty;
  p.set.mesh.setVisibleAt(p.instance, p.shown && !empty);
}

// The sun can ask for a shadow after the camera has encoded a floor, but
// before WebGPU submits its commands. Both passes used the last upload to
// the batch's draw-to-instance table. In M6 slot 2 then placed the landing
// at piece 2 instead of 89. Give the shadow its own small ID table on first
// use. Geometry, transforms and colours are identical in both views.
function separateShadow(mesh: THREE.BatchedMesh): void {
  const table = mesh as unknown as { _indirectTexture: THREE.DataTexture };
  const { onBeforeShadow, onAfterShadow, onBeforeRender, dispose } = mesh;
  let sun: THREE.DataTexture | undefined, eye: THREE.DataTexture | undefined, from = -1;
  const restore = (): void => {
    if (eye) table._indirectTexture = eye;
    eye = undefined;
    from = -1;
  };
  mesh.onBeforeShadow = function (...args) {
    onBeforeShadow.call(this, ...args);
    if (!(args[0] as unknown as { isWebGPURenderer?: boolean }).isWebGPURenderer) return;
    restore();
    eye = table._indirectTexture;
    from = args[2].id;
    const { width, height } = eye.image;
    table._indirectTexture = sun ??= new THREE.DataTexture(
      new Uint32Array(width * height), width, height, THREE.RedIntegerFormat, THREE.UnsignedIntType);
  };
  mesh.onAfterShadow = function (...args) {
    restore();
    onAfterShadow.call(this, ...args);
  };
  mesh.onBeforeRender = function (...args) {
    // A failed shadow pass can leave before its onAfterShadow.
    if (eye && args[2].id !== from) restore();
    onBeforeRender.call(this, ...args);
  };
  mesh.dispose = function () {
    restore();
    sun?.dispose();
    sun = undefined;
    dispose.call(this);
  };
}

/** room is given out in steps of a quarter, so that a hole fits more than the one piece that left it */
export function roomFor(count: number): number {
  let room = 64;
  while (room < count) room = Math.ceil((room * 1.25) / 4) * 4;
  return room;
}

const PIECE = new THREE.Box3();
/** the ball round all pieces so far, out of the balls they bring */
function reaches(ball: THREE.Sphere, box: THREE.Box3, piece: THREE.Sphere): void { if (piece.radius < 0) return; box.union(piece.getBoundingBox(PIECE)).getBoundingSphere(ball); }

export class SharedMeshes {
  readonly group = new THREE.Group();
  private readonly sets: Set[] = [];
  private readonly pieces = new Map<string, Piece>();
  private readonly most: { vertices: number; indices: number; pieces: number };

  constructor(readonly material: THREE.Material, private readonly o: SharedOptions = {}) {
    oneBuild();
    this.most = { vertices: o.vertices ?? 262_144, indices: o.indices ?? 393_216, pieces: o.pieces ?? 512 };
    this.group.name = `Shared • ${o.name ?? (material.name || 'no name')}`;
    this.group.matrixAutoUpdate = false;
  }

  has(id: string): boolean { return this.pieces.has(id); }

  add(id: string, geometry: THREE.BufferGeometry, matrix: THREE.Matrix4): void {
    this.remove(id);
    if (!geometry.index) throw new Error(`${id}: a shared mesh needs an index`);
    for (const [name, a] of Object.entries(geometry.attributes)) {
      // (WebGPU pads such data, and then sends the whole buffer again for every piece that comes in)
      if ((a.itemSize * (a.array as Float32Array).BYTES_PER_ELEMENT) % 4) throw new Error(`${id}: ${name} must be a whole number of 4 bytes a corner`);
    }
    const room0 = this.o.opens ? (n: number): number => n : roomFor, vertices = room0(geometry.attributes.position.count), indices = room0(geometry.index.count);
    // (three works a missing one out through the shared buffers, far more slowly)
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    let set: Set | undefined, slot = -1, room = { vertices, indices };
    for (const s of this.sets) {
      if (s.live >= s.mesh.maxInstanceCount) continue;
      const hole = this.bestHole(s, vertices, indices);
      if (hole) { set = s; slot = hole.geometry; room = hole; s.holes.splice(s.holes.indexOf(hole), 1); break; }
    }
    if (!set) {
      set = this.sets.find((s) => s.live < s.mesh.maxInstanceCount && s.mesh.unusedVertexCount >= vertices && s.mesh.unusedIndexCount >= indices) ?? this.open(vertices, indices);
      slot = set.mesh.addGeometry(geometry, vertices, indices);
    } else set.mesh.setGeometryAt(slot, geometry);
    reaches(set.mesh.geometry.boundingSphere!, set.box, geometry.boundingSphere!);
    const instance = set.mesh.addInstance(slot);
    set.mesh.setMatrixAt(instance, matrix);
    set.live++; set.mesh.visible = true;
    const piece = { set, geometry: slot, instance, vertices: room.vertices, indices: room.indices, shown: true, empty: false };
    rangeChanged(piece, geometry.index.count);
    this.pieces.set(id, piece);
  }

  move(id: string, matrix: THREE.Matrix4): void { const p = this.need(id); p.set.mesh.setMatrixAt(p.instance, matrix); }
  show(id: string, shown: boolean): void { const p = this.need(id); p.shown = shown; p.set.mesh.setVisibleAt(p.instance, shown && !p.empty); }

  /** the piece `id` takes the place and the name of `as`, and is drawn: it was put in ahead, unseen */
  become(id: string, as: string): void { const p = this.need(id); this.remove(as); this.pieces.delete(id); this.pieces.set(as, p); this.show(as, true); }

  /** Pieces whose box passes are not drawn until what this gives back is called */
  without(passes: (box: THREE.Box3) => boolean): () => void {
    const box = new THREE.Box3(), m = new THREE.Matrix4(), gone: string[] = [];
    for (const [id, p] of this.pieces) { const { mesh } = p.set; if (!mesh.getVisibleAt(p.instance) || !mesh.getBoundingBoxAt(p.geometry, box)) continue; mesh.getMatrixAt(p.instance, m); if (passes(box.applyMatrix4(m))) { this.show(id, false); gone.push(id); } }
    return () => { for (const id of gone) if (this.has(id)) this.show(id, true); };
  }

  /** Draws only a part of its triangles, by the numbers of its own index (src/look/far/hand-over.ts `range`) */
  part(id: string, start: number, count: number): void {
    const p = this.need(id), all = (p.set.mesh as unknown as { _geometryInfo: { indexStart: number; indexCount: number; start: number; count: number }[] })._geometryInfo[p.geometry]!;
    all.start = all.indexStart + start; all.count = Math.max(0, Math.min(count, all.indexCount - start));
    rangeChanged(p, all.count);
  }

  /** Draws only these stretches of its triangles, from and how many numbers of `all`, the index it came with: they are packed one behind the other, so what is left out costs nothing */
  only(id: string, all: ArrayLike<number>, stretches: readonly (readonly [from: number, count: number])[]): void {
    const p = this.need(id), index = p.set.mesh.geometry.index!, to = index.array as Uint32Array, its = (p.set.mesh as unknown as { _geometryInfo: { vertexStart: number; indexStart: number; start: number; count: number }[] })._geometryInfo[p.geometry]!;
    let at = its.indexStart; const { vertexStart: v } = its; for (const [from, count] of stretches) for (let i = from, end = from + count; i < end; i++) to[at++] = all[i]! + v;
    its.start = its.indexStart; its.count = at - its.indexStart; if (its.count) { index.addUpdateRange(its.indexStart, its.count); index.needsUpdate = true; }
    rangeChanged(p, its.count);
  }

  remove(id: string): void {
    const p = this.pieces.get(id); if (!p) return;
    p.set.mesh.deleteInstance(p.instance);
    p.set.holes.push({ geometry: p.geometry, vertices: p.vertices, indices: p.indices });
    p.set.live--; p.set.mesh.visible = p.set.live > 0;
    this.pieces.delete(id);
  }

  /** Nothing comes in any more: its buffers, for whoever gives the page's own copy up (uploaded.ts). Pieces may still move, hide and go. (three works a piece's box out of its corners when it is first asked for, so that is done here) */
  full(): THREE.BufferGeometry[] { const box = new THREE.Box3(); for (const p of this.pieces.values()) p.set.mesh.getBoundingBoxAt(p.geometry, box); return this.sets.map((s) => s.mesh.geometry); }

  dispose(): void { for (const s of this.sets) s.mesh.dispose(); this.sets.length = 0; this.pieces.clear(); this.group.clear(); }

  /** how full it is: sets of buffers, pieces, holes waiting for one, and the bytes held */
  get stats(): { sets: number; pieces: number; holes: number; bytes: number } {
    const bytes = (g: THREE.BufferGeometry) => Object.values(g.attributes).reduce((n, a) => n + (a.array as Float32Array).byteLength, g.index?.array.byteLength ?? 0);
    return { sets: this.sets.length, pieces: this.pieces.size, holes: this.sets.reduce((n, s) => n + s.holes.length, 0), bytes: this.sets.reduce((n, s) => n + bytes(s.mesh.geometry), 0) };
  }

  private need(id: string): Piece { const p = this.pieces.get(id); if (!p) throw new Error(`no shared mesh called ${id}`); return p; }
  /** the smallest hole it fits in, and never one over twice its size: a small piece must not eat a large hole */
  private bestHole(s: Set, vertices: number, indices: number): Hole | undefined {
    let best: Hole | undefined;
    for (const h of s.holes) if (h.vertices >= vertices && h.indices >= indices && h.vertices <= vertices * 2 && h.indices <= indices * 2 && (!best || h.vertices + h.indices < best.vertices + best.indices)) best = h;
    return best;
  }
  private open(vertices: number, indices: number): Set {
    const { o } = this, most = { ...this.most, ...o.opens?.() };
    const Batch = o.walls ? WallTiles : Indexed;
    const mesh = new Batch(most.pieces, Math.max(most.vertices, vertices), Math.max(most.indices, indices), this.material);
    mesh.name = `${this.group.name} ${this.sets.length + 1}`;
    mesh.castShadow = mesh.receiveShadow = o.shadow ?? false;
    if (mesh.castShadow) separateShadow(mesh);
    // the pieces are tested against the view one by one, so the whole is not
    mesh.sortObjects = o.sort ?? false; mesh.perObjectFrustumCulled = true; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    // (three asks for the middle of the buffers to put its draws in order. Without this it went through every corner of a district for it, in the picture that first showed him: 28 to 112 ms
    // for the Night Market's 1.39 million, 560 ms for all that he met in his first 25 s there (24 December 2026))
    mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
    const set: Set = { mesh, holes: [], live: 0, box: new THREE.Box3() };
    this.sets.push(set); this.group.add(mesh);
    return set;
  }
}
