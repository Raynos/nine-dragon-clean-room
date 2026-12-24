// What was made elsewhere and stands or swims here: the wares, tanks and pumps on the flat boats, in one draw, and the small boats beside them, which rise and fall a little.
import * as THREE from 'three/webgpu';
import { openDrownedMarket, type DrownedMarketName } from '../../look/catalogue/drowned-market';
import { Green } from '../../look/green/green';
import { DECK, SMALL, STANDS, TABLES, WATER } from './where';

/** lying about on the decks and hung on the masts: what, where, how high over the deck, and its turn */
const ABOUT: readonly (readonly [name: DrownedMarketName, x: number, z: number, up: number, turn: number])[] = [
  ['fish-crate', -5.6, -85.9, 0, 80], ['fish-crate', -5.6, -85.9, .28, 74], ['fish-crate', -5.6, -90, 0, 95], ['buckets', -4.6, -89.2, 0, 20], ['fish-slab', -5.55, -86.6, 0, 10], ['market-scale', -3.42, -88.9, 1.75, -90], ['price-board', -4.4, -91.35, 0, 160],
  ['fish-crate', -2.7, -83, 0, 3], ['fish-crate', -2.7, -83, .28, -4], ['fish-crate', -3.3, -83.05, 0, 8], ['buckets', -5.4, -81.2, 0, 50], ['knee-lamp', -.3, -81.1, 0, 200],
  ['eel-trap', -1.8, -103.9, 0, 30], ['eel-trap', -1.75, -103.3, 0, 80], ['eel-trap', -1.8, -103.6, .28, 55], ['diving-gear', -.2, -103.4, 0, 200], ['lifebuoy', -1.95, -99.4, 0, 90], ['net', .3, -101.9, .5, -90], ['buckets', -.2, -99.6, 0, 0],
  ['eel-trap', -5.6, -92.95, 0, 15], ['fish-crate', -3.9, -92.95, 0, 40], ['knee-lamp', -5.7, -95.3, 0, 20], ['buckets', -16.4, -103.5, 0, 90], ['fish-crate', -18.2, -100.4, 0, 88], ['fish-crate', -18.2, -99.8, 0, 92], ['knee-lamp', -16.4, -97.2, 0, 230],
];
export interface Things { things: THREE.Object3D[]; draw(seconds: number): void }
export async function things(): Promise<Things> {
  if (typeof document === 'undefined') return { things: [], draw() {} };
  const market = await openDrownedMarket(), g = new Green(), put = (name: DrownedMarketName, x: number, y: number, z: number, turn: number): void => g.at([x, y, z], turn, () => { market.put(g, name, { dirt: .5 }); });
  for (const [name, x, z, turn] of TABLES) put(name, x, DECK + .9, z, turn); for (const [name, x, z, turn] of STANDS) put(name, x, DECK, z, turn); for (const [name, x, z, up, turn] of ABOUT) put(name, x, DECK + up, z, turn);
  // (one hull of each kind, drawn as often as it swims)
  const made = new Map<string, THREE.Mesh>(), small = SMALL.map(([name, x, z, turn], k) => {
    let from = made.get(name); if (!from) { const one = new Green(); one.at([0, 0, 0], 0, () => { market.put(one, name, { dirt: .7 }); }); from = market.mesh(one); made.set(name, from); }
    const mesh = new THREE.Mesh(from.geometry, from.material); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(x, WATER - .12, z); mesh.rotation.order = 'YXZ'; mesh.rotation.y = turn * Math.PI / 180; mesh.name = 'small boat'; return { mesh, k: k * 1.7 };
  });
  return { things: [market.mesh(g), ...small.map((q) => q.mesh)], draw(t) { for (const { mesh, k } of small) { mesh.position.y = WATER - .12 + .02 * Math.sin(t * .9 + k); mesh.rotation.z = .022 * Math.sin(t * .7 + k * 1.3); mesh.rotation.x = .008 * Math.sin(t * .55 + k); } } };
}
