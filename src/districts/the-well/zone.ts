// What there is to do in The Well's first street: the toll men in the yard behind their pole, two contracts at the shrine, two things to find, a place to
// look from, a bowl at the counter.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { chase } from './basket';
import { card } from './card';
import { GIVE, HEN } from './hen-way';
import { insides } from './rooms-open';
import { RAD, on as round, toCity } from './where';

const on = (name: string) => ({ on: card.spots[name]! });
const TOLL = 'the-well.toll', at = (deg: number, r: number) => toCity(...round(deg, r, 0.05)), from = (f: Foe): boolean => f.den === TOLL;
/** by angle and metres from the middle; they look to the pole, from where he comes */
const man = (id: string, deg: number, r: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(deg, r), facing: (deg + 90) * RAD });
export const zone: Ground = {
  id: 'the-well', name: 'The Well', levels: [4, 6], spots: card.spots, keepers: ['noodles', 'tea'], rares: [], chases: [chase], inside: insides(), board: card.spots.contract!.at,
  // (a camp's level is the highest it gets: it grows with him up to that)
  camps: [{ id: TOLL, name: 'Toll men', level: 6, respawn: 60, mark: at(-83, 38.5), box: { min: toCity(-46, -1, -5), max: toCity(-34, 3, 13) }, bands: [
    [man('docker', -80, 37.4), man('runner', -86, 37.6), man('cleaver', -83, 39.6)],
    [man('tollgun', -88, 38), man('cleaver', -79, 38), man('docker', -83.4, 37.4), man('cleaver', -84.6, 41)],
  ] }],
  jobs: [
    { id: 'the-well.pole', name: 'The pole stays open', text: 'Beat the toll men in the yard', of: 3, counts: from, at: at(-83, 38.5) },
    // the hen that won't go up: she runs from him, and tires (hen-way.ts). What he takes is where she is
    workOf('the-well.hen', 'Not her idea', 'Catch the hen. She tires before you do', { kind: 'bring', take: { at: HEN.at, word: 'Pick up the hen', lets: () => HEN.tired }, give: { at: GIVE, word: 'Put her in' }, to: 'Bring her to the basket at the rail', tells: HEN.tells }),
    // the one tap runs for an hour only, and the hall over the deck cooks all evening
    workOf('the-well.kettle', 'While it still runs', 'Fetch water at the tap for the hall', { kind: 'bring', take: { at: card.spots.tap!.at, word: 'Fill the can' }, give: { at: card.spots.kettle!.at, word: 'Pour it in' }, to: 'Bring it to the pots in the hall', secs: 60 }),
    { id: 'the-well.six', name: 'Nobody pays twice', text: 'Beat them and those who come after', of: 6, counts: from, at: at(-83, 38.5) },
  ],
  finds: {
    views: [{ id: 'rail', name: 'Over the edge', ...on('view'), from: (-28 + 110) * RAD, to: (-28 + 250) * RAD, shows: 60, down: 0.35 },
      // from the terrace's edge over the pipes and the trusses, at the end of the hidden climb
      { id: 'terrace', name: 'From the terrace', on: { at: { x: -11.4, y: 216.5, z: 37.4 }, facing: 100 * RAD }, from: 40 * RAD, to: 160 * RAD, shows: 60, down: 0.25 }],
    // behind the chandler's house, where nobody but he goes; and what a basket has brought up to the terrace
    hidden: [{ id: 'behind-chandler', look: 'kitbag', paint: 'olive', ...on('find 1'), holds: { pockets: 5 } }, { id: 'terrace', look: 'parcels', ...on('find 2'), holds: { base: 'step-boots', grade: 2 } },
      // the school bag that came off its rope, where the crooked bridge ends at the boards; what a porter put down half way up the stair; the toll men's box, behind their table; and what nobody has fetched from the deck
      { id: 'school-bag', look: 'satchel', ...on('find 3'), holds: { pockets: 4 } }, { id: 'half-way', look: 'bundle', paint: 'red', ...on('find 4'), holds: { base: 'reed-hat', grade: 1 } }, { id: 'toll-box', look: 'iron-chest', ...on('find 5'), holds: { pockets: 8 } }, { id: 'left-on-deck', look: 'cane-case', ...on('find 6'), holds: { pockets: 5 } }],
  },
};
