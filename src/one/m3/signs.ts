// The painted signs of mission 3 (src/screens/art, m3-*.webp), as flat boards in the scene.
import * as THREE from 'three/webgpu';

const urls = import.meta.glob('../../screens/art/m3-*.webp', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
/** m */
export const SIZES = { theatre: [3.2, 0.79], moved: [0.9, 0.6], slip: [0.09, 0.06], tonight: [0.6, 0.9], odds: [0.46, 0.7], cloakroom: [0.8, 0.3], ticket: [0.09, 0.06] } as const;
export type SignId = keyof typeof SIZES;
const paints = new Map<SignId, THREE.MeshStandardNodeMaterial>();
/** its middle at `at`, its face to +z and then turned by `yaw`, leaning back by `lean` */
export function sign(id: SignId, at: readonly [number, number, number], yaw = 0, lean = 0): THREE.Mesh {
  let m = paints.get(id);
  if (!m) {
    m = new THREE.MeshStandardNodeMaterial({ roughness: 0.62, alphaTest: 0.5, side: THREE.DoubleSide }); paints.set(id, m); const url = Object.entries(urls).find(([p]) => p.endsWith(`m3-${id}.webp`))?.[1]; if (!url) throw new Error(`there is no sign m3-${id}`);
    // (no document in a test: then it stays plain)
    if (typeof document !== 'undefined') { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; /* (two lamps are on it, and it is the name of the house: it must be read from the street's foot) */ if (id === 'theatre') { m.emissiveMap = t; m.emissive.setRGB(0.5, 0.42, 0.34); } }
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...SIZES[id]), m); mesh.position.set(...at); mesh.rotation.set(-lean, yaw, 0, 'YXZ'); mesh.castShadow = false; mesh.receiveShadow = true; return mesh;
}
