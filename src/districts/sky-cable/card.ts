// W20: the sky cable between Engine Row and the tea terraces of Cloud Gardens. (The ten lines of the district are in ../cloud-gardens.) What is true only here: in a minute and a half one sees every
// place one has walked through, from above, all at once, and nobody is in a hurry.
import type { Mark } from '../../../pages/one/types';
import type { Box, Card } from '../../zone/city/district';
import { on, type Deck } from '../mill-roofs/plan';
import { STANDS } from './gap';
import { CABIN, END, GATES, LINE, ROW, TEA, TOP, TURN } from './where';

const spot = (d: Deck, x: number, z: number, turn: number): Mark => { const [X, Y, Z] = on(d, x, z, .05); return { at: { x: X, y: Y, z: Z }, facing: (TURN + turn) * Math.PI / 180 }; }, R = 3.4;
/** the way of the cabin, in boxes from corner to corner of its line */
const WAY: Box[] = LINE.slice(1).map((b, i) => { const a = LINE[i]!; return { min: { x: Math.min(a.x, b.x) - R, y: Math.min(a.y, b.y) - 1, z: Math.min(a.z, b.z) - R }, max: { x: Math.max(a.x, b.x) + R, y: Math.max(a.y, b.y) + 7, z: Math.max(a.z, b.z) + R } }; });
const BOX: Box = { min: { x: ROW.x - 1, y: Math.min(...LINE.map((p) => p.y)) - 1.5, z: TOP.z - 4 }, max: { x: TEA.x + 1, y: TOP.y + 7, z: END.z + 4 } };
export const card: Card = {
  id: 'sky-cable', partOf: 'cloud-gardens', number: 20, name: 'Cloud Gardens', /* (its upper end is a stop of ../engine-row, where it stands) */ stops: { tea: 'Lantern Car' }, ...(STANDS ? { open: true as const } : {}),
  // (only the boards before the terraces: up at the rail he is on Engine Row)
  box: BOX, floor: ([[-1.3, -.6], [1.3, -.6], [1.3, .3], [-1.3, .3]] as const).map(([x, z]) => { const [X, , Z] = on(TEA, x, z - CABIN.sill); return [X, Z] as const; }), walk: WAY,
  // (nothing unseen stands over its rails: whoever leaps out falls, and his umbrella opens)
  leaps: [BOX],
  joins: [{ at: { x: GATES[0][0], y: GATES[0][1], z: GATES[0][2] }, to: 'engine-row' }, { at: { x: GATES[1][0], y: GATES[1][1], z: GATES[1][2] }, to: 'tea-terraces' }], rides: [[TOP, END]],
  spots: { /** where he gets up after he was beaten */ rise: spot(TEA, 0, 3, 0), row: spot(ROW, 0, -1.2, 0), tea: spot(TEA, 0, 2, 180) },
};
