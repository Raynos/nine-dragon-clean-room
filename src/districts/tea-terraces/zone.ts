// What there is to do on the terraces: men with a false scale who take every tenth basket, and the one who holds it; leaf that has to go to the dryer, a pot of tea for a guest on the lawn's side;
// two views, five finds, and the drying tower to climb.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { deck, half, on } from './plan';

const SCALES = 'tea-terraces.scales', HEAD = 'tea-terraces.head', by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const men = (k: number) => (id: string, n: number, x: number, z: number, turn = -90, own = OWN[id]): DenFoe => { const d = deck(k, n), [X, Y, Z] = on(d, x, z, .05); return { kind: 'cleaver_boy', own, at: { x: X, y: Y, z: Z }, facing: (d.turn + turn) * Math.PI / 180 }; }, man = men(2), top = men(3);
/** a terrace from the middle of one slice to the end of another, as a box */
const between = (k: number, a: number, b: number) => { const p = Array.from({ length: b - a + 1 }, (_, i) => a + i).flatMap((n) => [.2, 4.9].flatMap((z) => [n === a ? 0 : -half(k, z), half(k, z)].map((x) => on(deck(k, n), x, z)))), xs = p.map((q) => q[0]), zs = p.map((q) => q[2]), y = p[0]![1]; return { min: { x: Math.min(...xs), y: y - .8, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: y + 2.8, z: Math.max(...zs) } }; };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [17, 19], fixed: true, rares: [], spots: card.spots, people, keepers: ['noodles', 'tea', 'smith'], // (its stop and its counters are quiet by themselves; named here too, the teahouse kept the head of the scale quiet, who stands right over it)
  finds: {
    views: [{ id: 'sun', name: 'Into the sun', on: card.spots.sun!, from: card.spots.sun!.facing - 1, to: card.spots.sun!.facing + 1, shows: 110, down: .2 }, { id: 'nest', name: 'Over the drying cloths', on: card.spots.nest!, from: card.spots.nest!.facing - 1.2, to: card.spots.nest!.facing + 1.2, shows: 110, down: .3 }],
    hidden: [{ id: 'taster', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 6 } }, { id: 'nest', look: 'red-chest', on: card.spots['find 2']!, holds: { pockets: 12 } }, { id: 'rows', look: 'bundle', on: card.spots['find 3']!, holds: { pockets: 5 } }, { id: 'rim', look: 'suitcase', on: card.spots['find 4']!, holds: { pockets: 7 } }, { id: 'end', look: 'kitbag', on: card.spots['find 5']!, holds: { base: 'steel-shoulder-plate', grade: 3 } }],
  },
  camps: [{ id: SCALES, name: 'Scale men', level: 17, respawn: 120, mark: card.spots.camp!.at, box: between(2, 5, 8), bands: [
    [man('dashsword', 6, -.6, 1.9), man('knives', 7, -.8, 2.2), man('spear', 7, 1.4, 1.5)],
    [man('baton', 6, 0, 2.2), man('spear', 7, -.6, 1.6), man('hookman', 7, 1.3, 2.3)],
  ] }, { id: HEAD, name: 'Head of the scale', level: 18, hard: true, respawn: 600, mark: card.spots.foreman!.at, box: between(3, 4, 6), bands: [[top('dashsword', 5, .6, 2.3, -90, { ...OWN.dashsword!, name: 'Head of the scale', look: 'doorman', elite: true, hp: OWN.dashsword!.hp * 3, dmg: 1.1 } as (typeof OWN)[string]), top('baton', 6, -.6, 2)]] }],
  jobs: [
    { id: 'tea-terraces.scales', name: 'Every tenth basket', text: 'Beat the scale men on the third terrace', of: 3, counts: (f) => f.den === SCALES, at: card.spots.camp!.at },
    workOf('tea-terraces.leaf', 'Before it wilts', 'Bring the leaf to the dryer', { kind: 'bring', take: { at: by('plucks-1'), word: 'Take the basket' }, give: { at: by('dries'), word: 'Give him the leaf' }, to: 'Down to the dryer on the third terrace' }),
    workOf('tea-terraces.pot', 'While it is hot', 'Bring a pot of tea to the pluckers', { kind: 'bring', take: { at: card.spots.taste!.at, word: 'Take the pot' }, give: { at: by('plucks-3'), word: 'Pour her a cup' }, to: 'Up to the top terrace, south of the water' }),
  ],
};
