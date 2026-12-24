// The work that hangs out on the square. Nobody fights here: two contracts lead to Red Door and one to Station Road, where their own ones of
// the same name go on with them (../red-door/zone.ts, ../station-road/zone.ts), and one is for the pickpocket in the west lane.
import { CARDS } from '../../zone/city/district';
import { each, type Job } from '../../zone/grounds';
import { card } from './card';
import { FLOOR } from './plan';

/** the stand with the playbills: before him at the right, 5.5 m from where every new player begins, so that no word stands across his first picture. `turn` in degrees, `half` m */
export const STAND = { x: -7.5, z: 93.5, turn: 145, half: .48 } as const;
/** where he reads them */
export const board = { x: STAND.x + .7, y: FLOOR + .05, z: STAND.z - 1 };
const down = () => ({ in: 'red-door', /* (past the Night Market he never got there: on foot it is 740 m the other way round) */ way: 'At Red Door, by the travel stop', at: card.spots.stair!.at, counts: () => false });
export const jobs: readonly Job[] = each<Job>('dragon-gate', 'contract', {
  'dragon-gate.pickpocket': (id) => ({ id, name: 'The pickpocket', text: 'Catch him in the west lane', of: 1, deed: 'thief', counts: () => false, at: { x: -11.5, y: FLOOR + .05, z: 114 } }),
  'red-door.no-toll': (id) => ({ id, name: 'Nobody pays to climb', text: 'Beat the gang on the stair tower', of: 4, ...down() }),
  // (a train ride away: in his first minutes he is sent to the street next door)
  'station-road.free-stair': (id) => ({ id, name: 'The stair is free', text: 'Beat the gang at the cliff stair', of: 3, in: 'station-road', way: 'On Station Road, by train to East Cliff', at: card.spots.stop!.at, counts: () => false, when: (level) => level >= 2 && !!CARDS.find((c) => c.id === 'station-road')?.open }),
  'red-door.ten': (id) => ({ id, name: 'Clear the stair', text: 'Beat anyone who fights there', of: 10, ...down() }),
});
