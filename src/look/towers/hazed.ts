import type * as THREE from 'three/webgpu';

/**
 * Lays the scene's haze over towers of the kit. The kit (mesh.ts) leaves it off, for the rides reckon one of their own and hand it in as `far`. Whatever stands in the city takes the city's:
 * without it houses 170 m off stood black and sharp before a hill that was half gone in the haze (25 December 2026). Never both: then it counts twice.
 */
export function hazed<T extends THREE.Object3D>(towers: T): T {
  towers.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) (m as THREE.Material & { fog: boolean }).fog = true; }); return towers;
}
