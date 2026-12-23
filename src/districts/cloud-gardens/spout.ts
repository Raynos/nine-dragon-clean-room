// The jet of water at the spout, a thing of its own: he can stop it, and then nothing is heard in the garden but the shears.
import * as THREE from 'three/webgpu';
import { RILL, Y } from './where';

/** what the garden calls it (Ground.levers) */ export const SPOUT = 'cloud-gardens.spout';
/** where he stands to do it: on the way before the basin */ export const AT = { x: RILL.x1 + .35, y: Y + .05, z: RILL.z + .95 } as const;
export function jet(): THREE.Mesh {
  const x = RILL.x1 + .35, way = new THREE.CatmullRomCurve3([[.13, .81], [.05, .6], [.02, .34]].map(([a, y]) => new THREE.Vector3(x + a!, Y + y!, RILL.z))), m = new THREE.Mesh(new THREE.TubeGeometry(way, 8, .011, 6), new THREE.MeshStandardNodeMaterial({ color: 0xbfd0d8, roughness: .08, metalness: 0 }));
  m.name = 'spout'; m.castShadow = false; return m;
}
