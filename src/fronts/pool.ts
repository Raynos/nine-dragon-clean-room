// Many small meshes of one material as ONE draw. They come and go while he walks: each gets a stretch of the corners and a stretch of the triangles, and only that is sent to the graphics chip. What is free is triangles without a size.
// (src/draw/shared.ts counts a draw for each of its pieces: it is for pieces that lie far apart. These here all lie round the eye.)
import * as THREE from 'three/webgpu';

/** where a piece lies: corners and numbers, from and how many */
export interface Piece { readonly v: number; readonly vn: number; readonly i: number; readonly n: number; /** its triangles, as numbers of the pool */ readonly all: Uint32Array }
/** what is free of a row of places, joined again as it comes back */
class Free {
  private gaps: [number, number][]; constructor(size: number) { this.gaps = [[0, size]]; }
  take(n: number): number { const k = this.gaps.findIndex((g) => g[1] >= n); if (k < 0) return -1; const g = this.gaps[k]!, at = g[0]; g[0] += n; g[1] -= n; if (!g[1]) this.gaps.splice(k, 1); return at; }
  give(at: number, n: number): void { if (!n) return; let k = this.gaps.findIndex((g) => g[0] > at); if (k < 0) k = this.gaps.length; this.gaps.splice(k, 0, [at, n]); for (const j of [k, k - 1]) { const a = this.gaps[j], b = this.gaps[j + 1]; if (a && b && a[0] + a[1] === b[0]) { a[1] += b[1]; this.gaps.splice(j + 1, 1); } } }
  /** the first place after which nothing is taken */ end(size: number): number { const g = this.gaps.at(-1); return g && g[0] + g[1] === size ? g[0] : size; }
}
export class Pool {
  readonly mesh: THREE.Mesh; private vs: Free; private is: Free; private vertices: number; private numbers: number; private readonly pieces = new Set<Piece>(); /** triangles that are in */ triangles = 0;
  constructor(material: THREE.Material, name: string, vertices: number, triangles: number) { this.vertices = vertices; this.numbers = triangles * 3; this.vs = new Free(vertices); this.is = new Free(this.numbers); this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material); this.mesh.name = name; this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.receiveShadow = true; this.mesh.visible = false; }
  // (never THREE.DynamicDrawUsage: three sends such a buffer whole in every picture, and that took 8 ms)
  /** null: it is full (and says so): then the larger tile simply stays */
  add(g: THREE.BufferGeometry): Piece | null {
    const own = this.mesh.geometry, vn = g.attributes['position']!.count, n = g.index!.count;
    if (!own.index) { for (const [name, a] of Object.entries(g.attributes)) { const q = new THREE.BufferAttribute(new (a.array.constructor as Float32ArrayConstructor)(this.vertices * a.itemSize), a.itemSize, a.normalized); own.setAttribute(name, q); } const i = new THREE.BufferAttribute(new Uint32Array(this.numbers), 1); own.setIndex(i); own.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity); }
    const v = this.vs.take(vn); if (v < 0) { this.full(); return null; } const at = this.is.take(n); if (at < 0) { this.vs.give(v, vn); this.full(); return null; }
    for (const [name, a] of Object.entries(own.attributes)) { const from = g.attributes[name]; if (!from) throw new Error(`${this.mesh.name}: a piece without ${name}`); (a.array as Float32Array).set(from.array as Float32Array, v * a.itemSize); this.sends(a as THREE.BufferAttribute, v * a.itemSize, vn * a.itemSize); }
    const all = Uint32Array.from(g.index!.array, (q) => q + v), p: Piece = { v, vn, i: at, n, all }; this.pieces.add(p); this.shows(p, 0, n, true); this.triangles += n / 3; this.ends(); return p;
  }
  /** a stretch of its triangles is there, or left out */
  shows(p: Piece, from: number, n: number, yes: boolean): void { const i = this.mesh.geometry.index!, a = i.array as Uint32Array; if (yes) a.set(p.all.subarray(from, from + n), p.i + from); else a.fill(0, p.i + from, p.i + from + n); this.sends(i, p.i + from, n); }
  remove(p: Piece): void { if (!this.pieces.delete(p)) return; this.shows(p, 0, p.n, false); this.vs.give(p.v, p.vn); this.is.give(p.i, p.n); this.triangles -= p.n / 3; this.ends(); }
  private sends(a: THREE.BufferAttribute, from: number, n: number): void { if (!n) return; a.addUpdateRange(from, n); a.needsUpdate = true; }
  private ends(): void { const end = this.is.end(this.numbers); this.mesh.geometry.setDrawRange(0, end); this.mesh.visible = end > 0; }
  private said = false; private full(): void { if (!this.said) { this.said = true; console.warn(`${this.mesh.name}: no room for more (${this.vertices} corners, ${this.numbers / 3} triangles)`); } }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.removeFromParent(); this.pieces.clear(); }
}
