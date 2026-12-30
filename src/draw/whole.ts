// Many still pieces in one set of buffers, each with a place of its own for good: made for the city from afar (src/page/draw.ts), whose cells are all known beforehand.
// What it does that SharedMeshes (shared.ts) can't:
//   - pieces that lie side by side in the buffers and are seen together are one draw. So give them in an order that keeps neighbours together (`inOrder`)
//   - the page gives up its own copy once everything is on the graphics chip. A piece made anew goes straight there
//
//   const far = new Whole(material, rooms, 'the city, far');  scene.add(far.mesh);
//   far.add(id, geometry, [x, y, z]);  far.show(id, false);  far.remove(id);
//   far.tick(renderer);                                       // now and then: is it all there?
//
// All pieces must have the same attributes and an index. They stand where they are: none has a matrix.
import * as THREE from 'three/webgpu';
import { bounded } from './bounds';
import { Indexed } from './indexed';
import { empties } from './uploaded';

export interface Room { vertices: number; indices: number }
/** So many indices of pieces out of view are rather drawn along than two draws made of one */
const ALONG = 3000;
const view = new THREE.Frustum(), lens = new THREE.Matrix4(), NONE = new THREE.Matrix4();

/** cells ("i,j,k") so that those near each other in the city are mostly near each other in the list */
export function inOrder<T extends string>(ids: readonly T[]): T[] {
  const key = (id: string): number => { const at = id.split(',').map(Number); let k = 0; for (let bit = 7; bit >= 0; bit--) for (const v of at) k = k * 2 + (Math.floor(v / 2 ** bit) % 2); return k; };
  return ids.map((id) => [key(id), id] as const).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
}

interface Slot { on: boolean; /** nothing is left of it at the moment */ bare: boolean; start: number; room: number; ball: THREE.Sphere }
interface Info {
  vertexStart: number; reservedVertexCount: number; indexStart: number; reservedIndexCount: number;
  vertexCount: number; indexCount: number; count: number; boundingBox: THREE.Box3 | null; boundingSphere: THREE.Sphere | null;
}
interface Inside {
  _geometryInfo: Info[]; _mergedDrawStarts: Int32Array; _mergedDrawCounts: Int32Array; _mergedDrawInstanceCounts: Int32Array; _mergedDrawCount: number;
  _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _multiDrawBytesPerElement: number;
}

/** three's own, but for how it picks what is drawn (three 0.187: nodes/accessors/Batch.js calls it, WebGPUBackend.js reads what it leaves) */
export class Joined extends Indexed {
  /** as they lie in the buffers */ readonly slots: Slot[] = [];
  _updateDrawParameters(camera: THREE.Camera): void {
    const me = this as unknown as Inside, starts = me._mergedDrawStarts, counts = me._mergedDrawCounts; let n = 0, end = -1, skipped = 0;
    view.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    // One instance per slot, in the same order. Behind may have hidden
    // one for this camera only. Never merge the draws across such a gap.
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i]!;
      if (!s.on || s.bare || !this.getVisibleAt(i)) { end = -1; continue; }
      // A long parapet can wrap the camera in its sphere and still sit
      // entirely above the frame. The box is already in city coordinates.
      const box = me._geometryInfo[i]!.boundingBox;
      if (!view.intersectsSphere(s.ball) || (box && !view.intersectsBox(box))) {
        skipped += s.room;
        if (skipped > ALONG) end = -1;
        continue;
      }
      if (end >= 0) counts[n - 1] = s.start + s.room - starts[n - 1]! / 4; else { starts[n] = s.start * 4; counts[n] = s.room; me._mergedDrawInstanceCounts[n++] = 1; }
      end = s.start + s.room; skipped = 0;
    }
    me._multiDrawStarts.set(starts.subarray(0, n)); me._multiDrawCounts.set(counts.subarray(0, n)); me._mergedDrawCount = me._multiDrawCount = n; me._multiDrawBytesPerElement = 4;
  }
  /** how many draws the last picture took */ get draws(): number { return (this as unknown as Inside)._mergedDrawCount; }
}

interface Chip {
  backend: { isWebGPUBackend?: boolean; device?: { queue: { writeBuffer(to: unknown, at: number, from: THREE.TypedArray): void } }; get(a: object): { buffer?: unknown } };
  _attributes?: { has(a: object): boolean; get(a: object): { version?: number } } | null;
}
function packed(g: THREE.BufferGeometry): boolean {
  const p = g.attributes.position!;
  return p instanceof THREE.BufferAttribute && p.itemSize === 3 && p.array instanceof Float32Array;
}
/** three's own `translate` goes through a matrix, for the slopes as well, which a move does not change: 0.2 s for the city's 470 cells while he waits */
export function moves(g: THREE.BufferGeometry, [x, y, z]: readonly [number, number, number]): void {
  if (!packed(g)) { g.translate(x, y, z); return; }
  const p = g.attributes.position!;
  const a = p.array; for (let i = 0; i < a.length; i += 3) { a[i]! += x; a[i + 1]! += y; a[i + 2]! += z; } p.needsUpdate = true; g.boundingBox = null;
}
export class Whole {
  readonly mesh: Joined; private readonly rooms: ReadonlyMap<string, Room>; private readonly at = new Map<string, number>(); private chip: Chip | null = null;
  // For sorting, three wants a centre for the whole geometry and would
  // otherwise scan three million corners on first sight. Include the
  // padding at zero. Culling still uses each slot's exact current ball.
  private readonly extent = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3());
  /** `rooms`: the most each piece ever takes */
  constructor(material: THREE.Material, rooms: ReadonlyMap<string, Room>, name: string) {
    this.rooms = new Map([...rooms].filter(([, r]) => r.indices)); rooms = this.rooms;
    let vertices = 0, indices = 0; for (const r of rooms.values()) { vertices += r.vertices; indices += r.indices; }
    // (with fewer corners three takes indices of two bytes)
    // The first cell supplies the vertex layout. Until then a shader made
    // for this batch would have neither positions nor normals.
    this.mesh = new Joined(Math.max(1, rooms.size), Math.max(vertices, 65_540), Math.max(indices, 1), material); Object.assign(this.mesh, { name, visible: false, frustumCulled: false, sortObjects: false, matrixAutoUpdate: false });
  }
  has(id: string): boolean { return this.at.has(id); }
  /** The first time in the order the buffers shall have; later on into its own place. The geometry is moved and copied: nobody else may hold it */
  add(id: string, g: THREE.BufferGeometry, at: readonly [number, number, number]): void {
    const room = this.rooms.get(id), { mesh } = this, had = this.at.get(id), bare = !g.index!.count; if (!room) { if (bare) return; throw new Error(`no room for ${id}`); }
    if (g.attributes.position!.count > room.vertices || g.index!.count > room.indices) throw new Error(`${id} has outgrown its room`);
    // Behind can ask for the first box long after tick has let the lists
    // go. Give three the bounds with the piece, in its final position.
    if (bare) { g.boundingBox = new THREE.Box3(); g.boundingSphere = new THREE.Sphere(); }
    else {
      moves(g, at);
      if (packed(g) && !g.morphAttributes.position?.length) bounded(g);
      else { g.computeBoundingBox(); g.computeBoundingSphere(); }
    }
    this.extent.union(g.boundingBox!).getBoundingSphere(mesh.geometry.boundingSphere ??= new THREE.Sphere());
    const ball = g.boundingSphere!.clone();
    if (had === undefined) {
      if (this.chip) throw new Error(`${id} comes too late: nothing new goes in once the page's copy is gone`);
      const slot = mesh.addGeometry(g, room.vertices, room.indices); mesh.setMatrixAt(mesh.addInstance(slot), NONE); this.at.set(id, slot);
      mesh.slots[slot] = { on: true, bare, start: this.info(slot).indexStart, room: room.indices, ball };
      if (this.at.size === 1) mesh.visible = true;
      return;
    }
    if (this.chip) this.sends(this.chip, this.info(had), g); else mesh.setGeometryAt(had, g); Object.assign(mesh.slots[had]!, { on: true, bare, ball });
  }
  show(id: string, on: boolean): void { const slot = this.at.get(id); if (slot !== undefined) this.mesh.slots[slot]!.on = on; }
  /** its room stays its own */ remove(id: string): void { this.show(id, false); }
  /** True once the page's copy is gone. (Only on WebGPU, and only when every piece has been in: elsewhere there is no buffer to write into) */
  tick(renderer: unknown): boolean {
    if (this.chip) return true; const chip = renderer as Chip, on = chip._attributes, { geometry } = this.mesh; if (!on || !chip.backend.isWebGPUBackend || this.at.size < this.rooms.size || !geometry.index) return false;
    const all = [geometry.index, ...Object.values(geometry.attributes)] as THREE.BufferAttribute[]; if (!all.every((a) => on.has(a) && on.get(a).version === a.version && chip.backend.get(a).buffer)) return false;
    empties(geometry); this.chip = chip; return true;
  }
  get bytes(): number { let n = 0; for (const r of this.rooms.values()) n += r.vertices * 20 + r.indices * 4; return n; }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.dispose(); this.at.clear(); this.mesh.slots.length = 0; }

  private info(slot: number): Info { return (this.mesh as unknown as Inside)._geometryInfo[slot]!; }
  /** the piece alone, with nothing in what it leaves of its room */
  private sends({ backend }: Chip, i: Info, g: THREE.BufferGeometry): void {
    const { geometry } = this.mesh, to = (a: object, at: number, from: THREE.TypedArray): void => backend.device!.queue.writeBuffer(backend.get(a).buffer, at * from.BYTES_PER_ELEMENT, from);
    for (const [name, a] of Object.entries(geometry.attributes)) {
      const from = g.attributes[name]!.array as THREE.TypedArray, room = new (from.constructor as new (n: number) => THREE.TypedArray)(i.reservedVertexCount * a.itemSize); room.set(from); to(a, i.vertexStart * a.itemSize, room);
    }
    const index = new Uint32Array(i.reservedIndexCount).fill(i.vertexStart), from = g.index!; for (let k = 0; k < from.count; k++) index[k] = from.getX(k) + i.vertexStart; to(geometry.index!, i.indexStart, index);
    // As in setGeometryAt. A fresh box tells Behind that any verdict
    // on the former occupant of this room has expired.
    i.vertexCount = g.attributes.position!.count; i.count = i.indexCount = from.count;
    i.boundingBox = g.boundingBox!.clone(); i.boundingSphere = g.boundingSphere!.clone();
  }
}
