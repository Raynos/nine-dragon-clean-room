// What there is to fight, to take on and to buy in the Drowned Market. Tank thieves stand in the middle of the flooded hall, where Madam Rain is met in
// mission 4: nobody of the market goes there, and he sees them from the stair. Work is given on ring 1, and the trader has his counter in the blind yard.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { CARDS, finds } from './finds';
import { facing, toCity } from './where';

const THIEVES = 'drowned-market.thieves', { spots } = card;
/** the hall's own metres: he comes from the stair at +z, so that is where they look */
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: toCity(x, 0.05, z), facing: facing(0) });
/** he shares out what they take: as strong as two */
const HEAD = { ...OWN.docker!, elite: true, name: 'Head thief', hp: OWN.docker!.hp * 2 };
/** m from the hall's middle: inside the ring of counters, whose nearest pillars stand at 12 */
const HALL = 9, a = toCity(HALL, -1, -HALL), b = toCity(-HALL, 3, HALL), from = (f: Foe): boolean => f.den === THIEVES;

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
  ] }],
  jobs: [
    { id: 'drowned-market.tanks', name: 'Nobody empties the tanks', text: 'Beat the thieves in the hall', of: 3, counts: from, at: toCity(0, 0.05, 0) },
    { id: 'drowned-market.six', name: 'Quiet water', text: 'Beat them and those who come after', of: 6, counts: from, at: toCity(0, 0.05, 0) },
  ],
};
