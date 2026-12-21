// Optional close views. The street keeps a cheap silhouette until the model
// and lettering are both usable, including on a slow connection or old tab.
import * as T from 'three/webgpu';
import { propMotion, readMotion } from './prop-motion';
import type { Vec } from '../core/hook';
import { attribute, normalWorldGeometry, texture, uv } from '../look/tsl';

const HEADER = 40, VERTEX = 19;

/** See tools/foundry/bake.py. The texture follows the delta-coded indices. */
export function unpackProp(bytes: ArrayBuffer) {
  const h = new DataView(bytes);
  const moving = bytes.byteLength >= HEADER && h.getUint32(0) === 0x4e445032;
  if (bytes.byteLength < HEADER || (!moving && h.getUint32(0) !== 0x4e445031)) throw Error('Unknown street model');
  const n = h.getUint32(4, true), count = h.getUint32(8, true), pixels = h.getUint32(36, true);
  const end = HEADER + n * VERTEX + count * 2;
  if (!n || n > 65535 || !count || count % 3 || !pixels || (moving ? end + pixels >= bytes.byteLength : end + pixels !== bytes.byteLength))
    throw Error('Incomplete street model');
  const p = new Float32Array(n * 3), normal = new Float32Array(n * 3);
  const low = new Float32Array(bytes, 12, 3), size = new Float32Array(bytes, 24, 3);
  const pos = new Uint16Array(bytes, HEADER, 3 * n);
  const coords = new Uint16Array(bytes, HEADER + 6*n, 2*n);
  const dir = new Int8Array(bytes, HEADER + 10*n, 3*n);
  const tint = new Uint8Array(bytes, HEADER + 13*n, 4*n);
  const finish = new Uint8Array(bytes, HEADER + 17*n, 2*n);
  for (let i=0; i<3*n; i++) {
    p[i] = low[i%3] + pos[i] * (size[i%3] / 65535);
    normal[i] = dir[i] / 127;
  }
  const indices = new Uint16Array(count);
  let index = 0;
  for (let i=0; i<count; i++) {
    index = (index + h.getUint16(HEADER + VERTEX*n + i*2, true)) & 65535;
    if (index >= n) throw Error('Invalid street model index');
    indices[i] = index;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(p, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new T.BufferAttribute(coords.slice(), 2, true));
  geometry.setAttribute('paint', new T.BufferAttribute(tint.slice(), 4, true));
  geometry.setAttribute('finish', new T.BufferAttribute(finish.slice(), 2, true));
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.computeBoundingSphere();
  const tracks = moving ? readMotion(new Uint8Array(bytes,end+pixels),count) : undefined;
  return { geometry, tracks, image: new Blob([new Uint8Array(bytes, end,pixels)], { type: 'image/webp' }) };
}

async function fetchProp(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw Error(`Street model unavailable (${response.status})`);
  const raw = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { geometry, image, tracks } = unpackProp(raw);
  const bitmap = await createImageBitmap(image, { colorSpaceConversion: 'none' });
  const map = new T.Texture(bitmap);
  map.colorSpace = T.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const material = new T.MeshStandardNodeMaterial({ side: T.DoubleSide });
  const paint = attribute('paint', 'vec4'), finish = attribute('finish', 'vec2');
  const base = texture(map, uv()).rgb.mul(paint.rgb.mul(paint.rgb));
  // Match the workshop bounce on the existing counters, retaining the
  // artist's distinct metal, enamel and paper responses and illuminated ink.
  material.colorNode = base;
  material.roughnessNode = finish.x;
  material.metalnessNode = finish.y;
  material.emissiveNode = base.mul(normalWorldGeometry.y.mul(.075).add(.24).add(paint.w.mul(4)));
  return { geometry, material, tracks, dispose() {
    geometry.dispose(); material.dispose(); map.dispose(); bitmap.close();
  } };
}

export type Site = readonly [x: number, y: number, z: number, yaw: number, scale?: number];

/** Create both levels from the same transforms. The bounds cover every
 * slot, so filtering out distant instances never requires a new bound. */
function copies(geometry: T.BufferGeometry, material: T.Material, sites: readonly Site[]) {
  const mesh = sites.length > 1 ? new T.InstancedMesh(geometry, material, sites.length) : new T.Mesh(geometry, material);
  const matrix = new T.Matrix4(), size = new T.Vector3();
  for (const [i,[x,y,z,angle,scale=1]] of sites.entries()) {
    matrix.makeRotationY(angle).scale(size.setScalar(scale)).setPosition(x,y,z);
    if (mesh instanceof T.InstancedMesh) mesh.setMatrixAt(i,matrix);
    else mesh.applyMatrix4(matrix);
  }
  if (mesh instanceof T.InstancedMesh) mesh.computeBoundingSphere();
  return mesh;
}

/** Fill a batch only on crossing its distance boundary. Restore the complete
 * set of silhouettes when the detailed geometry is released. */
function show(mesh: T.Mesh, matrices: Float32Array | undefined, near?: Uint8Array, want = 1) {
  if (mesh instanceof T.InstancedMesh && matrices) {
    let count = 0;
    const dst = mesh.instanceMatrix.array;
    for (let i=0; i<matrices.length/16; i++) {
      if (near && near[i] !== want) continue;
      for (let j=0; j<16; j++) dst[count*16+j] = matrices[i*16+j];
      count++;
    }
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.needsUpdate = true;
  } else mesh.visible = !near || near[0] === want;
}

type Silhouette = readonly [geometry: T.BufferGeometry, material: T.Material];

/** One request and at most one draw per level of detail. Distances and
 * positions are in the owner's local space. No request during construction. */
export class Prop {
  private request?: AbortController;
  private mesh?: T.Mesh;
  private dispose?: () => void;
  private motion?: ReturnType<typeof propMotion>;
  private failed = false;
  private last = -Infinity;
  private readonly fallback?: T.Mesh;
  private readonly near: Uint8Array;
  private transforms?: Float32Array;
  constructor(private readonly parent: T.Group, private readonly name: string,
    private readonly url: string, private readonly sites: readonly Site[],
    private readonly reach: number, silhouette?: Silhouette, private readonly lead = 5) {
    this.near = new Uint8Array(sites.length);
    if (silhouette) {
      this.fallback = copies(silhouette[0], silhouette[1], sites);
      this.fallback.name = 'Distant • ' + name;
      parent.add(this.fallback);
    }
  }

  update(eye: Vec, time: number): void {
    let nearest = Infinity, changed = false;
    for (let i=0; i<this.sites.length; i++) {
      const [x,y,z] = this.sites[i];
      const squared = (x-eye.x)**2 + (y-eye.y)**2 + (z-eye.z)**2;
      nearest = Math.min(nearest, squared);
      const reach = this.reach + (this.near[i] === 1 ? 1 : 0);
      const near = squared < reach * reach ? 1 : 0;
      if (this.near[i] !== near) { changed = true; this.near[i] = near; }
    }
    if (nearest < (this.reach + this.lead)**2) {
      this.last = time;
      if (!this.mesh && !this.request && !this.failed && typeof createImageBitmap === 'function') {
        this.request = new AbortController();
        void this.bring(this.request);
      }
    } else if (time - this.last > 4 && (this.mesh || this.request)) this.release();
    if (this.mesh && changed) {
      show(this.mesh, this.transforms, this.near);
      if (this.fallback) show(this.fallback, this.transforms, this.near, 0);
    }
    if (this.motion && this.mesh?.visible) this.motion.update(time);
  }

  private async bring(request: AbortController): Promise<void> {
    try {
      const { geometry, material, tracks, dispose } = await fetchProp(this.url, request.signal);
      if (request.signal.aborted) { dispose(); return; }
      if (tracks && this.sites.length !== 1) { dispose(); throw Error('A moving prop needs one site'); }
      const mesh = copies(geometry, material, this.sites);
      if (mesh instanceof T.InstancedMesh) this.transforms = Float32Array.from(mesh.instanceMatrix.array);
      // Force a fresh split at the current eye on the next update.
      this.near.fill(2);
      mesh.name = 'Foundry • ' + this.name;
      mesh.visible = false;
      if (tracks) this.motion = propMotion(mesh,tracks);
      this.dispose = dispose;
      this.mesh = mesh;
      this.parent.add(mesh);
    } catch (error) {
      if (!request.signal.aborted) {
        this.failed = true;
        console.warn(`Keeping the distant model for ${this.name}`, error);
      }
    } finally {
      if (this.request === request) this.request = undefined;
    }
  }

  release(): void {
    this.request?.abort();
    this.request = undefined;
    this.mesh?.removeFromParent();
    if (this.mesh instanceof T.InstancedMesh) this.mesh.dispose();
    this.motion?.dispose();
    this.motion = undefined;
    this.dispose?.();
    this.mesh = undefined;
    this.dispose = undefined;
    if (this.fallback) show(this.fallback, this.transforms);
    this.transforms = undefined;
    this.near.fill(0);
  }
}
