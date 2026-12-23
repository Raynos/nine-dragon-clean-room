// What there is to find in the first garden, and where one looks out from.
import type { Finds } from '../../zone/finds';
import { TOP, Y } from './where';

const on = (x: number, z: number, turn: number, y: number = Y) => ({ on: { at: { x, y: y + .05, z }, facing: turn * Math.PI / 180 } }), WEST = -Math.PI / 2;
export const finds: Finds = {
  // beside the telescope, over the whole valley
  views: [{ id: 'balustrade', name: 'The long balustrade', ...on(207.9, -135.9, -90), from: WEST + 1.1, to: WEST - 1.1, shows: 60, down: .2 }],
  hidden: [
    // behind the pine by the white wall; behind the guards, at the wall of the garden stair; and up on the landing
    { id: 'wall', look: 'bundle', paint: 'grey', ...on(224.7, -116.8, 200), holds: { pockets: 6 } },
    { id: 'stair', look: 'satchel', ...on(232.5, -133.4, -90), holds: { pockets: 8 } },
    { id: 'landing', look: 'red-chest', ...on(234.1, -119, 215, TOP), holds: { pockets: 12 } },
    // beside the way on the footbridge's pillar, under the small roof; and in the garden's south-west corner, a gardener's own
    { id: 'pillar', look: 'satchel', ...on(227.1, -90.2, -85, TOP), holds: { pockets: 9 } },
    { id: 'corner', look: 'sack', ...on(207.5, -142, 225), holds: { base: 'reed-hat', grade: 3 } },
    // in the far corner of the last lawn, behind the tall pine
    { id: 'last', look: 'bundle', paint: 'grey', ...on(245.4, -30.4, -135, 422), holds: { pockets: 10 } },
  ],
};
