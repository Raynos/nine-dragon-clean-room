// What floats at the quay: it rises and falls with the river, and at low water what lies over the bar sits down on the gravel and leans.
import * as THREE from 'three/webgpu';
import { openDrownedMarket, type DrownedMarketName } from '../../look/catalogue/drowned-market';
import { DRAUGHT, openRiverside, type RiversideName } from '../../look/catalogue/riverside';
import { Green } from '../../look/green/green';
import { lies } from './bar';
import { BANK, by, over } from './where';

type Name = DrownedMarketName | RiversideName;
const OWN = new Set<Name>(Object.keys(DRAUGHT) as RiversideName[]);
/** along the quay, m from the river's middle, degrees off lying along it, and which way it leans when it is aground */
const LIE: readonly (readonly [name: Name, z: number, out: number, turn: number, leans: number])[] = [
  ['market-boat', -108.5, BANK - 1.5, 4, 1], ['goods-boat', -101.6, BANK - 1.6, -5, -1], ['noodle-boat', -94.5, BANK - 1.5, 3, 1], ['row-boat', -81.4, BANK - 3.4, 28, -1],
  // in the stream, and never aground: the ferry at the northern steps, two houses that float, a pen with fish in it
  ['river-ferry', -116.8, -1.6, 2, 0], ['house-boat', -96, -4.6, -3, 0], ['house-boat', -76.5, -4.4, 5, 0], ['fish-pen', -103.6, -5, 8, 0]];
export interface Boats { group: THREE.Group; draw(t: number, y: number): void }
export async function boats(): Promise<Boats> {
  const group = new THREE.Group(); group.name = 'boats at the quay'; if (typeof document === 'undefined') return { group, draw() {} };
  const [market, river] = await Promise.all([openDrownedMarket(), openRiverside()]), made = new Map<Name, THREE.Mesh>(), of = (name: Name): THREE.Mesh => { let m = made.get(name); if (!m) { const g = new Green(); g.at([0, 0, 0], OWN.has(name) ? 90 : 0, () => (OWN.has(name) ? river.put(g, name as RiversideName, { dirt: 0.7 }) : market.put(g, name as DrownedMarketName, { dirt: 0.7 }))); m = (OWN.has(name) ? river : market).mesh(g); made.set(name, m); } return m; };
  const all = LIE.map(([name, z, out, turn, leans]) => { const from = of(name), mesh = new THREE.Mesh(from.geometry, from.material), p = by(z, out); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(p.x, 0, p.z); mesh.rotation.order = 'YXZ'; mesh.rotation.y = over(z) + Math.PI / 2 + turn * Math.PI / 180; group.add(mesh); return { mesh, ground: leans ? lies(z, out) : -Infinity, leans, deep: OWN.has(name) ? DRAUGHT[name as keyof typeof DRAUGHT] : 0.12, k: z }; });
  return { group, draw(t, y) { for (const { mesh, ground, leans, deep, k } of all) { const swims = y - deep, dry = Math.min(1, Math.max(0, (ground - swims) / 0.12)); mesh.position.y = Math.max(ground, swims) + (1 - dry) * 0.018 * Math.sin(t * 0.9 + k); mesh.rotation.z = dry * leans * 0.1 + (1 - dry) * 0.02 * Math.sin(t * 0.7 + k * 1.3); mesh.rotation.x = (1 - dry) * 0.008 * Math.sin(t * 0.53 + k); } } };
}
