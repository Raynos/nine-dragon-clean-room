// The painted signs, plates and stamps of mission 5 (src/screens/art/m5-*.webp), as flat boards in the scene.
import * as THREE from 'three/webgpu';

const urls = import.meta.glob(['../../screens/art/m5-*.webp', '../../screens/art/work-{live,wet,washing}.webp'], { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const PLATE = [0.5, 0.118] as const;
/** m */
export const SIZES = {
  /** home-made, by the electricians */ 'work-live': [0.4, 0.27], 'work-wet': [0.4, 0.27], 'work-washing': [0.4, 0.27],
  dial: [1, 1], danger: [0.4, 0.6], rubber: [0.6, 0.4], line: [0.6, 0.4], lift: [1.8, 0.6], stamp: [0.12, 0.042], 'plate-new-tower': [0.72, 0.17], 'plate-full': [0.42, 0.1],
  'plate-first-station': PLATE, 'plate-night-market': PLATE, 'plate-ladder-street': PLATE, 'plate-ward-9': PLATE,
} as const;
export type SignId = keyof typeof SIZES;
/** the scale of the dial: from here to there round the top, as an angle from +x (radians) */
export const SCALE = { nothing: (7 / 6) * Math.PI, full: -Math.PI / 6 } as const;
/** its middle; its face to +z, then turned by `yaw`; `flat`: it lies there to be read from above; `k`: so much bigger */
export interface Hung { at: readonly [number, number, number]; yaw?: number; flat?: boolean; k?: number }
const paints = new Map<SignId, THREE.MeshStandardNodeMaterial>();
const paint = (id: SignId): THREE.MeshStandardNodeMaterial => {
  let m = paints.get(id); if (m) return m; const brass = id === 'dial' || id.startsWith('plate'), ink = id === 'stamp';
  m = new THREE.MeshStandardNodeMaterial({ roughness: brass ? 0.4 : 0.62, metalness: brass ? 0.35 : 0, side: THREE.DoubleSide, ...(ink ? { transparent: true, depthWrite: false } : { alphaTest: 0.5 }) }); paints.set(id, m); const url = urls[`../../screens/art/${id.startsWith('work') ? '' : 'm5-'}${id}.webp`]; if (!url) throw new Error(`there is no sign m5-${id}`);
  // (no pictures in a test: then it stays plain)
  if (typeof document !== 'undefined' && typeof Image !== 'undefined') { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; }
  return m;
};
export function signs(id: SignId, all: readonly Hung[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(...SIZES[id]), paint(id), all.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  all.forEach((s, i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...s.at), q.setFromEuler(e.set(s.flat ? -Math.PI / 2 : 0, s.yaw ?? 0, 0, 'YXZ')), new THREE.Vector3(s.k ?? 1, s.k ?? 1, 1)))); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = `sign ${id}`; return mesh;
}
