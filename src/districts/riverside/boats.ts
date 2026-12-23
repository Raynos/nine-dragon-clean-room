// What floats at the quay: it rises and falls with the river, and at low water what lies over the bar sits down on the gravel and leans.
import * as THREE from 'three/webgpu';
import { openDrownedMarket, type DrownedMarketName } from '../../look/catalogue/drowned-market';
import { DRAUGHT, openRiverside, type RiversideName } from '../../look/catalogue/riverside';
import { Green } from '../../look/green/green';
import { lantern } from '../../look/parts/parts';
import { Shape, type Paint } from '../../look/parts/shape';
import { ball } from '../../look/things/make';
import { P } from '../../look/hall/paints';
import { lies } from './bar';
import { BANK, STREET, by, over } from './where';

type Name = DrownedMarketName | RiversideName;
const OWN = new Set<Name>(Object.keys(DRAUGHT) as RiversideName[]);
/** along the quay, m from the river's middle, degrees off lying along it, and which way it leans when it is aground */
const LIE: readonly (readonly [name: Name, z: number, out: number, turn: number, leans: number])[] = [
  ['market-boat', -108.5, BANK - 1.5, 4, 1], ['goods-boat', -101.6, BANK - 1.6, -5, -1], ['noodle-boat', -122.6, BANK - 1.5, 3, 1], ['row-boat', -81.4, BANK - 3.4, 28, -1],
  // in the stream, and never aground: the ferry at the northern steps, two houses that float, a pen with fish in it
  ['river-ferry', -116.8, -1.6, 2, 0], ['house-boat', -88, -4.4, -3, 0], ['house-boat', -76.5, -4.4, 5, 0], ['fish-pen', -107.6, -4.8, 8, 0],
  // three that go out at night with lanterns, in the gap between the stalls: from the quay they are the river
  ['row-boat', -99, -1, 6, 0], ['row-boat', -94.4, -3.3, -8, 0], ['row-boat', -90, 0.6, 4, 0],
  // and one that lies at the bank in the same gap, with its man in it
  ['row-boat', -93.2, BANK - 1.5, 5, 1]];
const HIS = 11;
/** Boats with paper lanterns on a cord between two poles: which of LIE, half the way between the poles, how high the cord hangs (m), and how many. Each light in the water stands under one, and lower than it hangs: from the quay its true picture would lie under the edge. They are what lies in the water as rose and gold */
const FESTIVE = [[5, 3.7, 3, 6], [6, 3.7, 3, 6], [8, 1.45, 1.85, 4], [9, 1.45, 1.75, 4], [10, 1.45, 1.9, 4]] as const, ROSE = [1, 0.16, 0.2] as const, GOLD = [1, 0.5, 0.13] as const, CREAM: Paint = { scan: 'plain', tint: [1, 0.8, 0.55], glow: 1 };
export const GLOWS: readonly { at: readonly [number, number, number]; hue: readonly [number, number, number] }[] = FESTIVE.flatMap(([i, half, high, many]) => Array.from({ length: many }, (_, k) => { const [, z, out, turn] = LIE[i]!, along = half * ((2 * k + 1) / many - 1), p = by(z + along, out + along * Math.sin(turn * Math.PI / 180)); return { at: [p.x, STREET + 0.3, p.z] as const, hue: k % 2 ? GOLD : ROSE }; }));
function string(half: number, high: number, many: number): Shape {
  const s = new Shape(); for (const k of [-1, 1]) s.tube([[0, 0.3, k * half], [0.03, high * 0.6, k * half], [0, high + 0.08, k * (half + 0.05)]], 0.025, P.wood, 6); const sag = (z: number): number => high - 0.13 * (1 - (z / half) ** 2);
  s.tube(Array.from({ length: 9 }, (_, i): [number, number, number] => { const z = half * (i / 4 - 1); return [0, sag(z), z]; }), 0.008, P.wood, 4); for (let k = 0; k < many; k++) { const z = half * ((2 * k + 1) / many - 1); s.at([0, sag(z) - 0.34, z], 0, () => { lantern(s, { size: 0.15, colour: k % 2 ? GOLD : ROSE }); for (const x of [-1, 1]) ball(s, [x * 0.085, 0, 0], 0.075, CREAM, 7, 0.9); }); }
  // (a lamp of the city stands still, and these swim: their light is in the paper and in the water)
  s.lamps.length = 0; return s;
}
/** What the lanterns give their own three boats, or the hulls are black bars: at the middle of each, as high as the cord hangs */
export const HULLS = [8, 9, 10, HIS].map((i) => { const [, z, out] = LIE[i]!, p = by(z, out); return [p.x, STREET + 1.1, p.z] as const; });
/** a pole at the bow of his boat with one lantern on it */
function bow(): Shape {
  const s = new Shape(); s.tube([[0, 0.25, -1.35], [0.02, 1.2, -1.36], [0, 1.62, -1.3], [0, 1.7, -1.08]], 0.022, P.wood, 6); s.at([0, 1.34, -1.08], 0, () => { lantern(s, { size: 0.17, colour: GOLD }); for (const x of [-1, 1]) ball(s, [x * 0.095, 0, 0], 0.085, CREAM, 7, 0.9); }); s.lamps.length = 0; return s;
}
export interface Boats { /** where the boatman sits: it goes up and down with his boat */ man: { x: number; y: number; z: number }; /** the cords of lanterns, each on its boat */ strings: { shape: Shape; at(seconds: number, into: THREE.Matrix4): void }[]; group: THREE.Group; draw(t: number, y: number): void }
export async function boats(): Promise<Boats> {
  const group = new THREE.Group(); group.name = 'boats at the quay'; const sits = by(-92.5, BANK - 1.5), man = { x: sits.x, y: STREET, z: sits.z }; if (typeof document === 'undefined') return { group, man, strings: [], draw() {} };
  const [market, river] = await Promise.all([openDrownedMarket(), openRiverside()]), made = new Map<Name, THREE.Mesh>(), of = (name: Name): THREE.Mesh => { let m = made.get(name); if (!m) { const g = new Green(); g.at([0, 0, 0], OWN.has(name) ? 90 : 0, () => (OWN.has(name) ? river.put(g, name as RiversideName, { dirt: 0.7 }) : market.put(g, name as DrownedMarketName, { dirt: 0.7 }))); m = (OWN.has(name) ? river : market).mesh(g); made.set(name, m); } return m; };
  const all = LIE.map(([name, z, out, turn, leans]) => { const from = of(name), mesh = new THREE.Mesh(from.geometry, from.material), p = by(z, out); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(p.x, 0, p.z); mesh.rotation.order = 'YXZ'; mesh.rotation.y = over(z) + Math.PI / 2 + turn * Math.PI / 180; group.add(mesh); return { mesh, ground: leans ? lies(z, out) : -Infinity, leans, deep: OWN.has(name) ? DRAUGHT[name as keyof typeof DRAUGHT] : 0.12, k: z }; });
  const strings = FESTIVE.map(([i, half, high, many]) => ({ shape: string(half, high, many), at(_: number, into: THREE.Matrix4) { const { mesh } = all[i]!; mesh.updateMatrix(); into.copy(mesh.matrix); } })); strings.push({ shape: bow(), at(_: number, into: THREE.Matrix4) { const { mesh } = all[HIS]!; mesh.updateMatrix(); into.copy(mesh.matrix); } });
  return { group, man, strings, draw(t, y) { for (const { mesh, ground, leans, deep, k } of all) { const swims = y - deep, dry = Math.min(1, Math.max(0, (ground - swims) / 0.12)); mesh.position.y = Math.max(ground, swims) + (1 - dry) * 0.018 * Math.sin(t * 0.9 + k); mesh.rotation.z = dry * leans * 0.1 + (1 - dry) * 0.02 * Math.sin(t * 0.7 + k * 1.3); mesh.rotation.x = (1 - dry) * 0.008 * Math.sin(t * 0.53 + k); } man.y = all[HIS]!.mesh.position.y + 0.14; } };
}
