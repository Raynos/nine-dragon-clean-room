// Phone-only opaque street trim. The shadow and mirror never use this layer.
// Keep the authored index order. Roll only the visible faces to the front of the
// existing buffer, leaving the vertex attributes and draw count alone.
import * as THREE from 'three/webgpu';

interface Block {
  start: number; end: number;
  local: THREE.Box3; world: THREE.Box3;
  directions: number;
  last: number; offset: number; size: number;
}

const FACES = 64;
const PAD = .4;

// One bit for each signed component of the winding normal. A face can only be
// discarded if *all* nonzero components face away from the eye. This keeps
// diagonal faces whenever even one component might be facing the viewer.
function directions(n: THREE.Vector3): number {
  return (n.x > 0 ? 1 : n.x < 0 ? 2 : 0)
    | (n.y > 0 ? 4 : n.y < 0 ? 8 : 0)
    | (n.z > 0 ? 16 : n.z < 0 ? 32 : 0) || 63;
}

function facing({ min, max }: THREE.Box3, p: THREE.Vector3): number {
  return (p.x < min.x ? 2 : p.x > max.x ? 1 : 3)
    | (p.y < min.y ? 8 : p.y > max.y ? 4 : 12)
    | (p.z < min.z ? 32 : p.z > max.z ? 16 : 48);
}

export class StreetDetail {
  private readonly index: THREE.BufferAttribute;
  private readonly source: THREE.TypedArray;
  private readonly normals: Uint8Array;
  private readonly blocks: Block[] = [];
  private readonly inverse: THREE.Matrix4;
  private readonly localEye = new THREE.Vector3();

  constructor(mesh: THREE.Mesh, cells: readonly { start: number; end: number }[]) {
    const pos = mesh.geometry.getAttribute('position');
    this.index = mesh.geometry.index!;
    const source = this.source = this.index.array.slice();
    this.normals = new Uint8Array(source.length / 3);
    this.inverse = mesh.matrixWorld.clone().invert();
    const a = new THREE.Vector3(), b = a.clone(), c = a.clone();
    const identity = mesh.matrixWorld.equals(new THREE.Matrix4());
    for (const cell of cells) {
      for (let start = cell.start; start < cell.end; start += FACES * 3) {
        const end = Math.min(cell.end, start + FACES * 3);
        const local = new THREE.Box3();
        let used = 0;
        for (let i = start; i < end; i += 3) {
          a.fromBufferAttribute(pos, source[i]);
          b.fromBufferAttribute(pos, source[i + 1]);
          c.fromBufferAttribute(pos, source[i + 2]);
          local.expandByPoint(a).expandByPoint(b).expandByPoint(c);
          used |= this.normals[i / 3] = directions(b.sub(a).cross(c.sub(a)));
        }
        const world = identity ? local : local.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(PAD);
        local.expandByScalar(PAD);
        this.blocks.push({ start, end, local, world, directions: used, last: 0, offset: -1, size: 0 });
      }
    }
  }

  update(frustum: THREE.Frustum, eye?: THREE.Vector3): number {
    const p = eye && this.localEye.copy(eye).applyMatrix4(this.inverse);
    const { index, source, normals } = this;
    const target = index.array;
    let at = 0, first = Infinity, last = 0;
    for (const block of this.blocks) {
      const mask = frustum.intersectsBox(block.world) ? (p ? facing(block.local, p) & block.directions : block.directions) : 0;
      if (!mask) { block.last = 0; continue; }
      if (block.last === mask && block.offset === at) { at += block.size; continue; }
      block.last = mask;
      block.offset = at;
      const { start, end } = block;
      if (mask === block.directions) {
        target.set(source.subarray(start, end), at);
        at += end - start;
      } else {
        for (let i = start; i < end; i += 3) {
          if (!(normals[i / 3] & mask)) continue;
          target[at++] = source[i];
          target[at++] = source[i + 1];
          target[at++] = source[i + 2];
        }
      }
      block.size = at - block.offset;
      first = Math.min(first, block.offset);
      last = at;
    }
    // A culled mesh may still have a pending update when the camera cuts back.
    // Preserve that range. Three clears it after uploading the index attribute.
    if (first < last) {
      for (const range of index.updateRanges) {
        first = Math.min(first, range.start);
        last = Math.max(last, range.start + range.count);
      }
      index.clearUpdateRanges();
      index.addUpdateRange(first, last - first);
      index.needsUpdate = true;
    }
    return at;
  }
}
