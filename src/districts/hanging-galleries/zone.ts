// What there is to do on the galleries: men who take money for every cupboard that goes up, and their foreman on the top storey; cloth that has to go up, soap for the washers; two views, four finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { deck, on } from './plan';

const TOLL = 'hanging-galleries.toll', TOP = 'hanging-galleries.foreman', by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const men = (k: number) => (id: string, n: number, x: number, z: number, turn = 90, own = OWN[id]): DenFoe => { const d = deck(k, n), [X, Y, Z] = on(d, x, z, .05); return { kind: 'cleaver_boy', own, at: { x: X, y: Y, z: Z }, facing: (d.turn + turn) * Math.PI / 180 }; }, man = men(2), top = men(3);
/** the planks from the middle of one slice to that of another, as a box */
const between = (k: number, a: number, b: number) => { const p = [a, (a + b) / 2, b].flatMap((n) => [.3, 4.9].map((z) => on(deck(k, n), 0, z))), xs = p.map((q) => q[0]), zs = p.map((q) => q[2]), y = p[0]![1]; return { min: { x: Math.min(...xs), y: y - .8, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: y + 2.8, z: Math.max(...zs) } }; };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [17, 19], fixed: true, rares: [], spots: card.spots, people, keepers: ['noodles', 'tea', 'smith'], quiet: [card.spots.stop!.at, card.spots.noodles!.at],
  finds: {
    views: [{ id: 'city', name: 'From the fourth storey', on: card.spots.city!, from: card.spots.city!.facing - 1, to: card.spots.city!.facing + 1, shows: 110, down: .2 }, { id: 'nest', name: 'Over the crane', on: card.spots.gorge!, from: card.spots.gorge!.facing - 1, to: card.spots.gorge!.facing + 1, shows: 110, down: .3 }],
    hidden: [{ id: 'cupboard', look: 'suitcase', on: card.spots['find 1']!, holds: { pockets: 6 } }, { id: 'nest', look: 'cash-box', on: card.spots['find 2']!, holds: { base: 'steel-shoulder-plate', grade: 3 } }, { id: 'last', look: 'satchel', on: card.spots['find 3']!, holds: { pockets: 5 } }, { id: 'cloth', look: 'bundle', on: card.spots['find 4']!, holds: { pockets: 4 } }],
  },
  camps: [{ id: TOLL, name: 'Toll men', level: 17, respawn: 120, mark: card.spots.camp!.at, box: between(2, 25, 27.4), bands: [
    [man('dashsword', 26, 1.2, 2.6), man('knives', 26, -1.4, 3.6), man('spear', 27, 3.4, 2.4)],
    [man('baton', 26, 1.4, 3.2), man('spear', 26, -1.2, 2.2), man('knives', 27, 3.2, 3.4)],
  ] }, { id: TOP, name: 'Toll foreman', level: 18, hard: true, respawn: 600, mark: card.spots.foreman!.at, box: between(3, 25, 27.4), bands: [[top('dashsword', 26, -1.2, 3, 90, { ...OWN.dashsword!, name: 'Toll foreman', look: 'doorman', elite: true, hp: OWN.dashsword!.hp * 3, dmg: 1.1 } as (typeof OWN)[string]), top('spear', 27, 3.2, 2.4)]] }],
  jobs: [
    { id: 'hanging-galleries.toll', name: 'A price for every cupboard', text: 'Beat the toll men on the third storey', of: 3, counts: (f) => f.den === TOLL, at: card.spots.camp!.at },
    workOf('hanging-galleries.cloth', 'Curtains for the top', 'Carry the curtains up to the fourth storey', { kind: 'bring', take: { at: by('cloth'), word: 'Take the curtains' }, give: { at: by('hooks'), word: 'Give him the curtains' }, to: 'Up the stairs, storey by storey, to the top' }),
    workOf('hanging-galleries.soap', 'Soap', 'Bring the soap to the window washer', { kind: 'bring', take: { at: by('soap'), word: 'Take the soap' }, give: { at: by('washes'), word: 'Give him the soap' }, to: 'To the third storey' }),
  ],
};
