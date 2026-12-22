// The signs of mission 6 (src/screens/art/m6-*.webp) where they hang on the block. A sheet has equal cells, counted from the top left.
import * as THREE from 'three/webgpu';

const files = import.meta.glob<string>('../../screens/art/m6-*.webp', { query: '?url', import: 'default', eager: true });
const SHEETS: Readonly<Record<string, readonly [across: number, down: number]>> = { floors: [4, 2], strips: [4, 1] };
/** the cells of `floors`, in their order */
export const FLOORS = [4, 7, 8, 9, 10, 12, 17, 18] as const;
/** `at` is its middle, and it looks along +z; `size` in m, of the whole cell */
export interface Sign { name: 'door' | 'stage' | 'plate' | 'notice' | 'floors' | 'strips'; cell?: number; at: readonly [number, number, number]; size: readonly [number, number] }

/** one mesh for each picture. Where nothing can be drawn (a test) there are none */
export async function signs(all: readonly Sign[]): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  // (one whose picture isn't there yet is left out)
  return Promise.all([...new Set(all.map((s) => s.name))].filter((name) => `../../screens/art/m6-${name}.webp` in files).map(async (name) => {
    const [across, down] = SHEETS[name] ?? [1, 1], pos: number[] = [], uv: number[] = [], normal: number[] = [], index: number[] = [];
    for (const { at: [x, y, z], size: [w, h], cell = 0 } of all.filter((s) => s.name === name)) {
      const n = pos.length / 3, c = cell % across, r = Math.floor(cell / across), u0 = c / across, u1 = (c + 1) / across, v1 = 1 - r / down, v0 = 1 - (r + 1) / down;
      pos.push(x - w / 2, y - h / 2, z, x + w / 2, y - h / 2, z, x + w / 2, y + h / 2, z, x - w / 2, y + h / 2, z); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); for (let i = 0; i < 4; i++) normal.push(0, 0, 1); index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    const map = await new THREE.TextureLoader().loadAsync(files[`../../screens/art/m6-${name}.webp`]); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    // (stencilled paint has soft edges, paper and boards have hard ones)
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ map, color: 0xc8c8c8, roughness: 0.75, metalness: 0, ...(name === 'floors' ? { transparent: true, depthWrite: false } : { alphaTest: 0.5 }) })); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = `sign ${name}`; return mesh;
  }));
}
