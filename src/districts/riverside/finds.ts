// What there is to find on the west quay. Half of it lies on the bar, where the river has left it: one has to come at low water, or wade.
import type { Finds } from '../../zone/finds';
import { lies } from './bar';
import { ROOF, gable } from './end-wall';
import { BANK, STREET, arcade, by, over } from './where';

const RAD = Math.PI / 180, bar = (z: number, out: number, turn: number) => ({ on: { at: by(z, out, lies(z, out) + 0.04), facing: over(z) + turn * RAD } }), quay = (z: number, out: number, turn: number) => ({ on: { at: by(z, out, STREET + 0.05), facing: over(z) + turn * RAD } });
const [x, z] = arcade(-99.3, 1.5);
export const finds: Finds = {
  // from the roofed bridge's end, down the river
  views: [{ id: 'roofed bridge', name: 'The river', on: { at: { x: -56.2, y: 67.82, z: -112 }, facing: over(-112) + 40 * RAD }, from: over(-112) + 100 * RAD, to: over(-112) + 10 * RAD, shows: 60, down: 0.2 },
    // from the roof at the row's end, 13 m up: the river, and the quay's lights along it
    // (midway between two aerials' wires: at each of them The Wall lets him listen, and that goes before a look)
    { id: 'row roof', name: 'Over the quay', on: { at: gable(6.75, -5.4, ROOF + 0.05), facing: 100 * RAD }, from: 30 * RAD, to: 172 * RAD, shows: 70, down: 0.25 }],
  hidden: [
    { id: 'under the arch', look: 'satchel', ...bar(-111.6, 5.6, 20), holds: { pockets: 9 } }, { id: 'broken pen', look: 'iron-chest', ...bar(-91.7, 2.7, -30), holds: { base: 'plate-coat', grade: 3 } }, { id: 'end of the bar', look: 'suitcase', paint: 'brown', ...bar(-84, 3.2, 60), holds: { pockets: 10 } },
    { id: 'keel up', look: 'bundle', paint: 'red', ...quay(-124.6, BANK + 6.4, 200), holds: { pockets: 8 } }, { id: 'under the steps', look: 'kitbag', paint: 'olive', ...quay(-109.7, BANK + 3, 90), holds: { base: 'roof-boots', grade: 2 } }, { id: 'between two houses', look: 'valise', paint: 'green', on: { at: { x, y: STREET + 0.05, z }, facing: over(-99.3) }, holds: { pockets: 9 } },
    // up on that roof, behind the aerials
    { id: 'row roof', look: 'red-chest', on: { at: { x: -76.4, y: ROOF + 0.05, z: -76.4 }, facing: 100 * RAD }, holds: { pockets: 12 } },
  ],
};
