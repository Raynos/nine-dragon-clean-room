import * as THREE from 'three/webgpu';

interface Piece extends THREE.BatchedMeshGeometryRange {
  active: boolean;
  boundingBox: THREE.Box3 | null;
  boundingSphere: THREE.Sphere | null;
}
interface Batch { _geometryInfo: Piece[]; _visibilityChanged: boolean }

type Indices = Uint32Array | Uint16Array;
function rebase(src: Indices, dst: Indices, at: number, base: number, room: number): void {
  if (base === 0) dst.set(src, at);
  else for (let i = 0; i < src.length; i++) dst[at + i] = src[i] + base;
  if (src.length < room) dst.fill(base, at + src.length, at + room);
}

// three r187 reads every single index through getX when the city streams in.
// The city already has packed attributes. Move these rows directly, including
// any room that a larger piece left. Leave other layouts and errors to three.
export class Indexed extends THREE.BatchedMesh {
  override setGeometryAt(id: number, geometry: THREE.BufferGeometry): number {
    const mesh = this as unknown as Batch, piece = mesh._geometryInfo[id];
    const from = geometry.index, to = this.geometry.index, size = geometry.attributes.position?.count;
    if (!piece?.active || !from || !to || !size || size > piece.reservedVertexCount || from.count > piece.reservedIndexCount ||
        from.normalized || from.count !== from.array.length || from.itemSize !== 1 ||
        !(from.array instanceof Uint32Array || from.array instanceof Uint16Array)) return super.setGeometryAt(id, geometry);
    for (const key in this.geometry.attributes) {
      const source = geometry.attributes[key], target = this.geometry.attributes[key];
      if (!(source instanceof THREE.BufferAttribute) || source.count !== size || source.array.length !== size * source.itemSize ||
          source.itemSize !== target.itemSize || source.normalized !== target.normalized || source.array.constructor !== target.array.constructor) return super.setGeometryAt(id, geometry);
    }
    const { vertexStart, indexStart, reservedVertexCount, reservedIndexCount } = piece;
    for (const key in this.geometry.attributes) {
      const target = this.geometry.attributes[key] as THREE.BufferAttribute;
      const start = vertexStart * target.itemSize, count = reservedVertexCount * target.itemSize;
      target.array.set(geometry.attributes[key].array, start);
      if (size < reservedVertexCount) target.array.fill(0, start + size * target.itemSize, start + count);
      target.addUpdateRange(start, count);
      target.needsUpdate = true;
    }
    rebase(from.array, to.array as Indices, indexStart, vertexStart, reservedIndexCount);
    to.addUpdateRange(indexStart, reservedIndexCount);
    to.needsUpdate = true;
    piece.vertexCount = size;
    piece.start = indexStart;
    piece.count = piece.indexCount = from.count;
    piece.boundingSphere = geometry.boundingSphere?.clone() ?? null;
    piece.boundingBox = geometry.boundingBox?.clone() ?? null;
    mesh._visibilityChanged = true;
    return id;
  }
}
