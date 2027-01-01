/**
 * Optional source-local metal material coordinates for the existing FAR joined mesh.
 * Standalone adapter helper; it does not select source owners, modify geometry, or mount in runtime.
 * The caller must independently admit the exact original source pin/owner/cell/native row/native
 * mesh hash and verify desktop/phone current source vertex bytes. No near, covered, cut, skyline,
 * fixture-front, or otherwise held source row may carry the tag. Leave all other vertices zero.
 */
type V3 = readonly [number, number, number];
type Quaternion = Readonly<{ x: number; y: number; z: number; w: number }>;
export interface OriginalSteelParent {
  /** Original uncut raw source center, never the split fragment center. */
  center: V3;
  /** Original uncut raw source extents, in the source-local axes. */
  size: V3;
  /** Original source orientation, identical on all native fragments of this parent. */
  rotation: Quaternion | null;
}
/** Source Cells.make supplies 24 original duplicated face vertices and bytes per stock box. */
export interface ExactStockSteelRow {
  admitted: boolean;
  /** Original source packed paint as, 19 tin-metal or 38 steel. */
  material: number;
  parent: OriginalSteelParent;
  /** 24 native source vertices in actual squeezed whole city world coordinates. */
  worldPositions: Float32Array;
  /** 24 packed source int8 vec4 normal/material attribute entries. */
  normals: Int8Array;
}
/**
 * Write the helper attribute at a chosen original native vertex offset, relative to the original
 * stock joined mesh. It is not a replacement for stock position/normal/paint or indices.
 * Returns false and leaves the target slice zero for a held or malformed input.
 */
export function writeSteelParentCoords(out: Float32Array, vertexOffset: number, row: ExactStockSteelRow): boolean {
  const base = vertexOffset * 4;
  if (!Number.isInteger(vertexOffset) || vertexOffset < 0 || base + 96 > out.length) throw new RangeError('steel tag vertex offset');
  out.fill(0, base, base + 96);
  if (!row.admitted || (row.material !== 19 && row.material !== 38) || row.worldPositions.length !== 72 || row.normals.length !== 96) return false;
  const { center, size, rotation } = row.parent;
  if (![...center, ...size].every(Number.isFinite) || size.some(s => s <= 0)) return false;
  const { x, y, z, w } = rotation ?? { x: 0, y: 0, z: 0, w: 1 };
  if (![x, y, z, w].every(Number.isFinite) || Math.abs(x*x+y*y+z*z+w*w-1) > 0.000001) return false;
  const R = [
    [1 - 2*(y*y+z*z), 2*(x*y-w*z), 2*(x*z+w*y)],
    [2*(x*y+w*z), 1 - 2*(x*x+z*z), 2*(y*z-w*x)],
    [2*(x*z-w*y), 2*(y*z+w*x), 1 - 2*(x*x+y*y)],
  ];
  let longitudinal = 0; for (let axis = 1; axis < 3; axis++) if (size[axis] > size[longitudinal]) longitudinal = axis;
  const local: number[][] = [];
  for (let i = 0; i < 24; i++) {
    const p = [row.worldPositions[i*3]-center[0], row.worldPositions[i*3+1]-center[1], row.worldPositions[i*3+2]-center[2]];
    const q = [0,1,2].map(axis => p[0]*R[0][axis]+p[1]*R[1][axis]+p[2]*R[2][axis]);
    if (!q.every(Number.isFinite) || q.some((v,axis) => Math.abs(v) > size[axis]*0.5 + 0.015)) return false;
    local.push(q);
  }
  for (let face = 0; face < 6; face++) {
    const faceAxis = Math.floor(face/2);
    // Original primary end caps and original upward-contact surfaces remain stock.
    if (faceAxis === longitudinal || row.normals[face*16+1]/127 > 0.45) continue;
    const cross = [0,1,2].find(axis => axis !== longitudinal && axis !== faceAxis)!;
    for(let j=0; j<4; j++){
      const v = face*4+j, k = base+v*4, q = local[v];
      out[k] = q[longitudinal] + size[longitudinal]*0.5;
      out[k+1] = q[cross]/size[cross]+0.5;
      out[k+2] = size[longitudinal];
      out[k+3] = 1;
    }
  }
  return true;
}
