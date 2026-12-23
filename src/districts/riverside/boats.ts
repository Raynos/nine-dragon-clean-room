// Boats that lie at the quay: they rise and fall with the river, and at low water those over the bar sit down on the gravel and lean.
import * as THREE from 'three/webgpu';
import { openDrownedMarket, type DrownedMarketName } from '../../look/catalogue/drowned-market';
import { Green } from '../../look/green/green';
import { lies } from './bar';
import { BANK, by, over } from './where';

/** along the quay, m from the river's middle, degrees off lying along it, and which way it leans when it is aground */
const LIE: readonly (readonly [name: DrownedMarketName, z: number, out: number, turn: number, leans: number])[] = [['market-boat', -108.5, BANK - 1.5, 4, 1], ['goods-boat', -101.6, BANK - 1.6, -5, -1], ['noodle-boat', -94.5, BANK - 1.5, 3, 1], ['market-boat', -81.4, BANK - 3.4, 28, -1], ['goods-boat', -105, -3.2, -8, 1]];
/** m it goes under */ const DRAWS = 0.12;
export interface Boats { group: THREE.Group; draw(t: number, y: number): void }
export async function boats(): Promise<Boats> {
  const group = new THREE.Group(); group.name = 'boats at the quay'; if (typeof document === 'undefined') return { group, draw() {} };
  const set = await openDrownedMarket(), made = new Map<DrownedMarketName, THREE.Mesh>(), of = (name: DrownedMarketName): THREE.Mesh => { let m = made.get(name); if (!m) { const g = new Green(); g.at([0, 0, 0], 0, () => set.put(g, name, { dirt: 0.7 })); m = set.mesh(g); made.set(name, m); } return m; };
  const all = LIE.map(([name, z, out, turn, leans]) => { const from = of(name), mesh = new THREE.Mesh(from.geometry, from.material), p = by(z, out); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(p.x, 0, p.z); mesh.rotation.order = 'YXZ'; mesh.rotation.y = over(z) + Math.PI / 2 + turn * Math.PI / 180; group.add(mesh); return { mesh, ground: lies(z, out), leans, k: z }; });
  return { group, draw(t, y) { for (const { mesh, ground, leans, k } of all) { const swims = y - DRAWS, dry = Math.min(1, Math.max(0, (ground - swims) / 0.12)); mesh.position.y = Math.max(ground, swims) + (1 - dry) * 0.018 * Math.sin(t * 0.9 + k); mesh.rotation.z = dry * leans * 0.1 + (1 - dry) * 0.02 * Math.sin(t * 0.7 + k * 1.3); mesh.rotation.x = (1 - dry) * 0.008 * Math.sin(t * 0.53 + k); } } };
}
