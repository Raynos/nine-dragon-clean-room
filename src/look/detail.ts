// Pack opaque phone scenery in authored order. The player and the reflection
// have separate ranges in this buffer. The distant sun always uses the source.
import * as THREE from 'three/webgpu';
import type { Box3 } from 'three/webgpu';
/** says which walls something else covers */
interface CoveredWalls { hidden(box: Box3): boolean }

// The distant shadow is rendered infrequently and may be drawn just after a
// camera cut. Let it share the vertex attributes, never a camera's clipped index.
const sources = new WeakMap<THREE.BufferGeometry, THREE.TypedArray>();
export function shadowGeometry(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const all = sources.get(geo);
  if (!all) return geo;
  const whole = new THREE.BufferGeometry();
  for (const [key, attr] of Object.entries(geo.attributes)) whole.setAttribute(key, attr);
  whole.setIndex(new THREE.BufferAttribute(all, 1));
  return whole;
}

interface Block {
  start: number; end: number;
  local: THREE.Box3; world: THREE.Box3;
  directions: number;
  last: number; offset: number; size: number;
}

interface Cell {
  box: THREE.Box3;
  first: number; end: number;
  active: boolean;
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
  private readonly cells: Cell[] = [];
  private readonly inverse: THREE.Matrix4;
  private readonly localEye = new THREE.Vector3();
  private readonly localWet = new THREE.Vector3();
  readonly eye = { start: 0, end: 0 };
  readonly wet = { start: 0, end: 0 };
  count = 0;

  constructor(mesh: THREE.Mesh, cells: readonly { box: THREE.Box3; start: number; end: number }[]) {
    const pos = mesh.geometry.getAttribute('position');
    this.index = mesh.geometry.index!;
    const source = this.source = this.index.array.slice();
    sources.set(mesh.geometry, source);
    this.normals = new Uint8Array(source.length / 3);
    this.inverse = mesh.matrixWorld.clone().invert();
    const a = new THREE.Vector3(), b = a.clone(), c = a.clone();
    const identity = mesh.matrixWorld.equals(new THREE.Matrix4());
    for (const cell of cells) {
      const first = this.blocks.length;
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
      this.cells.push({ box: cell.box, first, end: this.blocks.length, active: false });
    }
  }

  update(frustum: THREE.Frustum, eye?: THREE.Vector3, mirror?: THREE.Frustum | null,
      reflected?: THREE.Vector3, floor = -Infinity, walls?: CoveredWalls): number {
    const p = eye && this.localEye.copy(eye).applyMatrix4(this.inverse);
    const q = mirror && reflected && this.localWet.copy(reflected).applyMatrix4(this.inverse);
    this.eye.start = this.wet.start = Infinity;
    this.eye.end = this.wet.end = 0;
    const { index, source, normals } = this;
    const target = index.array;
    let at = 0, first = Infinity, last = 0;
    // Most of a long street is often behind us. Reject an entire eight-metre
    // cell before touching its individual blocks. A hidden cell's old offsets
    // may have been overwritten in the meantime, even if the eye returns.
    for (const cell of this.cells) {
      const mainView = frustum.intersectsBox(cell.box) && !walls?.hidden(cell.box);
      const mirrorView = mirror && cell.box.max.y >= floor && mirror.intersectsBox(cell.box);
      const cached = cell.active;
      cell.active = !!(mainView || mirrorView);
      if (!cell.active) continue;
      for (let k = cell.first; k < cell.end; k++) {
        const block = this.blocks[k];
        const main = mainView && frustum.intersectsBox(block.world) && !walls?.hidden(block.world)
          ? (p ? facing(block.local, p) & block.directions : block.directions) : 0;
        const wet = mirrorView && block.world.max.y >= floor && mirror.intersectsBox(block.world)
          ? (q ? facing(block.local, q) & block.directions : block.directions) : 0;
        const mask = main | wet;
        if (!mask) { block.last = 0; continue; }
        // Both cameras can use the same faces but need different leading and
        // trailing cuts. This also applies to a cached block after a camera turn.
        if (main && this.eye.start === Infinity) this.eye.start = at;
        if (wet && this.wet.start === Infinity) this.wet.start = at;
        if (cached && block.last === mask && block.offset === at) at += block.size;
        else {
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
        if (main) this.eye.end = at;
        if (wet) this.wet.end = at;
      }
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
    this.count = at;
    return at;
  }
}
