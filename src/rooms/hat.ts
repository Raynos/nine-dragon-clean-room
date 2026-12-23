// The door of his room on the stair, a lamp beside it, and on it a straw hat with a piece cut out of its brim. Nobody says a word about it.
import * as THREE from 'three/webgpu';
import { openHome } from '../look/catalogue/home';
import { Green } from '../look/green/green';

/** hung flat on a door at `at` that looks `turn` (radians about y) */
function doorHat(at: THREE.Vector3Tuple, turn: number): THREE.Mesh {
  const CUT = 0.26, N = 48, g = new THREE.ConeGeometry(0.27, 0.13, N, 7, true, CUT, Math.PI * 2 - 2 * CUT), p = g.getAttribute('position'), c = new THREE.Color(), hue: number[] = [];
  // (plaited in rings, darker to the rim. The cut looks up to the left, where the door's lit window shines through it)
  for (let i = 0; i < p.count; i++) { const ring = Math.floor(i / (N + 1)); c.setHex([0x8a6a38, 0x6d4f27, 0x94713f][(ring + (i % 2)) % 3]!).multiplyScalar(1 - ring * 0.05); hue.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(hue, 3)); g.rotateX(Math.PI / 2).rotateZ(-2.1);
  const m = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); m.position.set(...at); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; m.name = 'the hat on his door'; return m;
}
/** all three, on a wall that looks `turn` (degrees); `at` is the middle of the door's foot on that wall */
export async function hatDoor(at: THREE.Vector3Tuple, turn: number): Promise<THREE.Group> {
  const home = await openHome(), g = new Green(), group = new THREE.Group(), a = turn * Math.PI / 180, [x, y, z] = at, out = (d: number, up: number, along = 0): THREE.Vector3Tuple => [x + Math.sin(a) * d + Math.cos(a) * along, y + up, z + Math.cos(a) * d - Math.sin(a) * along];
  g.at(out(0.03, 0), turn, () => home.put(g, 'house-door', { near: 1 })); g.at(out(0.03, 2.45, 0.95), turn, () => home.put(g, 'door-lamp', { near: 1 }));
  const m = home.mesh(g); m.castShadow = m.receiveShadow = true; group.add(m, doorHat(out(0.3, 1.66), a)); group.name = 'his door'; return group;
}
