// What there is to do on the pot line: a crew that takes toll from whatever rolls, with a contract; a warm lump of slag for an old woman's bed; and a chest one reaches only from the last car of the train.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { RIDES, round, Y } from './where';

export const CREW = 'pot-line.crew';
const S = card.spots, at = ([x, z]: readonly [number, number]) => ({ x, y: Y + .05, z }), MIDDLE = at(round(4, 38.7)), by = (id: string) => people.stands.find((p) => p.id === id)!.at;
/** (nobody stands on the rails: the train would wait for him all evening) */
const man = (id: string, deg: number, r: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(round(deg, r)), facing: turn * Math.PI / 180 });
/** he has written the price on his shield, and nobody has ever seen the train pay it */ const HEAD = { ...OWN.shield!, elite: true, name: 'Toll keeper', hp: OWN.shield!.hp * 3.4, dmg: 1.4 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], spots: S, people, rares: [], /* (and the last car: on it he rides past the crew) */ quiet: [RIDES, S.rise!.at, by('brakes'), by('warms')],
  finds: {
    views: [{ id: 'train', name: 'The red round the wall', on: S.view!, from: .9, to: -.1, shows: 70, down: .05 }],
    hidden: [{ id: 'sand', look: 'iron-chest', on: S['find 1']!, holds: { pockets: 18 } }, { id: 'cones', look: 'satchel', on: S['find 2']!, holds: { pockets: 11 } }, { id: 'lane', look: 'bundle', on: S['find 3']!, holds: { pockets: 10 } }],
  },
  camps: [
    /* (they look down the line to the heap, their backs to him who comes from the workshops: so he has the contract before they have him.) */ { id: CREW, name: 'Toll crew', level: 11, respawn: 75, mark: MIDDLE, box: { min: { x: -90.4, y: Y - 1.5, z: 118.4 }, max: { x: -81.2, y: Y + 2.5, z: 130.6 } }, bands: [
      [man('shield', -1, 38.6, 0), man('docker', 5, 38.7, 0), man('hookman', 7, 43.2, -10)], [man('docker', 0, 38.7, 0), man('baton', 7, 38.6, 0), man('torch', 4, 43.2, -10)], [{ ...man('shield', 3, 38.6, 0), own: HEAD }, man('hookman', -2, 43.2, 0), man('docker', 8, 38.6, 0)],
    ] },
  ],
  jobs: [...each<Job>(card.id, 'contract', { 'pot-line.crew': (id) => ({ id, name: 'The train pays nobody', text: 'Beat the toll crew on the pot line', of: 3, counts: (f) => f.den === CREW, at: MIDDLE }) }),
    workOf('pot-line.warm', 'Warm until morning', 'Bring Mrs. Loi a lump for her bed', { kind: 'bring', take: { at: at(round(-23.4, 38.6)), word: 'Take a warm lump' }, give: { at: by('warms'), word: 'Give her the lump' }, to: 'Back past the steps, to the fire behind the houses' })],
};
