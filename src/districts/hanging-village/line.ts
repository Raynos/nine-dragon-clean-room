// "A new line": the race of the Hanging Village. Before a new rope is hung somebody runs the way it will take, from the last door of the first row up to
// the head of the stair: along the planks, by two irons from row to row, and up the stair. Whoever has no hook at hand can take the stair all the way.
import type { Gate } from '../../life/dash';
import type { RaceAt } from '../../life/race-posts';
import { LANDINGS, floorOf } from './where';

const STANDS = 1.45, NORTH = Math.PI, SOUTH = 0;
const gate = (x: number, floor: number, z: number, yaw: number, r = 1.6): Gate => ({ at: { x, y: floor + STANDS, z }, r, yaw });
export const LINE_RACE: RaceAt = {
  course: {
    id: 'hanging-village-line', name: 'A new line', start: { x: -175.6, y: floorOf(0) + .05, z: -95 }, facing: NORTH,
    gates: [
      gate(-174.9, floorOf(0), -104.2, NORTH), gate(-174.95, floorOf(1), -107.2, NORTH), gate(-174.45, floorOf(1), -117.6, NORTH), gate(-174.75, floorOf(2), -121, NORTH),
      // the stair's landing over the third row, and the planks at its head
      gate(LANDINGS[5]!.x + .7, LANDINGS[5]!.y, LANDINGS[5]!.z, NORTH), gate(-175.6, floorOf(4), -118.8, SOUTH, 1.7),
    ],
    medals: { gold: 26, silver: 34, bronze: 50 },
  },
  stands: STANDS, posts: [], by: Array.from({ length: 6 }, () => null), ahead: 2, prize: 'roof-boots',
};
/** false: nobody has run it by the keys yet, and it is offered to nobody (tools/walks/hanging-village.mjs turns it on for itself) */
export const TRIED: boolean = false;
