// What there is to fight, to take on and to buy in the Drowned Market. Tank thieves stand in the middle of the flooded hall, where Madam Rain is met in
// mission 4: nobody of the market goes there, and he sees them from the stair. Work is given on ring 1, and the trader has his counter in the blind yard.
// On the terrace at the eastern bridge's end men wait for the ice carts. On the ring itself two more: men who take rent for the water in the tanks, and a company patrol that goes up and down before the shut shops.
import type { Vec } from '../../core/hook';
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import type { Box } from '../../zone/city/district';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { CARDS, finds } from './finds';
import { EELS, feedAt, shellsAt } from './glass-eels';
import { RING, facing, round, toCity } from './where';

const THIEVES = 'drowned-market.thieves', RENT = 'drowned-market.rent', PATROL = 'drowned-market.patrol', { spots } = card;
/** the hall's own metres: he comes from the stair at +z, so that is where they look. Who works in this water wears oilskins */
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: { ...OWN[id]!, look: 'oilskins' }, at: toCity(x, 0.05, z), facing: facing(0) });
/** he shares out what they take: as strong as two */
const HEAD = { ...OWN.docker!, look: 'oilskins', elite: true, name: 'Head thief', hp: OWN.docker!.hp * 2 };
/** m from the hall's middle: inside the ring of counters, whose nearest pillars stand at 12 */
const HALL = 9, a = toCity(HALL, -1, -HALL), b = toCity(-HALL, 3, HALL), from = (f: Foe): boolean => f.den === THIEVES;

/** on ring 1, by hall degrees and metres from the middle */
const ring = (deg: number, r: number): Vec => { const [x, z] = round(deg, r); return toCity(x, RING.y + 0.05, z); };
const box = (points: readonly Vec[], round_: number): Box => { const xs = points.map((p) => p.x), zs = points.map((p) => p.z), y = points[0]!.y; return { min: { x: Math.min(...xs) - round_, y: y - 1.5, z: Math.min(...zs) - round_ }, max: { x: Math.max(...xs) + round_, y: y + 2.5, z: Math.max(...zs) + round_ } }; };
/** They stand across the ring at 62 degrees, where nobody of the market walks any more (people.ts, CAMP), and look both ways */
const AT = 62, rent = (id: string, deg: number, r: number, looks: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: ring(AT + deg, r), facing: facing(AT + looks) });
/** The patrol's beat before the shut shops, 13.6 m along a chord: the ring is 6 m wide there, and its rail far enough */
const FROM = ring(-113, 27.9), TO = ring(-141, 27.9), BEAT = { x: TO.x - FROM.x, y: 0, z: TO.z - FROM.z }, along = Math.atan2(BEAT.x, BEAT.z), long = Math.hypot(BEAT.x, BEAT.z);
const guard = (side: number, back: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN.baton, at: { x: FROM.x - (BEAT.x * back + BEAT.z * side) / long, y: FROM.y, z: FROM.z - (BEAT.z * back - BEAT.x * side) / long }, facing: along });

/** the wide terrace in the east, before the rock: from the bridge they are seen over its whole length */
const ICE = 'drowned-market.ice', EAST = { x: 193.6, y: 103.05, z: 145 } as const, waits = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: EAST.x + x, y: EAST.y, z: EAST.z + z }, facing: -Math.PI / 2 });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [4, 6], finds,
  // once the stalls are shut she comes in with the water, at the hall's far wall
  rares: [{ id: 'glass-eel', name: 'Glass Eel', from: 19, to: 4, days: 6, at: ['wall'], level: 5, foe: { kind: 'rope_dart', variant: 'glass_eel', facing: facing(0) }, spots: { wall: spots.rare!.at } }], tables: [CARDS], board: spots.contract!.at,
  spots: { ...spots, trader: spots.shop!, 'trader-keeper': spots['shop-keeper']! },
  // (a camp's level is the highest it gets: it grows with him up to that, and is never above him)
  camps: [{ id: THIEVES, name: 'Tank thieves', level: 6, respawn: 60, mark: toCity(0, 0.05, 0), box: { min: { x: Math.min(a.x, b.x), y: a.y, z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), y: b.y, z: Math.max(a.z, b.z) } }, bands: [
    [man('docker', 0, 1.6), man('runner', -2.4, -0.6), man('cleaver', 2.2, -0.4)],
    [man('tollgun', 0.3, -2.2), man('cleaver', -1.9, 1), man('docker', 1.8, 1.3), man('cleaver', -0.2, 0.2)],
    [{ ...man('docker', 0, 0.2), own: HEAD }, man('cleaver', -2.2, 0.8), man('runner', 2.2, -0.8)],
  ] },
  { id: RENT, name: 'Rent men', level: 5, respawn: 60, mark: ring(AT, 27.4), box: box([ring(AT, 27.4)], 4.6), bands: [
    [rent('docker', 0, 28.6, 180), rent('cleaver', -4, 26.9, -90), rent('cleaver', 4, 27.1, 90)],
    [rent('tollgun', 1, 28.9, 180), rent('runner', -4, 27.2, -90), rent('cleaver', 4.5, 26.8, 90), rent('docker', 0, 26.6, 180)],
  ] },
  { id: ICE, name: 'Ice robbers', level: 6, respawn: 75, mark: EAST, box: box([EAST], 6.5), bands: [
    [waits('spear', -1.2, -1.2), waits('docker', .6, 1.4), waits('cleaver', 1.8, -1.6)],
    [waits('knives', -1, 1), waits('docker', .8, -1), waits('runner', 1.9, 1.3)],
  ] },
  { id: PATROL, name: 'Company patrol', level: 6, hard: true, respawn: 90, mark: FROM, walks: { by: BEAT, pace: 1.1, notices: 6.5 }, box: box([FROM, TO], 3.2), bands: [
    [{ kind: 'cleaver_boy', own: Object.assign(sergeant(), { elite: true, /* (2.6 is mission 1's: here he comes with two guards) */ hp: 1.4, dmg: 0.7, name: 'Patrol sergeant' }), at: FROM, facing: along }, guard(-0.9, 1.7), guard(0.9, 1.9)],
  ] }],
  jobs: [
    { id: 'drowned-market.tanks', name: 'Nobody empties the tanks', text: 'Beat the thieves in the hall', of: 3, counts: from, at: toCity(0, 0.05, 0) },
    { id: 'drowned-market.six', name: 'Quiet water', text: 'Beat them and those who come after', of: 6, counts: from, at: toCity(0, 0.05, 0) },
    { id: 'drowned-market.rent', name: 'Water costs nothing', text: 'Beat the men who take rent', of: 3, counts: (f) => f.den === RENT, at: ring(AT, 27.4) },
    { id: 'drowned-market.ice', name: 'Ice for the morning', text: 'Beat the men who rob the ice carts', of: 3, counts: (f) => f.den === ICE, at: EAST },
    { id: 'drowned-market.beat', name: 'The ring is ours', text: 'Beat whoever leads the patrol', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: FROM },
    // (nobody to fight: from then on they know him, and go with him wherever he wades in the hall)
    workOf('drowned-market.eels', 'What glows down there', 'Feed the glass eels in the hall', { kind: 'bring', take: { at: shellsAt(), word: 'Take the broken shells' }, give: { at: feedAt(), word: 'Throw them in' }, to: 'A few steps into the black water', tells: (have) => { EELS.is?.tells(have); } }),
  ],
};
