// What there is to find on Coffin Row, and where one looks out from. Two lie where only somebody comes who went through the homes.
import type { Finds } from '../../zone/finds';
import { on, out, type Road, TURN } from './where';

const RAD = Math.PI / 180, OUT = 90 * RAD, HOME = -90 * RAD, SOUTH = 0, NORTH = Math.PI;
const at = (road: Road, z: number, away: number, facing: number) => ({ on: { at: on(road, z, away, .05), facing } }), inside = (x: number, y: number, z: number, facing: number) => ({ on: { at: out(x, y, z), facing: TURN + facing } });
export const finds: Finds = {
  views: [{ id: 'row', name: 'Nine hundred lamps', ...at('high', -79, 1.7, OUT), from: 20 * RAD, to: 165 * RAD, shows: 70, down: .35 },
    // from the highest roof, over the racks and down the gorge
    { id: 'top-roof', name: 'Over the last rack', on: { at: { x: -90.75, y: 166.42, z: -76.55 }, facing: 100 * RAD }, from: 20 * RAD, to: 170 * RAD, shows: 80, down: .3 }],
  hidden: [
    // in the homes: at the foot of her bed on the second floor, and in the top room behind the cupboard's corner
    { id: 'menders-bed', look: 'parcels', ...inside(-1, 2.75, 1.05, Math.PI), holds: { pockets: 6 } }, { id: 'night-worker', look: 'valise', paint: 'green', ...inside(1.1, 5.37, 3.6, Math.PI), holds: { base: 'step-boots', grade: 2 } },
    // on the lower road: past the last rack in the north, and behind the cable crew
    { id: 'north-corner', look: 'satchel', ...at('low', -122.8, -1.4, HOME), holds: { pockets: 6 } }, { id: 'emptied', look: 'kitbag', paint: 'olive', ...at('low', -51.4, 1.7, SOUTH), holds: { base: 'reed-hat', grade: 2 } },
    // on the upper one: in the gap beside the stack of three, and at the far end
    { id: 'between', look: 'bundle', paint: 'red', ...at('high', -73.2, -1.5, HOME), holds: { pockets: 5 } }, { id: 'north-end', look: 'red-chest', ...at('high', -123, 1.6, NORTH), holds: { pockets: 8 } },
    // and up on that roof, against the rock
    { id: 'top-roof', look: 'iron-chest', on: { at: { x: -91.95, y: 166.42, z: -76.7 }, facing: 90 * RAD }, holds: { base: 'plate-coat', grade: 3 } },
  ],
};
