// What there is to find on her street: the view down to the river, and what somebody hid who then didn't leave.
import type { Finds } from '../../zone/finds';
import { ROAD, gate, on, type V2 } from './where';

const lies = ([x, z]: V2, turn: number) => ({ on: { at: { x, y: ROAD + 0.05, z }, facing: turn * Math.PI / 180 } });
export const finds: Finds = {
  views: [{ id: 'over the river', name: 'The river from above', ...lies(on(6.2, -3.2), 69.5), from: 110 * Math.PI / 180, to: 20 * Math.PI / 180, shows: 60, down: 0.5 }],
  hidden: [{ id: 'beside her house', look: 'valise', paint: 'green', ...lies(on(4, -6.2), 30), holds: { pockets: 11 } }, { id: 'before the gate', look: 'kitbag', paint: 'olive', ...lies(gate(2, 0.8), 60), holds: { base: 'plate-coat', grade: 2 } }],
};
