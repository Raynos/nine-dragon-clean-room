// What there is to do in Sparrow Town's first street. A strip crew has come for the steel at its far end: the Company's men, and they bring a lamp.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Gambling } from '../../life/table-look';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { TRIED } from './dressing';
import { finds } from './finds';
import { BAYS, FLOOR, LEAN, NORTH, OUT, spot } from './where';

const STRIP = 'sparrow-town.strip', MID = 47, RAD = Math.PI / 180;
const at = (x: number, z: number, up = .05) => { const [X, Y, Z] = spot(x, z, up); return { x: X, y: Y, z: Z }; };
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(MID + x, z), facing: NORTH * RAD });
const low = at(MID - 7, 2.4), high = at(MID + 8.6, -2.4), from = (f: Foe): boolean => f.den === STRIP;
/** he has the order for the steel in his pocket */
const HEAD = { ...OWN.shield!, elite: true, name: 'Strip foreman', hp: OWN.shield!.hp * 2.75, dmg: 1.15 };
/** counting beads in the last bay, its open side to the street */
export const BEADS: Gambling = { spot: { id: 'sparrow beads', at: at((BAYS[5]!.from + BAYS[5]!.to) / 2, -4.15, .015), turn: (180 + LEAN) * RAD, hangs: 2.6 }, game: 'beads', name: 'Counting beads', word: 'Sit down and bet on the beads', hat: 'reed-hat' };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [13, 15], spots: card.spots, rares: [], board: card.spots.board!.at, tables: [BEADS],
  rounds: [{ id: 'sparrow-town.rivets', name: 'The bad rivet', word: 'Find the bad rivet', start: at(TRIED.from + 1, 1.05), facing: OUT * RAD, from: at(TRIED.from, TRIED.z, TRIED.y), to: at(TRIED.to, TRIED.z, TRIED.y), heads: TRIED.heads, finds: 3, medals: { bronze: 75, silver: 50, gold: 32 } }],
  finds,
  camps: [{ id: STRIP, name: 'Strip crew', level: 14, respawn: 60, mark: at(MID, 0), box: { min: { x: Math.min(low.x, high.x), y: FLOOR - 1, z: low.z }, max: { x: Math.max(low.x, high.x), y: FLOOR + 3, z: high.z } }, bands: [
    [man('baton', -1.6, .7), man('shield', .6, -.9), man('rifle', 3.4, .8)],
    [man('shield', -1.4, -.6), man('lampbreaker', .9, 1), man('baton', 1.2, -1.2), man('baton', 3.6, .3)],
    [{ ...man('baton', .4, .2), own: HEAD }, man('baton', -1.6, -1), man('rifle', 3.4, .8)],
  ] }],
  jobs: [
    { id: 'sparrow-town.steel', name: 'Hands off the steel', text: 'Beat those who strip the street', of: 3, counts: from, at: at(MID, 0) },
    // (from the coals to the bucket of who sets them, and he has to be quick)
    workOf('sparrow-town.hot', 'While it glows', 'Take a rivet out of the coals', { kind: 'bring', take: { at: card.spots.forge!.at, word: 'Take the rivet' }, give: { at: at(35.6, -1.5), word: 'Drop it in the bucket' }, to: 'Bring it down the street before it goes dark', secs: 16 }),
    workOf('sparrow-town.cone', 'The missing cone', 'Ask who has the catcher\'s cone', { kind: 'find', at: [at(12.4, .9), at(25.2, .9), at(35.6, -1.5)], word: 'Ask about the cone', no: 'Not here. Ask further on.' }),
    // (a chain begins: what he takes from the foreman is wanted twice, and there is one of it)
    { id: 'sparrow-town.cable', name: 'The cable', text: 'Beat the strip foreman, who has it', of: 1, counts: (f) => from(f) && f.rank === 'elite', at: at(MID, 0), chain: { through: ['hanging-village', 'white-wards'], next: ['hanging-village.cable', 'white-wards.cable'], says: 'Two want his cable: the Hanging Village and the White Wards. One gets it' } },
    { id: 'sparrow-town.six', name: 'And stay away', text: 'Beat them and those who come after', of: 6, counts: from, at: at(MID, 0) },
  ],
};
