// What there is to do in the first black street: the men who take the pipes out of people's kitchens and put out whoever's lamp comes near, two
// contracts, a trader who buys what nobody comes back for, things to find and a place on the deck to look over the river from.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Finds } from '../../zone/finds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { ABOVE, FLOOR, UPPER, city, turnOf } from './where';

const CREW = 'black-streets.strippers', { spots } = card, from = (f: Foe): boolean => f.den === CREW;
const at = (n: number, x: number, z: number) => { const [a, y, b] = city(n, x, z, 0.05); return { x: a, y, z: b }; }, middle = at(6, 4.6, -0.4), ROUND = 7;
/** they look downstream: that is where he comes from, and any lamp */
const man = (id: string, n: number, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(n, x, z), facing: (turnOf(n) + 90) * Math.PI / 180 });
/** he says which wall is next: as strong as two and a half of his men */
const HEAD = { ...OWN.hookman!, elite: true, name: 'Head stripper', hp: OWN.hookman!.hp * 4, dmg: 1.75 };
/** In the street above: those who break the doors out and cut up what is iron, by a lamp on the ground; and those who go up and down for them with a lantern, so that one sees their light before one sees them */
const DOORS = 'black-streets.breakers', high = (n: number, x: number, z: number) => { const [a, y, b] = city(n, x, z, UPPER.up + 0.05); return { x: a, y, z: b }; };
/** the door of the wash house in the street above, where men fight for money (src/zone/rooms): shut until somebody has gone in and out by keys */
export const WASH: boolean = false;
export const LOOKOUTS = 'black-streets.lookouts';
const upper = (id: string, n: number, x: number, z: number): DenFoe => ({ ...man(id, n, x, z), at: high(n, x, z) }), yard = high(12, 4.5, -0.6), beat = high(5, 3.6, 0), end = high(7, -0.4, 0), WALK = { x: end.x - beat.x, y: 0, z: end.z - beat.z };
/** And between the two, one bay north of the arch where the hidden climb goes up to the nest: his line passes this street there, and nobody may see him. They sell what was carried out of the homes */
const CLEAR = 'black-streets.clearers', bay = high(9, 4.2, -0.9), /** m; short of his line, which goes by at z 129 */ NEAR = 5.5;
const CHIEF = { ...OWN.torch!, elite: true, name: 'Head door breaker', hp: OWN.torch!.hp * 4, dmg: 1.6 }, LOOKOUT = { ...OWN.hookman!, elite: true, name: 'Lookout', hp: OWN.hookman!.hp * 3.4, dmg: 1.7 };
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const finds: Finds = {
  views: [{ id: 'deck', name: 'Over the black river', on: spots.view!, from: spots.view!.facing - 1, to: spots.view!.facing + 1, shows: 60, down: 0.15 },
    // from the nest over the deck, at the end of the hidden climb
    { id: 'nest', name: 'Over the dark bank', on: spots.nest!, from: spots.nest!.facing - 1, to: spots.nest!.facing + 1, shows: 60, down: 0.3 }],
  hidden: [
    // behind the bed, at the far end, and among the thieves' own things
    { id: 'bed', look: 'satchel', on: spots['find 1']!, holds: { pockets: 7 } }, { id: 'last-door', look: 'cane-case', on: spots['find 2']!, holds: { pockets: 9 } }, { id: 'kitchen', look: 'iron-chest', on: spots['find 3']!, holds: { base: 'plate-coat', grade: 3 } }, { id: 'nest', look: 'red-chest', on: spots['nest-chest']!, holds: { pockets: 13 } },
    // in the street above: among what was carried out, at the far end past the lookouts, and behind the breakers
    ...(!ABOVE ? [] : [{ id: 'carried-out', look: 'bundle', on: spots['find 4']!, holds: { pockets: 7 } }, { id: 'past-the-light', look: 'satchel', on: spots['find 5']!, holds: { pockets: 8 } }, { id: 'broken-out', look: 'cane-case', on: spots['find 6']!, holds: { pockets: 10 } }] as const),
  ],
};
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], finds, rares: [], board: spots.contract!.at, spots: { ...spots, trader: spots.shop!, 'trader-keeper': spots['shop-keeper']! },
  camps: [{ id: CREW, name: 'Pipe strippers', level: 11, respawn: 60, mark: middle, box: { min: { x: middle.x - ROUND, y: FLOOR - 1.5, z: middle.z - ROUND }, max: { x: middle.x + ROUND, y: FLOOR + 2.5, z: middle.z + ROUND } }, bands: [
    [man('lampbreaker', 6, 5.9, -1.4), man('hookman', 6, 2.8, -0.7), man('cleaver', 6, 4.5, 0.4)],
    [man('hookman', 6, 5.6, 0.2), man('lampbreaker', 6, 2.7, -1.2), man('hookman', 6, 4.3, -1.9)],
    [{ ...man('hookman', 6, 4.6, -0.9), own: HEAD }, man('lampbreaker', 6, 2.8, -0.2), man('cleaver', 6, 5.8, 0.3)],
  ] },
  ...(ABOVE ? [{ id: DOORS, name: 'Door breakers', level: 12, respawn: 60, mark: yard, box: { min: { x: yard.x - ROUND, y: yard.y - 1.5, z: yard.z - ROUND }, max: { x: yard.x + ROUND, y: yard.y + 2.5, z: yard.z + ROUND } }, bands: [
    [upper('torch', 12, 4.9, -1.9), upper('cleaver', 12, 3, -0.9), upper('hookman', 12, 5.6, -0.2)],
    [{ ...upper('torch', 12, 4.6, -0.9), own: CHIEF }, upper('cleaver', 12, 3.1, 0.1), upper('hookman', 12, 5.9, -1.4)],
  ] },
  { id: CLEAR, name: 'House clearers', level: 12, respawn: 75, mark: bay, box: { min: { x: bay.x - ROUND, y: bay.y - 1.5, z: bay.z - NEAR }, max: { x: bay.x + ROUND, y: bay.y + 2.5, z: bay.z + NEAR } }, bands: [
    [upper('winchman', 9, 4.4, -1.9), upper('cleaver', 9, 3, -0.8), upper('docker', 9, 5.7, -0.5)],
    [upper('loader', 9, 4.6, -1.5), upper('cleaver', 9, 3, -0.4), upper('runner', 9, 5.9, -0.2)],
  ] },
  { id: LOOKOUTS, name: 'Lookouts', level: 12, hard: true, respawn: 90, mark: beat, walks: { by: WALK, pace: 1.1, notices: 7 }, box: { min: { x: Math.min(beat.x, end.x) - 2.6, y: beat.y - 1.5, z: beat.z - 3 }, max: { x: Math.max(beat.x, end.x) + 2.6, y: beat.y + 2.5, z: end.z + 1.5 } }, bands: [
    [{ ...upper('hookman', 5, 3.6, 0), own: LOOKOUT }, upper('cleaver', 5, 2.1, 0.45), upper('lampbreaker', 5, 2.1, -0.5)],
  ] }] : [])],
  // (under the lid: the first dungeon, for whoever has been through the Red Door's fall)
  jobs: each<Job>(card.id, 'contract', {
    // (one can hear through the pipes who else is here: three of them come down before the piers, and from one there is an answer)
    'black-streets.knock': (id) => workOf(id, 'Somebody still there', 'Knock on the pipes until somebody knocks back', { kind: 'find', at: [9, 10, 12].map((n) => at(n, 1.6, -0.35)), word: 'Knock', no: 'Nothing. Only the river.', knocks: { sound: 'clang', answers: at(11, 0, -6) } }),
    'black-streets.pipes': (id) => ({ id, name: 'Somebody\'s pipes', text: 'Beat the pipe strippers', of: 3, counts: from, at: middle }),
    ...(ABOVE ? { 'black-streets.doors': (id: string): Job => ({ id, name: 'Forty broken doors', text: 'Beat the door breakers in the street above', of: 3, counts: (f) => f.den === DOORS, at: yard }), 'black-streets.homes': (id: string): Job => ({ id, name: 'One bag each', text: 'Beat the house clearers in the street above', of: 3, counts: (f) => f.den === CLEAR, at: bay }) } : {}),
    // (among those who live here, from the ninth arch to the eleventh: nobody has to pass the thieves for it)
    'black-streets.slippers': (id) => workOf(id, 'Slippers at the door', 'Ask whose slippers still stand there', { kind: 'find', at: ['eats', 'table-host', 'looks', 'alone'].map(by), word: 'Ask about the slippers', no: 'Not mine. Ask further on.' }),
    // (a chain begins, for the pipes that are taken here: to the Foundry, and to the First Station)
    'black-streets.cut': (id) => ({ id, name: 'A clean cut', text: 'Beat who leads the pipe strippers', of: 1, counts: (f) => from(f) && f.rank === 'elite', at: middle, chain: { through: ['foundry', 'first-station'], next: 'foundry.cut', says: 'The pipes go to the Foundry. Ask for work there' } }),
    'black-streets.pipes-again': (id) => ({ id, name: 'They stay in the wall', text: 'Beat them and those who come after', of: 6, counts: from, at: middle }),
    'black-streets.quilt': (id) => workOf(id, 'A quilt for one', 'Fetch a quilt from who folds the washing', { kind: 'bring', take: { at: by('folds'), word: 'Take the quilt' }, give: { at: by('alone'), word: 'Hand it over' }, to: 'Bring it to who sits alone' }),
  }),
};
