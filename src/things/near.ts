// Whatever stands right beside him, all of it in one mesh for each material: each thing is written into it, in the city's metres and its own colours, when he comes close, and taken out when he has gone.
// So it is one draw, however many kinds and variants stand there, and it only has to hold what is near, never the whole city.
//
//   const n = new Near(material, { vertices, indices }, geometry);   // `geometry`: any form, for the names of its attributes
//   n.puts(id, form, matrix, colours);     // false: no room just now. Nothing is ever thrown for it
//   n.drops(id);
//
// The places that are free hold triangles without an area. The mesh is drawn from the first picture on, even when empty: so its shader is made while the page still loads, not at the first stall.
import * as THREE from 'three/webgpu';

/** a stretch of a list: where it begins, how long it is */ type Run = [from: number, many: number];
interface Held { v: Run; i: Run }
interface Room { vertices: number; indices: number; /** Compile with one empty triangle and grow on demand. */ warm?: boolean }

function storage(like: THREE.BufferGeometry, vertices: number, indices: number, copy = false): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(like.attributes) as [string, THREE.BufferAttribute][]) {
    const List = a.array.constructor as new (n: number) => THREE.TypedArray;
    const b = new THREE.BufferAttribute(new List(vertices * a.itemSize), a.itemSize, a.normalized);
    if (copy) b.array.set(a.array);
    g.setAttribute(name, b);
  }
  const index = new THREE.BufferAttribute(new Uint32Array(indices), 1);
  if (copy) index.array.set(like.index!.array);
  g.setIndex(index); g.setDrawRange(0, 3);
  return g;
}


/** the first free stretch that is long enough, cut from the list of them */
function takes(free: Run[], many: number): Run | null { const k = free.findIndex((f) => f[1] >= many); if (k < 0) return null; const f = free[k]!, is: Run = [f[0], many]; f[0] += many; f[1] -= many; if (!f[1]) free.splice(k, 1); return is; }
/** given back, and joined to its neighbours */
function gives(free: Run[], [from, many]: Run): void {
  let k = free.findIndex((f) => f[0] > from); if (k < 0) k = free.length; free.splice(k, 0, [from, many]);
  for (const j of [k, k - 1]) { const a = free[j], b = free[j + 1]; if (a && b && a[0] + a[1] === b[0]) { a[1] += b[1]; free.splice(j + 1, 1); } }
}

export class Near extends THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
  private readonly freeV: Run[]; private readonly freeI: Run[]; private readonly held = new Map<number, Held>(); /** of what is in it now */ triangles = 0;
  constructor(material: THREE.Material, private readonly room: Room, like: THREE.BufferGeometry, /** writes a thing's own colour, from its first corner on */ private readonly dye: (g: THREE.BufferGeometry, from: number, many: number, colours: readonly THREE.Vector4[]) => void) {
    super(storage(like, room.warm ? 3 : room.vertices, room.warm ? 3 : room.indices), material);
    this.freeV = [[0, room.vertices]]; this.freeI = [[0, room.indices]]; this.frustumCulled = false; this.matrixAutoUpdate = false;
  }
  // Keep the same object, shader and slot numbers as more stalls arrive. A larger
  // typed array needs a fresh geometry so the renderer releases the old buffers.
  private grow(v: number, i: number): void {
    const old = this.geometry, vertices = old.getAttribute('position').count, indices = old.index!.count;
    if (v <= vertices && i <= indices) return;
    const nextV = Math.min(this.room.vertices, Math.max(v, 8192, vertices * 2));
    const nextI = Math.min(this.room.indices, Math.max(i, 24576, indices * 2));
    this.geometry = storage(old, nextV, nextI, true);
    old.dispose();
  }
  has(id: number): boolean { return this.held.has(id); }
  puts(id: number, form: THREE.BufferGeometry, at: THREE.Matrix4, colours: readonly THREE.Vector4[]): boolean {
    if (this.held.has(id)) return true; const many = form.getAttribute('position').count, list = form.index!, v = takes(this.freeV, many); if (!v) return false; const i = takes(this.freeI, list.count); if (!i) { gives(this.freeV, v); return false; }
    if (this.room.warm) this.grow(v[0] + many, i[0] + list.count);
    this.held.set(id, { v, i }); const g = this.geometry, turn = new THREE.Matrix3().getNormalMatrix(at), p = new THREE.Vector3();
    for (const [name, b] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
      const a = form.getAttribute(name) as THREE.BufferAttribute; if (!a) continue;
      if (name === 'position') for (let k = 0; k < many; k++) { p.fromBufferAttribute(a, k).applyMatrix4(at); b.setXYZ(v[0] + k, p.x, p.y, p.z); }
      else if (name === 'normal') for (let k = 0; k < many; k++) { p.fromBufferAttribute(a, k).applyMatrix3(turn).normalize(); b.setXYZ(v[0] + k, p.x, p.y, p.z); }
      else b.array.set(a.array, v[0] * a.itemSize);
    }
    this.dye(g, v[0], many, colours); for (const b of Object.values(g.attributes) as THREE.BufferAttribute[]) { b.addUpdateRange(v[0] * b.itemSize, many * b.itemSize); b.needsUpdate = true; }
    const own = g.index!; for (let k = 0; k < list.count; k++) own.array[i[0] + k] = list.array[k]! + v[0]; this.sends(i); this.triangles += list.count / 3; return true;
  }
  drops(id: number): void {
    const h = this.held.get(id); if (!h) return; this.held.delete(id); this.geometry.index!.array.fill(0, h.i[0], h.i[0] + h.i[1]); this.triangles -= h.i[1] / 3; gives(this.freeV, h.v); gives(this.freeI, h.i); this.sends(h.i);
  }
  /** (what lies behind the last thing isn't drawn at all) */
  private sends(i: Run): void { const own = this.geometry.index!, end = this.freeI.at(-1), all = this.room.indices; own.addUpdateRange(i[0], i[1]); own.needsUpdate = true; this.geometry.setDrawRange(0, Math.max(3, end && end[0] + end[1] === all ? end[0] : all)); }
}

/** two forms with the same attributes as one */
export function joined(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), many = a.getAttribute('position').count; for (const [name, x] of Object.entries(a.attributes) as [string, THREE.BufferAttribute][]) { const y = b.getAttribute(name) as THREE.BufferAttribute, List = x.array.constructor as new (n: number) => THREE.TypedArray, all = new List(x.array.length + y.array.length); all.set(x.array); all.set(y.array, x.array.length); g.setAttribute(name, new THREE.BufferAttribute(all, x.itemSize, x.normalized)); }
  const i = a.index!, j = b.index!, index = new Uint32Array(i.count + j.count); index.set(i.array); for (let k = 0; k < j.count; k++) index[i.count + k] = j.array[k]! + many; g.setIndex(new THREE.BufferAttribute(index, 1)); a.dispose(); b.dispose(); return g;
}
