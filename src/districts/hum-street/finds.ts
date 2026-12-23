// What there is to find on Hum Street's first street and its landing, and where one looks out from. `s` and `out` as in where.ts.
import type { Finds } from '../../zone/finds';
import { ROOF } from './ends';
import { LANDING, spot } from './where';

const RAD = Math.PI / 180;
/** `turn` as on the card: 0 on towards the hall, 180 back to the bridge, 90 at the workshops, -90 over the drop */
const on = (s: number, out: number, up: number, turn: number) => { const [x, y, z] = spot(s, out, up + .05); return { on: { at: { x, y, z }, facing: turn * RAD } }; };
export const finds: Finds = {
  views: [{ id: 'kiu-roof', name: 'Umbrella roof', ...on(-6.2, -1.8, ROOF, -90), from: -150 * RAD, to: -20 * RAD, shows: 70, down: .3 }],
  hidden: [
    // on the landing: behind the bench where one waits, by the transformers' line, and up on her roof
    { id: 'shelter', look: 'satchel', ...on(-6.1, 8.7, LANDING.up, 0), holds: { pockets: 4 } }, { id: 'transformers', look: 'kitbag', paint: 'olive', ...on(-9.9, 4.2, LANDING.up, 200), holds: { base: 'reed-hat', grade: 2 } }, { id: 'kiu-roof', look: 'parcels', ...on(-9.6, -3.5, ROOF, 60), holds: { pockets: 8 } },
    // in the street, on the railing's side: behind the heap of old sets, between the pots after the gap, and in the hall door's corner
    { id: 'heap', look: 'valise', paint: 'green', ...on(8.5, 2.95, 0, -60), holds: { pockets: 5 } }, { id: 'drum', look: 'bundle', paint: 'red', ...on(30.9, 2.9, 0, -40), holds: { pockets: 6 } }, { id: 'hall', look: 'red-chest', ...on(44.4, 3.2, 0, 180), holds: { base: 'step-boots', grade: 2 } },
  ],
};
