// What there is to do where the cut kites come down: men who take a toll at the bridge's head, a mended kite that has to go up again from its far end, three with a name on them, and a run to where the red
// one lands; the view from its platform and three finds, one of them on a hut's roof.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

const TOLL = 'kite-fall.toll', S = card.spots, M = S.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], rares: [], spots: S, people, quiet: [S.rise!.at],
  finds: {
    views: [{ id: 'end', name: 'The platform on the tower', on: S.view!, from: -1.6, to: .6, shows: 90, down: .25 }],
    hidden: [{ id: 'stall', look: 'satchel', on: S['find 1']!, holds: { pockets: 13 } }, { id: 'corner', look: 'bundle', paint: 'red', on: S['find 2']!, holds: { pockets: 10 } }, { id: 'bridge', look: 'cane-case', on: S['find 3']!, holds: { pockets: 15 } }],
  },
  camps: [{ id: TOLL, name: 'Toll takers', level: 17, respawn: 90, mark: M, box: { min: { x: M.x - 6, y: M.y - 1.5, z: M.z - 4.4 }, max: { x: M.x + 5, y: M.y + 2.5, z: M.z + 5 } }, bands: [
    [man('knives', -1.6, -.6), man('spear', 1.4, .2), man('dashsword', -.2, 1.8)],
    [man('spear', -1.4, 1), man('knives', 1.3, 1), man('knives', .2, -1.4)],
  ] }],
  jobs: [
    { id: TOLL, name: 'A toll for the wind', text: 'Beat the men who take money at the bridge', of: 3, counts: (f) => f.den === TOLL, at: M },
    workOf('kite-fall.again', 'Up again', 'Let the mended kite go again', { kind: 'bring', take: { at: { ...by('mends'), x: by('mends').x + 1 }, word: 'Take the kite' }, give: { at: S.end!.at, word: 'Let it go' }, to: 'Over the long bridge to the platform' }),
    workOf('kite-fall.name', 'Whose name is on it?', 'Look at the kites on the racks', { kind: 'find', at: [at(206.9, -37.6), at(212.6, 14.2), at(218.2, -26.8)], word: 'Read the name', no: 'It is somebody else\'s.' }),
    workOf('kite-fall.red', 'Before it lands', 'Run to where the red one comes down', { kind: 'run', word: 'Start running', secs: 26, through: [at(200.9, -45), at(201, -36), at(202.6, -26), at(203, -19), at(204.6, -14), at(207.6, -7.6), at(209.6, 1), at(213.6, 9)] }),
  ],
};
