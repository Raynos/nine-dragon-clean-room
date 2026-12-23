// What there is to find on Station Road, and where one looks out from. The road's own places are given along it and across to the cliff (things.ts `on`).
import type { Finds } from '../../zone/finds';
import { on } from './things';

const road = (along: number, across: number, turn: number) => { const [x, y, z] = on(along, across, .05).at; return { on: { at: { x, y, z }, facing: turn } }; };
const up = (x: number, y: number, z: number, facing: number) => ({ on: { at: { x, y: y + .05, z }, facing } });
const WEST = -Math.PI / 2;
/** the station's flat roof over its front, and the stair's second landing (m). The city's own ledge at 258.1 behind the southern homes is no roof: the
 *  dressed houses stand higher, and he sinks into them */
const STATION = 259.57, LANDING = 260;
export const finds: Finds = {
  // on the station's roof, south of its name: over the road and the drop
  views: [{ id: 'station-roof', name: 'Station roof', ...up(188.2, STATION, 16.4, WEST), from: WEST + 1, to: WEST - 1, shows: 90, down: .25 }],
  hidden: [
    { id: 'station-roof', look: 'red-chest', ...up(188.4, STATION, 10, 0), holds: { base: 'reed-hat', grade: 2 } }, { id: 'landing', look: 'suitcase', paint: 'brown', ...up(191.4, LANDING, -16.4, WEST), holds: { pockets: 6 } },
    // on the road, by the railing over the drop and at the foot of the cliff
    { id: 'railing', look: 'satchel', ...road(36, -3.1, 1), holds: { pockets: 4 } }, { id: 'verge', look: 'bundle', paint: 'red', ...road(84, 4.9, -1), holds: { pockets: 4 } }, { id: 'arch', look: 'kitbag', paint: 'olive', ...road(111, -3, 1), holds: { base: 'step-boots', grade: 1 } },
  ],
};
