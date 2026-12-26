// Thousands of the same few things over a whole city, near, middle and far, in one object for each material.
//
//   const l = new Layers(material, 30_000, { vertices, indices });
//   const f = [l.form(near), l.form(middle), l.form(far)];     // shapes, all with the same attributes
//   const i = l.stand(matrix, colour);                          // a place in the city, for good: it is sent to the graphics chip once
//   l.begins(); l.shows(i, f[1]); …; l.ends();                  // what is to be seen from now on, and in which form
//
// Between two such rounds it costs the processor nothing: nothing is sorted, culled or sent. three draws all that have the same form in one go if they follow one another in its list
// (BatchedMesh, `merged`), so the list is laid out here by form. As many draws as there are forms in it.
import * as THREE from 'three/webgpu';

/** what this needs of three's own BatchedMesh (0.187): its list of what to draw */
interface Inside { _geometryInfo: { start: number; count: number }[]; _indirectTexture: THREE.DataTexture; _mergedDrawStarts: Int32Array; _mergedDrawCounts: Int32Array; _mergedDrawInstanceCounts: Int32Array; _mergedDrawCount: number; _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _multiDrawBytesPerElement: number }

export class Layers extends THREE.BatchedMesh {
  private readonly picks: number[] = []; private readonly forms: number[] = []; private first = -1; /** triangles and draws of what is in it now */ triangles = 0; draws = 0;
  constructor(material: THREE.Material, most: number, room: { vertices: number; indices: number }) {
    super(most, room.vertices, room.indices, material); this.sortObjects = false; this.perObjectFrustumCulled = false; this.frustumCulled = false; this.matrixAutoUpdate = false;
  }
  /** whether there is room for another form of this size */ fits(g: THREE.BufferGeometry): boolean { return this.unusedVertexCount >= g.getAttribute('position').count && this.unusedIndexCount >= (g.index?.count ?? 0); }
  form(g: THREE.BufferGeometry): number { const id = this.addGeometry(g); if (this.first < 0) this.first = id; return id; }
  /** `more`: a fourth number for its material, beside the colour */ stand(at: THREE.Matrix4, colour: THREE.Color, more = 1): number { const id = this.addInstance(this.first); this.setMatrixAt(id, at); this.setColorAt(id, new THREE.Vector4(colour.r, colour.g, colour.b, more) as unknown as THREE.Color); return id; }
  begins(): void { this.picks.length = this.forms.length = 0; }
  shows(id: number, form: number): void { this.picks.push(id); this.forms.push(form); }
  ends(): void {
    if (this.first < 0) { this.visible = false; return; } // (no form yet: he looks before anything is laid)
    const q = this as unknown as Inside, info = q._geometryInfo, n = this.picks.length, by = new Int32Array(info.length + 1), list = q._indirectTexture.image.data as Uint32Array, bytes = this.geometry.getIndex()!.array.BYTES_PER_ELEMENT;
    for (const f of this.forms) by[f + 1]!++; let m = 0; this.triangles = 0;
    for (let f = 0; f < info.length; f++) { const many = by[f + 1]!, { start, count } = info[f]!; if (many) { q._mergedDrawStarts[m] = start * bytes; q._mergedDrawCounts[m] = count; q._mergedDrawInstanceCounts[m] = many; m++; this.triangles += many * count / 3; } by[f + 1] = by[f]! + many; }
    // (WebGL has no such draw: there each is its own)
    for (let i = 0; i < n; i++) { const f = this.forms[i]!, at = by[f]!++; list[at] = this.picks[i]!; q._multiDrawStarts[at] = info[f]!.start * bytes; q._multiDrawCounts[at] = info[f]!.count; }
    q._mergedDrawCount = this.draws = m; q._multiDrawCount = n; q._multiDrawBytesPerElement = bytes; q._indirectTexture.needsUpdate = true; this.visible = n > 0;
  }
  /** three asks for its list before every pass: it is ready already */
  _updateDrawParameters(): void { /* `ends` has done it */ }
  override onBeforeRender = (): void => { /* nothing */ };
}
