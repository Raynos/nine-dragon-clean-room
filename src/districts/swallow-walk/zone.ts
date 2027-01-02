// What there is to do on the swallow walk: those who cut the threads and break the great lamps, white paper for who hangs the flock, a count nobody agrees on, a race under the wings; two views, three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { middle, OVER, rim, Y } from './where';

const CUTS = 'swallow-walk.threads', S = card.spots, M = S.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (z: number, y: number = Y) => ({ x: middle(z), y: y + .05, z });
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: 0 });
const HEAD = { ...OWN.lampbreaker!, elite: true, name: 'Scissors Ko', hp: OWN.lampbreaker!.hp * 2.7, dmg: 1.12 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [9, 12], rares: [], spots: S, people, keepers: ['tea'], quiet: [S.tea!.at], board: { x: 199.2, y: Y + .05, z: 151.9 },
  finds: {
    views: [{ id: 'gorge', name: 'The gorge from the swallow walk', on: S.gorge!, showsFrom: { x: rim(156.4) + .9, y: Y + .05, z: 156.4 }, from: -2.4, to: -.8, shows: 110, down: .1 }, { id: 'bridge', name: 'From the steps over the truss bridge', on: S.bridge!, from: -2.3, to: -.9, shows: 110, down: .1 }],
    hidden: [{ id: 'cartons', look: 'satchel', on: S['find 1']!, holds: { pockets: 10 } }, { id: 'steps', look: 'bundle', on: S['find 2']!, holds: { pockets: 10 } }, { id: 'gate', look: 'suitcase', on: S['find 3']!, holds: { pockets: 14 } }],
  },
  camps: [{ id: CUTS, name: 'Thread cutters', level: 10, /* (missions 3 and 4 lead past them: whoever is three levels below them they let by, until he strikes) */ lets: 7, respawn: 70, mark: M, box: { min: { x: 178.2, y: Y - 1.5, z: 80.6 }, max: { x: 186.2, y: Y + 3, z: 90 } }, bands: [
    [man('slinger', -1.4, -1.4), man('lampbreaker', 1, .6)], [man('lampbreaker', -1.2, .9), man('slinger', 1.4, -1.6), man('dropper', .2, 2.2)], [{ ...man('lampbreaker', .1, .2), own: HEAD }, man('slinger', -1.6, -1.8), man('dropper', 1.6, 1.8)],
  ] }],
  jobs: [
    { id: 'swallow-walk.threads', name: 'Who cuts the threads', text: 'Beat the men who break the lamps', of: 2, counts: (f) => f.den === CUTS, at: M },
    workOf('swallow-walk.paper', 'White paper', 'Bring Threader Sun the new swallows', { kind: 'bring', take: { at: by('folds'), word: 'Take the swallows' }, give: { at: by('waits-paper'), word: 'Give him the swallows' }, to: 'Over the bridge, and do not crush them' }),
    workOf('swallow-walk.count', 'How many swallows', 'Ask who has counted the flock', { kind: 'find', at: ['counts-1', 'counts-2', 'counts-3', 'hangs-1'].map(by), word: 'Ask how many there are', no: 'I count a new number every night.' }),
    workOf('swallow-walk.wings', 'Faster than paper', 'Run the walk from end to end', { kind: 'run', word: 'Start running', secs: 32, through: [at(164), at(155), at(146.6), at(133.6, OVER.y), at(120), at(110), at(101), at(95.6)] }),
    { id: 'swallow-walk.ko', name: 'Scissors Ko', text: 'Beat Scissors Ko', of: 1, counts: (f) => f.den === CUTS && f.rank === 'elite', at: M },
  ],
};
