// Many small pieces that come and go round him, drawn in ONE draw. SharedMeshes (shared.ts) costs a call for each of its pieces and leaves out what is behind the lens: right for tiles of
// ten thousand triangles, too dear for forty of five hundred.
//
//   const m = new OneMesh(material, { vertices: 120_000, indices: 180_000, name: 'steps' });   scene.add(m.mesh);
//   m.put('a', geometry);   m.put('a', another);   m.drop('a');   m.dispose();
//
// A piece is written behind the last one, and only its own bytes are sent. A piece that goes leaves its corners there and its triangles as nothing. When the end is reached all that
// stands is moved together once: then the whole is sent, in one picture. `put` says false when there is no room even so, and changes nothing.
import * as THREE from 'three/webgpu';

interface Piece { g: THREE.BufferGeometry; vertices: number; from: number; count: number }
/* (none of its buffers is `DynamicDrawUsage`: three's WebGPU renderer sends such a one again in EVERY picture, whole, changed or not. With room for 60,000 corners that was 1.1 ms a picture for 38 lamps that
 *  stand still, 25 December 2026. `needsUpdate` with a range is all it takes) */
export class OneMesh {
  readonly mesh: THREE.Mesh; private readonly pieces = new Map<string, Piece>(); private readonly g = new THREE.BufferGeometry(); private vertices = 0; private indices = 0; private readonly index: THREE.BufferAttribute;
  /** how often all was moved together: for whoever measures */ moved = 0;
  constructor(material: THREE.Material, private readonly room: { vertices: number; indices: number; name: string }) {
    this.index = new THREE.BufferAttribute(new Uint32Array(room.indices), 1); this.g.setIndex(this.index); this.g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(this.g, material); this.mesh.name = room.name; this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
  }
  get triangles(): number { let n = 0; for (const p of this.pieces.values()) n += p.count / 3; return n; }
  has(id: string): boolean { return this.pieces.has(id); }
  put(id: string, g: THREE.BufferGeometry): boolean {
    const vertices = g.attributes.position!.count, count = g.index!.count; let held = 0, all = 0; for (const [k, p] of this.pieces) if (k !== id) { held += p.vertices; all += p.count; }
    if (held + vertices > this.room.vertices || all + count > this.room.indices) return false;
    if (!this.g.attributes.position) for (const [name, a] of Object.entries(g.attributes)) { const own = new THREE.BufferAttribute(new (a.array.constructor as new (n: number) => THREE.TypedArray)(this.room.vertices * a.itemSize), a.itemSize, a.normalized); this.g.setAttribute(name, own); }
    this.drop(id); if (this.vertices + vertices > this.room.vertices || this.indices + count > this.room.indices) this.together();
    this.writes(id, g); this.shows(); return true;
  }
  drop(id: string): void {
    const p = this.pieces.get(id); if (!p) return; this.pieces.delete(id);
    if (p.from + p.count === this.indices) this.indices = p.from; else { (this.index.array as Uint32Array).fill(0, p.from, p.from + p.count); this.sends(this.index, p.from, p.count); } this.shows();
  }
  dispose(): void { this.pieces.clear(); this.g.dispose(); this.mesh.removeFromParent(); }
  private shows(): void { this.g.setDrawRange(0, this.indices); this.mesh.visible = this.pieces.size > 0; }
  private sends(a: THREE.BufferAttribute, from: number, count: number): void { a.addUpdateRange(from, count); a.needsUpdate = true; }
  private writes(id: string, g: THREE.BufferGeometry): void {
    const vertices = g.attributes.position!.count, from = this.indices, base = this.vertices, its = g.index!.array, out = this.index.array as Uint32Array;
    for (const [name, a] of Object.entries(g.attributes)) { const own = this.g.attributes[name] as THREE.BufferAttribute | undefined; if (!own) throw new Error(`${id}: ${name} is in no piece before it`); own.array.set(a.array, base * a.itemSize); this.sends(own, base * a.itemSize, vertices * a.itemSize); }
    for (let i = 0; i < its.length; i++) out[from + i] = its[i]! + base; this.sends(this.index, from, its.length);
    this.pieces.set(id, { g, vertices, from, count: its.length }); this.vertices += vertices; this.indices += its.length;
  }
  private together(): void {
    const all = [...this.pieces]; this.pieces.clear(); this.vertices = 0; this.indices = 0; this.moved++;
    for (const a of [this.index, ...Object.values(this.g.attributes) as THREE.BufferAttribute[]]) a.clearUpdateRanges();
    for (const [id, p] of all) this.writes(id, p.g);
  }
}
