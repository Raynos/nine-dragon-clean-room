// Mission 18: small things that move by themselves: a bottle of soy milk, the bowl with the gold rim, an orange. Each stands on its foot at its own middle.
import * as THREE from 'three/webgpu';

const plain = (color: number, roughness: number, metalness = 0): THREE.Material => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness });
function thing(name: string, parts: readonly (readonly [THREE.BufferGeometry, THREE.Material, number])[]): THREE.Group {
  const g = new THREE.Group(); g.name = name; for (const [geo, m, y] of parts) { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); } return g;
}
const turned = (points: readonly (readonly [number, number])[]): THREE.BufferGeometry => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 24);
/** as those beside the doors are (tower.ts, `bottle`) */
export const bottleThing = (): THREE.Group => thing('a bottle of soy milk', [[turned([[0, 0], [0.034, 0.002], [0.034, 0.125], [0.018, 0.17], [0.017, 0.2], [0, 0.2]]), plain(0xd9d2bd, 0.25), 0], [new THREE.CylinderGeometry(0.02, 0.02, 0.014, 14), plain(0x1d5a35, 0.5), 0.205]]);
/** Shing's: white, with a gold rim, and mended once */
export const bowl = (): THREE.Group => thing('the bowl with the gold rim', [[turned([[0, 0.004], [0.03, 0], [0.032, 0.012], [0.055, 0.03], [0.074, 0.066], [0.071, 0.066], [0.05, 0.034], [0, 0.018]]), plain(0xe9e4d6, 0.22), 0], [new THREE.TorusGeometry(0.0725, 0.0018, 6, 40).rotateX(Math.PI / 2), plain(0xc99a3a, 0.3, 0.9), 0.066]]);
export const orange = (): THREE.Group => thing('an orange', [[new THREE.SphereGeometry(0.036, 20, 14), plain(0xe0761a, 0.6), 0.035], [new THREE.CylinderGeometry(0.004, 0.005, 0.004, 6), plain(0x4a5a26, 0.8), 0.071]]);
