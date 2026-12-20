// Optional close views. The street keeps a cheap silhouette until the model
// and lettering are both usable, including on a slow connection or old tab.
import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import { attribute, normalWorldGeometry, texture, uv } from '../look/tsl';

const HEADER = 40, VERTEX = 19;

/** See tools/foundry/bake.py. The texture follows the delta-coded indices. */
export function unpackProp(bytes: ArrayBuffer) {
  const h = new DataView(bytes);
  if (bytes.byteLength < HEADER || h.getUint32(0) !== 0x4e445031) throw Error('Unknown street model');
  const n = h.getUint32(4, true), count = h.getUint32(8, true), pixels = h.getUint32(36, true);
  const end = HEADER + n * VERTEX + count * 2;
  if (!n || n > 65535 || !count || count % 3 || !pixels || end + pixels !== bytes.byteLength)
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
  return { geometry, image: new Blob([new Uint8Array(bytes, end)], { type: 'image/webp' }) };
}

async function fetchProp(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw Error(`Street model unavailable (${response.status})`);
  const raw = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { geometry, image } = unpackProp(raw);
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
  return { geometry, material, dispose() {
    geometry.dispose(); material.dispose(); map.dispose(); bitmap.close();
  } };
}

export type Site = readonly [x: number, y: number, z: number, yaw: number, scale?: number];

/** One request and one draw for a row of matching props. Distances and
 * positions are in the owner's local space. No request during construction. */
export class Prop {
  private request?: AbortController;
  private mesh?: T.Mesh;
  private dispose?: () => void;
  private failed = false;
  private last = -Infinity;
  constructor(private readonly parent: T.Group, private readonly name: string,
    private readonly url: string, private readonly sites: readonly Site[],
    private readonly reach: number, private readonly fallback?: T.Object3D) {}

  update(eye: Vec, time: number): void {
    let nearest = Infinity;
    for (const [x,y,z] of this.sites) nearest = Math.min(nearest, Math.hypot(x-eye.x, y-eye.y, z-eye.z));
    if (nearest < this.reach + 5) {
      this.last = time;
      if (!this.mesh && !this.request && !this.failed && typeof createImageBitmap === 'function') {
        this.request = new AbortController();
        void this.bring(this.request);
      }
    } else if (time - this.last > 4 && (this.mesh || this.request)) this.release();
    if (this.mesh) {
      this.mesh.visible = nearest < this.reach;
      if (this.fallback) this.fallback.visible = !this.mesh.visible;
    }
  }

  private async bring(request: AbortController): Promise<void> {
    try {
      const { geometry, material, dispose } = await fetchProp(this.url, request.signal);
      if (request.signal.aborted) { dispose(); return; }
      const mesh = this.sites.length > 1 ? new T.InstancedMesh(geometry, material, this.sites.length) : new T.Mesh(geometry, material);
      const matrix = new T.Matrix4();
      for (const [i,[x,y,z,angle,scale=1]] of this.sites.entries()) {
        matrix.makeRotationY(angle).scale(new T.Vector3(scale,scale,scale)).setPosition(x,y,z);
        if (mesh instanceof T.InstancedMesh) mesh.setMatrixAt(i,matrix);
        else mesh.applyMatrix4(matrix);
      }
      if (mesh instanceof T.InstancedMesh) mesh.computeBoundingSphere();
      mesh.name = 'Foundry • ' + this.name;
      mesh.visible = false;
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
    this.dispose?.();
    this.mesh = undefined;
    this.dispose = undefined;
    if (this.fallback) this.fallback.visible = true;
  }
}
