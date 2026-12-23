// Porters' Row as a place of its own in his save: the third camp that has something of Luk's (story/crews.json). They hold the porters' water back, and
// who has beaten them once finds his cans half full (src/zone/open/luk.ts). The story and the finds are put in by those who make them.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job, type Rare } from '../../zone/grounds';
import { ROAD, spot } from '../west-market/where';
import { card } from './card';
import { finds } from './finds';
import { people } from './people';

const CANS = 'west-market.cans', [X, , Z] = spot(-80, -1), ROUND = 5.5;
const at = (x: number, z: number) => ({ x: X + x, y: ROAD + 0.05, z: Z + z });
/** he comes down the road from the north */
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(x, z), facing: Math.PI });
/** he has the tap's handle in his pocket: as strong as two */
const HEAD = { ...OWN.docker!, elite: true, name: 'Head water thief', hp: OWN.docker!.hp * 2 };
/** who stands there, by his name in people.ts */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = {
  id: 'porters-row', name: 'West Market', levels: [1, 4], spots: card.spots, finds,
  // his shift is over at five: he comes home by the row, and sits down with nobody
  rares: each<Rare>('porters-row', 'rare', { 'night-porter': (id) => ({ id, name: 'Night Porter', from: 5, to: 9, days: 6, at: ['row-end'], level: 4, foe: { kind: 'cleaver_boy', variant: 'night_porter', facing: 0 }, spots: { 'row-end': card.spots.end!.at } }) }),
  camps: [{ id: CANS, name: 'Water thieves', level: 4, respawn: 60, mark: at(0, 0), box: { min: { x: X - ROUND, y: ROAD - 1.5, z: Z - ROUND }, max: { x: X + ROUND, y: ROAD + 2.5, z: Z + ROUND } }, bands: [
    [man('docker', -1.7, -0.6), man('cleaver', 1.2, -1), man('runner', 0.2, 1.7)],
    [man('cleaver', 0.3, -1.5), man('docker', -2, 0.4), man('tollgun', 1.6, 0.9), man('runner', -0.3, 2.3)],
    [{ ...man('docker', 0, -0.4), own: HEAD }, man('cleaver', -1.9, 0.9), man('runner', 1.8, 1.1)],
  ] }],
  jobs: each<Job>('porters-row', 'contract', {
    'west-market.water': (id) => ({ id, name: 'Full cans again', text: 'Beat those who hold the water', of: 3, counts: (f) => f.den === CANS, at: at(0, 0) }),
    'west-market.dry-shoes': (id) => workOf(id, 'Dry shoes', 'Fetch a pair from the shoe seller', { kind: 'bring', take: { at: by('shoes'), word: 'Take the shoes' }, give: { at: by('counts'), word: 'Hand them over' }, to: 'Bring them to the count in the freight hall' }),
    'west-market.hall-door': (id) => workOf(id, 'Nobody empties the hall', 'Hold the freight hall\'s door', { kind: 'hold', at: card.spots.hall!.at, word: 'Stand in the door', reach: 4.5, secs: 45, level: 4, from: [card.spots.row!.at, card.spots.food!.at], men: [OWN.docker!, OWN.cleaver!, OWN.cleaver!, OWN.runner!] }),
  }),
};
