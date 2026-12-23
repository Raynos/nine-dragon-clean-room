// What floats at the quay: it rises and falls with the river, and at low water what lies over the bar sits down on the gravel and leans.
import * as THREE from 'three/webgpu';
import { openDrownedMarket, type DrownedMarketName } from '../../look/catalogue/drowned-market';
import { DRAUGHT, openRiverside, type RiversideName } from '../../look/catalogue/riverside';
import { lanterns } from '../../look/doors/fronts';
import { Green } from '../../look/green/green';
import { Shape } from '../../look/parts/shape';
import { P } from '../../one/m4/paints';
import { lies } from './bar';
import { BANK, STREET, by, over } from './where';

type Name = DrownedMarketName | RiversideName;
const OWN = new Set<Name>(Object.keys(DRAUGHT) as RiversideName[]);
/** along the quay, m from the river's middle, degrees off lying along it, and which way it leans when it is aground */
const LIE: readonly (readonly [name: Name, z: number, out: number, turn: number, leans: number])[] = [
  ['market-boat', -108.5, BANK - 1.5, 4, 1], ['goods-boat', -101.6, BANK - 1.6, -5, -1], ['noodle-boat', -94.5, BANK - 1.5, 3, 1], ['row-boat', -81.4, BANK - 3.4, 28, -1],
  // in the stream, and never aground: the ferry at the northern steps, two houses that float, a pen with fish in it
  ['river-ferry', -116.8, -1.6, 2, 0], ['house-boat', -88, -4.4, -3, 0], ['house-boat', -76.5, -4.4, 5, 0], ['fish-pen', -107.6, -4.8, 8, 0]];
/** (each light in the water stands under a lantern that burns, src/look/doors/fronts.ts: every sixth is out) Boats with paper lanterns on a cord between two poles: which of LIE, half the way between the poles, and how high the cord hangs (m). They are what lies in the water as rose and gold */
const FESTIVE = [[2, 2.2, 2.35], [5, 3.7, 3], [6, 3.7, 3]] as const;
export const GLOWS: readonly { at: readonly [number, number, number]; hue: readonly [number, number, number] }[] = FESTIVE.flatMap(([i, half]) => (half > 3 ? [[-0.57, 0], [0.57, 1]] : [[-0.4, 0], [0.4, 1]]).map(([k, n]) => { const [, z, out] = LIE[i]!, p = by(z + half * k!, out); return { at: [p.x, STREET + 1.7, p.z] as const, hue: n ? [1, 0.2, 0.2] as const : [1, 0.55, 0.2] as const }; }));
function string(i: number, half: number, high: number): Shape {
  const s = new Shape(); for (const k of [-1, 1]) s.tube([[0, 0.3, k * half], [0.03, high * 0.6, k * half], [0, high + 0.08, k * (half + 0.05)]], 0.025, P.wood, 6); lanterns(s, [0, high, -half], [0, high, half], { seed: 3 + i, count: half > 3 ? 7 : 5 });
  // (a lamp of the city stands still, and these swim: their light is in the paper and in the water)
  s.lamps.length = 0; return s;
}
export interface Boats { /** the cords of lanterns, each on its boat */ strings: { shape: Shape; at(seconds: number, into: THREE.Matrix4): void }[]; group: THREE.Group; draw(t: number, y: number): void }
export async function boats(): Promise<Boats> {
  const group = new THREE.Group(); group.name = 'boats at the quay'; if (typeof document === 'undefined') return { group, strings: [], draw() {} };
  const [market, river] = await Promise.all([openDrownedMarket(), openRiverside()]), made = new Map<Name, THREE.Mesh>(), of = (name: Name): THREE.Mesh => { let m = made.get(name); if (!m) { const g = new Green(); g.at([0, 0, 0], OWN.has(name) ? 90 : 0, () => (OWN.has(name) ? river.put(g, name as RiversideName, { dirt: 0.7 }) : market.put(g, name as DrownedMarketName, { dirt: 0.7 }))); m = (OWN.has(name) ? river : market).mesh(g); made.set(name, m); } return m; };
  const all = LIE.map(([name, z, out, turn, leans]) => { const from = of(name), mesh = new THREE.Mesh(from.geometry, from.material), p = by(z, out); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(p.x, 0, p.z); mesh.rotation.order = 'YXZ'; mesh.rotation.y = over(z) + Math.PI / 2 + turn * Math.PI / 180; group.add(mesh); return { mesh, ground: leans ? lies(z, out) : -Infinity, leans, deep: OWN.has(name) ? DRAUGHT[name as keyof typeof DRAUGHT] : 0.12, k: z }; });
  const strings = FESTIVE.map(([i, half, high]) => ({ shape: string(i, half, high), at(_: number, into: THREE.Matrix4) { const { mesh } = all[i]!; mesh.updateMatrix(); into.copy(mesh.matrix); } }));
  return { group, strings, draw(t, y) { for (const { mesh, ground, leans, deep, k } of all) { const swims = y - deep, dry = Math.min(1, Math.max(0, (ground - swims) / 0.12)); mesh.position.y = Math.max(ground, swims) + (1 - dry) * 0.018 * Math.sin(t * 0.9 + k); mesh.rotation.z = dry * leans * 0.1 + (1 - dry) * 0.02 * Math.sin(t * 0.7 + k * 1.3); mesh.rotation.x = (1 - dry) * 0.008 * Math.sin(t * 0.53 + k); } } };
}
