// What there is to find in Sparrow Town's first street, and where one looks out from: at the rail past the
// seven at their supper, back on their faces and out over the drop. (Not by the arrival: there the telescope stands before them in the first picture he has).
import type { Finds, Hidden } from '../../zone/finds';
import { NORTH, OUT, ROCK, spot } from './where';

const RAD = Math.PI / 180;
/** s along the street, q out to the drop, the way it faces: into the open */
const on = (s: number, q: number, facing: number, up = .05): Pick<Hidden, 'on'> => { const [x, y, z] = spot(s, q, up); return { on: { at: { x, y, z }, facing: facing * RAD } }; };
export const finds: Finds = {
  views: [{ id: 'supper', name: 'The supper beam', ...on(11.1, 1.75, OUT - 45), from: (OUT - 70) * RAD, to: (OUT + 45) * RAD, shows: 90, down: .16 }],
  hidden: [
    { id: 'kegs', look: 'satchel', ...on(23.6, -4.4, ROCK), holds: { pockets: 14 } },
    // beside the bench at the arrival: whoever sat there went to work without it
    { id: 'bench', look: 'shoulder-bag', ...on(2.7, -2.2, OUT), holds: { pockets: 6 } },
    // between the hammocks; before a shut door, for somebody who has gone; and in the corner by the bead table
    { id: 'hammocks', look: 'kitbag', ...on(28.5, -5.45, OUT), holds: { base: 'step-boots', grade: 2 } },
    { id: 'door', look: 'parcels', ...on(38.2, -2.25, OUT), holds: { pockets: 8 } },
    { id: 'beads', look: 'valise', ...on(32.3, -5.45, OUT), holds: { pockets: 11 } },
    // past the strip crew, behind the cable drum at the very end
    { id: 'drum', look: 'red-chest', ...on(58, -2.15, NORTH), holds: { base: 'reed-hat', grade: 3 } },
  ],
};
