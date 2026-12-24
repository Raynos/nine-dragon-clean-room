// What there is to do in the Golden Carp, the city's second dungeon: three gangs, each in its own part of the house, four winches that make it swing, Kwok in his kitchen (src/zone/open/kwok.ts), two
// views, four finds and what the staff ask for. It keeps its level, and who is beaten stays away until he comes another time.
import type { DenFoe } from '../../foes/dens';
import type { Box3 } from '../../foes/nav';
import { OWN } from '../../foes/kinds';
import { workOf, type Camp, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { BACK, CABLES, city, DOWN, FRONT, ROOF, UP, X } from './where';

const by = (id: string) => people.stands.find((p) => p.id === id)!.at, box = (x0: number, x1: number, y: number, z0: number, z1: number): Box3 => ({ min: city(x0, y - .6, z0), max: city(x1, y + 2.4, z1) });
const man = (id: string, x: number, y: number, z: number, more: object = {}): DenFoe => ({ kind: 'cleaver_boy', own: { ...OWN[id]!, ...more }, at: city(x, y + .05, z), facing: 0 });
const camp = (id: string, name: string, x: number, y: number, z: number, roof: Box3, bands: Camp['bands'], more: Partial<Camp> = {}): Camp => ({ id: `golden-carp.${id}`, name, level: 15, respawn: 1800, mark: city(x, y + .05, z), box: roof, roof, bands, ...more });
/** the Golden Carp Boys, and the three who lead them */
const DEALER = { elite: true, name: 'The Dealer', hp: OWN.dashsword!.hp * 2.6, dmg: 1.2, look: 'doorman' }, BLADE = { elite: true, name: 'Night Blade', hp: OWN.spear!.hp * 2.6, dmg: 1.2 }, WINCH = { elite: true, name: 'Cable Hand', hp: OWN.docker!.hp * 4, dmg: 1.35 };
export const zone: Ground = {
  id: card.id, name: 'The Golden Carp', levels: [15, 17], fixed: true, closed: true, rares: [], spots: card.spots, people, quiet: [card.spots.stop!.at],
  finds: {
    views: [{ id: 'deck', name: 'Under the neon carp', on: card.spots.view!, from: -.5, to: .5, shows: 120, down: .3 }, { id: 'terrace', name: 'The canyon from the gate', on: card.spots.river!, from: -.5, to: .5, shows: 90, down: .3 }],
    hidden: [{ id: 'safe', look: 'iron-chest', on: card.spots['find 1']!, holds: { pockets: 24 } }, { id: 'ice', look: 'kitbag', on: card.spots['find 2']!, holds: { pockets: 12 } }, { id: 'winch', look: 'red-chest', on: card.spots['find 3']!, holds: { pockets: 16 } }, { id: 'coal', look: 'satchel', on: card.spots['find 4']!, holds: { pockets: 12 } }],
  },
  // (`roof`: each gang has ways of its own over its floor. The city's felt ones know three of these four storeys only where one lies over the other)
  camps: [
    camp('gaming', 'House men', 0, UP, 1.6, box(-X + .2, X - .2, UP, -7.6, FRONT - .2), [
      [man('cleaver', -2.4, UP, .4), man('tollgun', 2.8, UP, -4.6), man('runner', 2.6, UP, 2.2), man('dashsword', 0, UP, -5.4, DEALER)],
    ]),
    camp('lodging', 'Hired blades', 0, DOWN, -9, box(-X + .2, X - .2, DOWN, -15.6, -2.4), [
      [man('knives', -3.4, DOWN, -8.4), man('dashsword', 3.4, DOWN, -8), man('knives', 3, DOWN, -12.6), man('spear', 0, DOWN, -13.4, BLADE)],
    ]),
    /* (its mark 8 m from the gaming floor's under it: two gangs nearer to each other than 7 take turns, and the deck stood empty) */ camp('deck', 'Golden Carp Boys', 0, ROOF, -4.8, box(-X - .6, X + .6, ROOF, BACK - .6, FRONT + .6), [
      [man('cleaver', -4, ROOF, -.6), man('tollgun', 4.6, ROOF, 4.6), man('runner', 3.6, ROOF, -1), /* (the end of the house until mission 15 brings Kwok: before the pavilion, with the red chest behind him) */ man('docker', 0, ROOF, -4.6, WINCH)],
    ], { hard: true }),
  ],
  levers: CABLES.map(({ x, z }, i) => ({ id: `cable ${i + 1}`, at: city(x - Math.sign(x) * 1.5, ROOF + .05, z + (z < 0 ? 1.2 : -1.2)), hold: 1.4, on: 'Let the cable go', off: 'Wind it tight again', show: `golden-carp.cable ${i}` })),
  jobs: [
    { id: 'golden-carp.gaming', name: 'The house always wins', text: 'Beat the men on the gaming floor', of: 4, counts: (f) => f.den === 'golden-carp.gaming', at: city(0, UP + .05, 1.6) },
    { id: 'golden-carp.lodging', name: 'Beds for hire', text: 'Beat the blades under the hall', of: 4, counts: (f) => f.den === 'golden-carp.lodging', at: city(0, DOWN + .05, -9) },
    { id: 'golden-carp.deck', name: 'Four cables', text: 'Beat the boys on the cable deck', of: 4, counts: (f) => f.den === 'golden-carp.deck', at: city(0, ROOF + .05, -4.8) },
    workOf('golden-carp.supper', 'The staff eat last', 'Bring the stoker his bowl', { kind: 'bring', take: { at: by('pass'), word: 'Take the bowl' }, give: { at: by('stoker'), word: 'Give him the bowl' }, to: 'He is at the coal hoist, under the hall' }),
  ],
};
