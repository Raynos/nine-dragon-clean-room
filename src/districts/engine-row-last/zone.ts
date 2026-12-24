// The last street as a place of its own in his save. No gang: one comes for the view, the lamps, and what one hears at the doors. One of them wants its key back.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { EAST, WEST, doors, type Home } from './homes';

/** what one hears at each of the doors that he tries, where nobody comes (homes.ts has the sounds) */
const TRIES: readonly (readonly [Home, string])[] = [
  [WEST[1]!, 'Somebody sews on. Nobody misses a key.'], [WEST[2]!, 'A pot boils. Nobody misses a key.'], [WEST[4]!, 'A hammer, and it does not stop.'],
  [EAST[0]!, 'Bowls being washed. Nobody comes.'], [EAST[3]!, 'Only a radio. Nobody comes.'], /* (not the last in the row: that one lies in the gap's own ground) */ [EAST[4]!, 'Bowls again, small ones. Nobody comes.'],
];
/** in front of a door, a step from it */
const before = (home: Home) => { const { at } = doors().find((d) => d.home === home)!, out = WEST.includes(home) ? 1.75 : -1.75; return { x: at.x + out, y: card.spots.doors!.at.y, z: at.z }; };
export const zone: Ground = { id: 'engine-row-last', name: 'Engine Row', levels: [19, 20], camps: [], rares: [], finds, spots: { ...card.spots }, jobs: [
  workOf('engine-row-last.key', 'A key on the boards', 'Knock until somebody misses it', { kind: 'find', at: TRIES.map(([home]) => before(home)), word: 'Knock softly', no: TRIES.map(([, says]) => says), yes: 'Quick steps, and a hand under the door. That was the one.', knocks: { sound: 'table_tap', back: 'step_wood' } }),
] };
