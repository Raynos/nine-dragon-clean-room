// What there is to find on the Kite Roofs, and where one looks out from: nothing of it is reached on foot from the street.
import type { Finds } from '../../zone/finds';
import { WALK, ridge } from './ridge';
import { ENGINE, NET, houseOf } from './where';

const roof = (id: string, dx: number, dz: number, facing: number) => { const h = houseOf(id); return { on: { at: { x: h.x + dx, y: h.top + .05, z: h.z + dz }, facing } }; };
export const finds: Finds = {
  // out between two of the engine's legs: the gardens, the roofs below, the sea
  views: [{ id: 'engine', name: 'Engine 4', on: { at: { x: ENGINE.x + 2.7, y: ENGINE.deck + .05, z: ENGINE.z + 1.6 }, facing: 1.05 }, from: 2, to: .1, shows: 70, down: .3 }],
  hidden: [
    { id: 'high-roof', look: 'satchel', ...roof('b1', 3, -1.8, -2), holds: { pockets: 12 } },
    { id: 'by-the-gardens', look: 'bundle', paint: 'red', ...roof('e3', 2.6, -2.2, 2.4), holds: { pockets: 14 } },
    { id: 'in-the-net', look: 'valise', paint: 'green', on: { at: { x: 163, y: NET + .05, z: -171.5 }, facing: Math.PI / 2 }, holds: { pockets: 16 } },
    // at the ridge's far end, past the watch; behind the kite cutters' backs; and on the roof before the red bridge
    { id: 'ridge-end', look: 'kitbag', paint: 'olive', on: { at: { x: ridge(-221.6), y: WALK + .05, z: -221.6 }, facing: Math.PI }, holds: { pockets: 20 } },
    { id: 'cutters-case', look: 'long-case', on: { at: { x: 198.5, y: 395.05, z: -129.7 }, facing: Math.PI }, holds: { pockets: 18 } },
    { id: 'under-the-red-bridge', look: 'cane-case', ...roof('b4', 2.8, 2.6, 0), holds: { pockets: 14 } },
  ],
};
