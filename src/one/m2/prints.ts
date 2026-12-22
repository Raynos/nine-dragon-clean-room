// The signs of mission 2 (src/screens/art/m2-*.webp), each a flat picture with clear corners, hung where its place says. One whose picture isn't there is left out.
import * as THREE from 'three/webgpu';

const files = import.meta.glob<string>('../../screens/art/m2-*.webp', { query: '?url', import: 'default', eager: true });
/** `at` is its middle; `turn` degrees about the upright, 0 looks along +z; `size` in m */
export interface Sign { name: string; at: readonly [number, number, number]; turn: number; size: readonly [number, number]; /** lies flat, to be read from above */ flat?: boolean }
export const has = (name: string): boolean => `../../screens/art/m2-${name}.webp` in files;
export async function signs(all: readonly Sign[]): Promise<THREE.Object3D[]> {
  const by = new Map<string, Sign[]>(); for (const s of all) if (has(s.name)) by.set(s.name, [...by.get(s.name) ?? [], s]);
  return Promise.all([...by].map(async ([name, list]) => {
    const map = await new THREE.TextureLoader().loadAsync(files[`../../screens/art/m2-${name}.webp`]); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const mat = new THREE.MeshStandardNodeMaterial({ map, color: 0xb8b8b8, alphaTest: 0.5, roughness: name === 'poster' ? 0.85 : 0.35, metalness: 0, side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach((s, i) => { q.setFromEuler(e.set(s.flat ? -Math.PI / 2 : 0, (s.turn * Math.PI) / 180, 0, 'YXZ')); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...s.at), q, new THREE.Vector3(s.size[0], s.size[1], 1))); }); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = `sign ${name}`; return mesh;
  }));
}
