// What people use in the Hanging Village, out of its own art set (src/look/catalogue/hanging-village.ts): the rope maker's tools, what hangs under the floors,
// what stands in the yards and on the roofs across the gap. A group near him wears its fine form, one further off its flat one; the roofs are always flat.
import type * as THREE from 'three/webgpu';
import { openHangingVillage, type HangingVillageName } from '../../look/catalogue/hanging-village';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/parts/shape';
import { Stood } from '../kitchen-line/stood';
import { OUT, WASH, YARD } from './across';
import { ON_ROOFS } from './tops';
import { EAVE, SECOND, before } from './second';
import { KITCHEN as STALL } from './stall';
import { HOUSES, ROW, floorOf, topOf } from './where';

/** which group, what, where (its foot, or its top if it hangs), and to which side its front looks: 0 south, 90 out over the drop */
export type Put = readonly [string, HangingVillageName, V3, number];
const P = ROW + .03, U = ROW - .44, G = YARD + .06, EAVES = 2.5;
export const PUTS: readonly Put[] = [
  // the rope makers' planks between the stair and the first house
  ['work', 'rope-wheel', [-173.92, P, -122.6], 0], ['work', 'rope-bench', [-175.5, P, -120.3], 90],
  ...[-121.7, -118.95, -118.45].map((z): Put => ['work', 'rope-hank', [-175.52, P + 2.05, z], 90]),
  ['work', 'rope-coil', [-175.05, P, -117.95], 20], ['path', 'rope-coil', [-174.05, P, -131.5], 200], ['path', 'hemp-bale', [-174, P, -130.35], 90],
  // under the floors, beside the hanging walk and never over its boards
  ['under', 'hand-winch', [-175.35, U, -108.9], 90], ['under', 'food-safe', [-175.1, U, -114.1], 90], ['under', 'food-safe', [-176.45, U, -98.2], 90],
  ...[-110.7, -106.7, -100.2].map((z, i): Put => ['under', 'pulley-block', [[-173.2, -173.55, -174.35][i]!, U, z], 90]), ['under', 'carry-basket', [-172.58, U - .5, -112.9], 0],
  // under the eaves of two houses
  ['path', 'dried-fish-bar', [-174.35, P + EAVES, -103.2], 90], ['upper', 'dried-fish-bar', [-174, floorOf(1) + .03 + EAVES, -115.2], 90],
  // the kitchen at the head of the stair: two flames, a kettle, fish under the roof, water behind
  ['stall', 'gas-stove', [-175.12, STALL.y + STALL.top, -121.75], 90], ['stall', 'gas-stove', [-175.12, STALL.y + STALL.top, -120.62], 90], ['stall', 'kettle', [-175.12, STALL.y + STALL.top + .24, -120.75], 60], ['stall', 'buckets', [-175.72, STALL.y, -119.7], 90],
  // the yards: at the lit shed somebody has cooked; pump, hens and wood behind the next one; the shrine looks at whoever comes from Gold Street
  ['yard', 'cane-chair', [-172.3, G, -134.4], -25], ['yard', 'gas-stove', [-171.6, G, -134.8], 0], ['yard', 'kettle', [-171.55, G + .24, -134.8], 40],
  ['yard', 'hand-pump', [-169.9, G, -127.9], 200], ['yard', 'buckets', [-169.1, G, -127.5], 0], ['yard', 'hen-coop', [-166.9, G, -125.4], 270], ['yard', 'firewood', [-169.2, G, -134.55], 180], ['yard', 'bamboo-bundle', [-172.75, G, -124], 90],
  ['foot', 'street-shrine', [-165.1, G, -151.6], 270], ['foot', 'offering', [-166.1, G, -151.6], 270], ['foot', 'wheelbarrow', [-170.9, G, -155.2], 35], ['foot', 'buckets', [-172.6, G, -149.9], 0],
];
/** What a rope maker hangs on his own side wall: coils on pegs, and a tall hank behind them. Which house, and which side: 1 north, -1 south. The way along the row passes there */
const PEGS: readonly (readonly [string, 1 | -1])[] = [['v63', 1], ['v61', 1], ['v30', -1], ['v51', 1]];
const ROPES_OUT: readonly Put[] = PEGS.flatMap(([id, e]): Put[] => { const h = HOUSES.find((q) => q.id === id)!, z = h.z - e * (h.wide / 2 - .15 + .012), turn = 90 + e * 90; return [[`pegs ${id}`, 'rope-pegs', [h.x + .6, topOf(h) + .8, z], turn], [`pegs ${id}`, 'rope-hank-tall', [h.x - .35, topOf(h) + 2.35, z - e * .12], turn]]; });
/** the washing across the gap, always in its simple form */
const BLOWN = WASH.map(([x, y, z]) => ['blown-wash', x - OUT, y - .71, z, 270] as const);
/** the second street's kitchens: house, thing, along its front from the middle (away from the door), out from its middle, over its floor, turned */
const KITCHEN: readonly (readonly [string, HangingVillageName, number, number, number, number])[] = [
  ['b1h0', 'gas-stove', .55, 1.52, .42, 90], ['b1h0', 'kettle', .7, 1.52, .66, 60], ['b1h0', 'food-safe', -.6, 2.3, -.44, 90], ['b1h0', 'dried-fish-bar', 0, 2.75, EAVE, 90], ['b0h0', 'dried-fish-bar', .7, 2.75, EAVE, 90], ['b0h0', 'cane-chair', .5, 1.55, .03, 90], ['b0h0', 'buckets', 1.2, 1.5, .03, 0],
  ['b2h0', 'dried-fish-bar', 0, 2.75, EAVE, 90], ['b2h0', 'firewood', .1, 1.52, .03, 90], ['b2h1', 'dried-fish-bar', .9, 2.75, EAVE, 90], ['b2h1', 'dried-fish-bar', -.6, 2.75, EAVE, 90], ['b1h1', 'cane-chair', .3, 1.55, .03, 90], ['b1h1', 'food-safe', 0, 2.3, -.44, 90], ['b0h1', 'dried-fish-bar', .2, 2.75, EAVE, 90],
  ['b1h2', 'cane-chair', 1.1, 1.55, .03, 90], ['b0h2', 'carry-basket', -.3, 3.55, -.3, 0], ['b2h2', 'dried-fish-bar', 0, 2.75, EAVE, 90], ['b2h2', 'hand-winch', .5, 2.7, -.44, 90],
];
export const KITCHENS: readonly Put[] = KITCHEN.map(([id, name, along, out, up, turn]) => { const [x, y, z] = before(SECOND.find((h) => h.id === id)!, along, out); return [`kitchen ${id.slice(2)}`, name, [x, y - .03 + up, z], turn]; });
/** all of it, as soon as the set is there. Without it the village stands as before */
export async function things(): Promise<{ things: THREE.Object3D[]; see: (eye: { x: number; y: number; z: number }) => void }> {
  try {
    const props = await openHangingVillage(), stood = new Stood(), far = new Green(); for (const [group, name, at, turn] of [...PUTS, ...ROPES_OUT, ...KITCHENS]) stood.put(group, props, name, at, turn);
    for (const [name, x, y, z, turn] of [...ON_ROOFS, ...BLOWN]) far.at([x, y, z], turn, () => { props.put(far, name, { near: 0 }); });
    const roofs = props.mesh(far); roofs.castShadow = false; return { things: [await stood.done(), roofs], see: (eye) => stood.see(eye) };
  } catch (e) { console.warn('the village\'s things did not come', e); return { things: [], see: () => {} }; }
}
