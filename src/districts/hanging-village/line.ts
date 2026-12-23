// "A new line": the race of the Hanging Village. Before a new rope is hung somebody runs the way it will take, from the last door of the first row up to
// the head of the stair: along the planks, by two green lanterns from row to row, and up the stair. Whoever has no hook at hand can take the stair all the way.
import type { Gate } from '../../life/dash';
import type { Post, RaceAt } from '../../life/race-posts';
import { LANDINGS, floorOf } from './where';

const STANDS = 1.45, NORTH = Math.PI, SOUTH = 0;
const gate = (x: number, floor: number, z: number, yaw: number, r = 1.6): Gate => ({ at: { x, y: floor + STANDS, z }, r, yaw });
/** a post at the edge of that row, and how far along he comes down */
const post = (id: string, row: number, x: number, z: number, down: readonly [x: number, z: number], high = 4.3): Post => ({ id: `line-${id}`, at: { x, y: floorOf(row), z }, arm: [1.4, 0], land: { x: down[0], y: floorOf(row), z: down[1] }, high });
export const LINE_RACE: RaceAt = {
  course: {
    id: 'hanging-village-line', name: 'A new line', start: { x: -175.6, y: floorOf(0) + .05, z: -95 }, facing: NORTH,
    gates: [
      gate(-174.9, floorOf(0), -104.2, NORTH), gate(-174.45, floorOf(0), -117.4, NORTH), gate(-174.4, floorOf(1), -119.6, NORTH), gate(-174.9, floorOf(2), -123.4, NORTH),
      // the stair's landing over the third row, and the planks at its head
      gate(LANDINGS[5]!.x + .7, LANDINGS[5]!.y, LANDINGS[5]!.z, NORTH), gate(-175.6, floorOf(4), -118.8, SOUTH, 1.7),
    ],
    /* (by keys 17.6 s, three of them lost to a hook that bit at the second press) */ medals: { gold: 19, silver: 25, bronze: 38 },
  },
  // (both beside the stair: along the rows a tin roof hangs over the planks, and no line goes up past it. Each hangs ahead of whoever runs north: one straight over him is not offered. Each hangs a metre higher than
  //  in other races, and he comes down deep in the row, so that he is high enough where he crosses the rail; south of the counters, and not at the stair's foot: the roof of the mender's stall stops him there in the air. The upper one hangs north of the lower row's roof, so that he sees it from that row's open end)
  stands: STANDS, posts: [post('second', 1, -173.85, -121.2, [-175.8, -118.2]), post('third', 2, -173.75, -123.2, [-175.8, -117.8], 4.7)], by: [null, null, 'line-second', 'line-third', null, null], ahead: 2, prize: 'roof-boots',
};
/** false: it is offered to nobody. (Run by the keys on 23 December 2026: tools/walks/hanging-village.mjs) */
export const TRIED: boolean = true;
