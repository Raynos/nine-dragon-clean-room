// What there is to do on the letter walk. Up at the far end three men are paid to keep the street from waving; and somebody's letter wants handing in.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Finds } from '../../zone/finds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { LAST, UP, WIDE, at, frame, half, on } from './plan';

const QUIET = 'letter-walk.quiet', RAD = Math.PI / 180, N = 24;
const man = (id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(N, x, z, .05), facing: (frame(N).turn + turn) * RAD });
/** from the middle of the slice before to the middle of the one after: there they stay */
const ground = (() => { const p = [on(N - 1, 0, .4), on(N - 1, 0, WIDE - .5), on(N + 1, 0, .4), on(N + 1, 0, WIDE - .5), on(N, half(WIDE), WIDE - .5), on(N, -half(WIDE), WIDE - .5)], xs = p.map((q) => q[0]), zs = p.map((q) => q[2]); return { min: { x: Math.min(...xs), y: UP - 1, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: UP + 2.6, z: Math.max(...zs) } }; })();
export const finds: Finds = {
  views: [{ id: 'arch', name: 'Under the arch', on: card.spots.view!, from: (frame(21).turn - 60) * RAD, to: (frame(21).turn + 60) * RAD, shows: 60, down: .12 }],
  hidden: [{ id: 'behind-the-beds', look: 'satchel', on: { at: at(LAST, -3.4, 3.15, .05), facing: (frame(LAST).turn + 90) * RAD }, holds: { pockets: 14 } }],
};
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], spots: card.spots, people, finds, rares: [], keepers: ['tea'], quiet: [card.spots.tea!.at, card.spots.letters!.at],
  camps: [{ id: QUIET, name: 'The quiet men', level: 16, respawn: 110, mark: at(N, -.5, 3, .05), box: ground, roof: ground, bands: [
    [man('dashsword', .8, 2.4, 90), man('knives', -.8, 3.8, 90), man('spear', -1.8, 2.3, 100)],
    [man('spear', .7, 3.7, 90), man('dashsword', -.9, 2.2, 80), man('baton', -2, 3.6, 90)],
  ] }],
  jobs: [
    { id: 'letter-walk.quiet', name: 'Let them wave', text: 'Beat the men who are paid to keep it quiet', of: 3, counts: (f: Foe): boolean => f.den === QUIET, at: at(N, -.5, 3, .05) },
    workOf('letter-walk.letter', 'You have to write', 'Take her letter to the letter room', { kind: 'bring', take: { at: at(17, -.1, 3.7, .05), word: 'Take her letter' }, give: { at: card.spots.letters!.at, word: 'Hand it in' }, to: 'Hand it in at the letter room' }),
  ],
};
