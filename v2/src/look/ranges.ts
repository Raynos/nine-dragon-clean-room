// Group a district's triangles into cells once. On the phone, the eye and
// the wet street can use different ranges of one compacted index.
import * as THREE from 'three/webgpu';
import type { CoveredWalls } from './covered-walls';
import { StreetDetail } from './detail';

const MIN_INDICES = 3900 * 3;
const MIN_DETAIL_GAP = 9000 * 3;
const CELL = 8;
const PAD = .4; // allow for projection jitter between the main and reflected passes

interface Span { box: THREE.Box3; start: number; end: number }
interface Slice { start: number; end: number }
interface Cell { box: THREE.Box3; indices: number[]; centre: THREE.Vector3 }

// Longer streets tend to be viewed along their length. Put adjacent stretches
// together, splitting each neighbourhood along the widest axis of its centres.
function ordered(cells: Cell[]): Cell[] {
  if (cells.length < 2) return cells;
  const extent = new THREE.Box3();
  for (const c of cells) extent.expandByPoint(c.centre);
  const d = extent.getSize(new THREE.Vector3());
  const axis = d.x >= d.y && d.x >= d.z ? 'x' : d.y >= d.z ? 'y' : 'z';
  cells.sort((a, b) => a.centre[axis] - b.centre[axis]);
  if (cells.length < 5) return cells;
  const mid = cells.length >> 1;
  return ordered(cells.slice(0, mid)).concat(ordered(cells.slice(mid)));
}

function spans(mesh: THREE.Mesh): Span[] {
  const geo = mesh.geometry, positions = geo.getAttribute('position'), index = geo.index!.array;
  const bins = new Map<number, Cell>(), diameter = CELL * 2;
  const p = new THREE.Vector3(), triangle = new THREE.Box3();
  for (let i = 0; i < index.length; i += 3) {
    triangle.makeEmpty();
    for (let j = 0; j < 3; j++) triangle.expandByPoint(p.fromBufferAttribute(positions, index[i + j]));
    const { min, max } = triangle;
    const x = Math.floor((min.x + max.x) / diameter), y = Math.floor((min.y + max.y) / diameter), z = Math.floor((min.z + max.z) / diameter);
    // A beam spanning a street gets its own bounds, clear of the small props.
    const long = max.x - min.x > diameter || max.y - min.y > diameter || max.z - min.z > diameter;
    const key = ((x * 256 + y) * 256 + z) * 2 + Number(long);
    let cell = bins.get(key);
    if (!cell) bins.set(key, (cell = { box: new THREE.Box3(), indices: [], centre: new THREE.Vector3(x, y, z) }));
    cell.box.union(triangle);
    cell.indices.push(index[i], index[i + 1], index[i + 2]);
  }
  let end = 0;
  return ordered([...bins.values()]).map(c => {
    const start = end;
    index.set(c.indices, start);
    end += c.indices.length;
    return { box: c.box.applyMatrix4(mesh.matrixWorld).expandByScalar(PAD), start, end };
  });
}

function take(cells: Span[], f: THREE.Frustum, into: Slice, minimumY = -Infinity, walls?: CoveredWalls): boolean {
  let a = 0, b = cells.length - 1;
  while (a <= b && (cells[a].box.max.y < minimumY || !f.intersectsBox(cells[a].box) || walls?.hidden(cells[a].box))) a++;
  if (a > b) return false;
  while (b > a && (cells[b].box.max.y < minimumY || !f.intersectsBox(cells[b].box) || walls?.hidden(cells[b].box))) b--;
  into.start = cells[a].start;
  into.end = cells[b].end;
  return true;
}

/** A static kit mesh in the stack, after placement and before the first draw. */
export class StreetRanges {
  readonly detailTail: THREE.Mesh | null = null;
  private readonly cells: Span[];
  private readonly detail?: StreetDetail;
  private readonly mask: number;
  private readonly eye = { start: 0, end: Infinity };
  private readonly sun = { start: 0, end: Infinity };
  private readonly wet = { start: 0, end: Infinity };
  private readonly tail = { start: 0, end: Infinity };

  constructor(private readonly mesh: THREE.Mesh, private readonly shadow: number, private readonly mirror: number, phone = false) {
    const geo = mesh.geometry;
    this.mask = mesh.layers.mask;
    if (!geo.index || geo.index.count < MIN_INDICES || Array.isArray(mesh.material) || mesh.material.transparent) {
      if (!geo.boundingBox) geo.computeBoundingBox();
      this.cells = [{ box: geo.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(PAD), start: 0, end: Infinity }];
      return;
    }
    this.cells = spans(mesh);
    if (phone
        && !(this.mask & shadow) && mesh.material.side === THREE.FrontSide && !mesh.userData.veil
        && geo.index.count >= MIN_DETAIL_GAP) {
      const detail = this.detail = new StreetDetail(mesh, this.cells);
      if (this.mask & mirror) {
        mesh.onBeforeRender = (_renderer, _scene, camera) => {
          const r = camera.layers.mask === mirror ? detail.wet : detail.eye;
          if (detail.count && r.start < r.end) geo.setDrawRange(r.start, r.end - r.start);
        };
        mesh.onAfterRender = () => geo.setDrawRange(0, detail.count || Infinity);
      }
      return;
    }
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      const r = camera.layers.mask === shadow ? this.sun : camera.layers.mask === mirror ? this.wet : this.eye;
      geo.setDrawRange(r.start, r.end - r.start);
    };
    // The cached distant shadow uses a stand-in sharing the complete geometry.
    mesh.onAfterRender = () => geo.setDrawRange(0, Infinity);
    if (phone && !(this.mask & (shadow | mirror)) && geo.index.count >= MIN_DETAIL_GAP * 3) {
      // Same geometry and transform. This is only for details in the main phone pass.
      const tail = this.detailTail = new THREE.Mesh(geo, mesh.material).copy(mesh, false);
      tail.visible = false;
      tail.layers.mask = 0;
      tail.onBeforeRender = () => geo.setDrawRange(this.tail.start, this.tail.end - this.tail.start);
      tail.onAfterRender = mesh.onAfterRender;
    }
  }

  private split(eye: THREE.Frustum): boolean {
    const { start, end } = this.eye;
    if (end - start < MIN_DETAIL_GAP * 2) return false;
    let left = start, gap = MIN_DETAIL_GAP, before = end, after = end;
    for (const cell of this.cells) {
      if (cell.end <= start) continue;
      if (cell.start >= end) break;
      if (!eye.intersectsBox(cell.box)) continue;
      if (cell.start - left >= gap) {
        gap = cell.start - left;
        before = left;
        after = cell.start;
      }
      left = cell.end;
    }
    if (after === end) return false;
    this.eye.end = before;
    this.tail.start = after;
    this.tail.end = end;
    return true;
  }

  update(eye: THREE.Frustum, sun: THREE.Frustum | null, wet: THREE.Frustum | null, mirrorFloor?: number, origin?: THREE.Vector3, reflected?: THREE.Vector3, walls?: CoveredWalls): void {
    if (this.detail) {
      const count = this.detail.update(eye, origin, this.mask & this.mirror ? wet : null, reflected, mirrorFloor, walls);
      const { eye: view, wet: reflection } = this.detail;
      this.mesh.geometry.setDrawRange(0, count);
      const shown = (view.start < view.end ? this.mask & ~this.mirror : 0) | (reflection.start < reflection.end ? this.mirror : 0);
      this.mesh.visible = !!shown;
      this.mesh.layers.mask = shown;
      return;
    }
    let shown = 0;
    const main = take(this.cells, eye, this.eye, -Infinity, walls);
    if (main) shown |= this.mask & ~(this.shadow | this.mirror);
    if (this.detailTail) {
      const split = main && this.split(eye);
      this.detailTail.visible = split;
      // Warm-up forces visibility on, but should never draw this range unless it is in use.
      this.detailTail.layers.mask = split ? this.mask : 0;
    }
    if (sun && (this.mask & this.shadow) && take(this.cells, sun, this.sun)) shown |= this.shadow;
    if (wet && (this.mask & this.mirror) && take(this.cells, wet, this.wet, mirrorFloor)) shown |= this.mirror;
    this.mesh.layers.mask = shown;
    this.mesh.visible = !!shown;
  }
}

const clip = new THREE.Matrix4(), local = new THREE.Frustum();

/** A separately managed, opaque street set. Its owner can move or hide its
 * parent, so test in the mesh's local space using the actual pass camera. */
export function streetSet(geo: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, material);
  if (!geo.index || geo.index.count < MIN_INDICES || material.transparent) return mesh;
  const cells = spans(mesh), slice = { start: 0, end: Infinity };
  mesh.onBeforeRender = function clipSection(_renderer, _scene, camera) {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    local.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth);
    if (take(cells, local, slice)) geo.setDrawRange(slice.start, slice.end - slice.start);
    // The coarse sphere may overlap an empty corner of the set. WebGPU
    // warns on a zero-count draw; one fully clipped triangle suffices.
    else geo.setDrawRange(0, 3);
  };
  mesh.onAfterRender = () => geo.setDrawRange(0, Infinity);
  return mesh;
}
