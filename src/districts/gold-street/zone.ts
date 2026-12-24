// What there is to do on the gold street: men who take a share of every table, plates that have to go back down, a count of the lanterns; a view from the stair's head and two finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

const SHARE = 'gold-street.share', S = card.spots, M = S.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
const HEAD = { ...OWN.dashsword!, elite: true, name: 'Table master', hp: OWN.dashsword!.hp * 3, dmg: 1.1 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [13, 15], rares: [], spots: S, people, board: { x: -147.3, y: Y + .05, z: -166.4 },
  finds: {
    views: [{ id: 'gorge', name: 'The gorge from the head of the public stair', on: S.view!, from: .6, to: 2.5, shows: 120, down: .15 }],
    hidden: [{ id: 'landing', look: 'satchel', on: S['find 1']!, holds: { pockets: 12 } }, { id: 'alley', look: 'bundle', on: S['find 2']!, holds: { pockets: 14 } }],
  },
  camps: [{ id: SHARE, name: 'Table collectors', level: 14, respawn: 75, mark: M, box: { min: { x: -154.6, y: Y - 1.5, z: -142 }, max: { x: -146.4, y: Y + 3, z: -125.6 } }, bands: [
    [man('runner', -1.3, -1.2), man('cleaver', 1.2, .4), man('runner', 0, 2.2)], [man('cleaver', -1.2, .8), man('hookman', 1.3, -1.4), man('runner', .2, 2.4)], [{ ...man('dashsword', .1, .2), own: HEAD }, man('runner', -1.6, -1.8), man('cleaver', 1.5, 1.8)],
  ] }],
  jobs: [
    { id: 'gold-street.share', name: 'A share of every table', text: 'Beat the men who collect from the tables', of: 3, counts: (f) => f.den === SHARE, at: M },
    workOf('gold-street.plates', 'Clean plates', 'Bring the noodle stall its plates back', { kind: 'bring', take: { at: by('washes'), word: 'Take the plates' }, give: { at: by('stall-1'), word: 'Hand over the plates' }, to: 'Up the street, and break none' }),
    { id: 'gold-street.master', name: 'Table master', text: 'Beat the table master', of: 1, counts: (f) => f.den === SHARE && f.rank === 'elite', at: M },
  ],
};
