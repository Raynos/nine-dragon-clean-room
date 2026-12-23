// What there is to do in the night market as a place of the open zone: a place of peace, its ways out and what lies hidden in it.
import card from '../../districts/night-market/place.json';
import type { Gambling } from '../life/table-look';
import type { Finds } from '../zone/finds';
import type { Ground } from '../zone/grounds';
import { SPOTS } from './spots';

/** where each lies is a spot of that name (spots.ts) */
const FINDS: Finds = {
  views: [{ id: 'rail', name: 'The gorge', from: Math.PI + 0.75, to: Math.PI - 0.6, shows: 30, down: 0.1 }],
  hidden: [
    { id: 'wreck', look: 'bundle', paint: 'red', holds: { pockets: 2 } }, { id: 'ice', look: 'sack', holds: { pockets: 2 } }, { id: 'lane', look: 'valise', paint: 'green', holds: { pockets: 3 } },
    { id: 'shops', look: 'parcels', holds: { pockets: 2 } }, { id: 'passage', look: 'chest', paint: 'red', holds: { pockets: 4 } }, { id: 'corner', look: 'sack', holds: { pockets: 2 } },
  ],
};
/** in the quiet corner by the light well, under the cable */
const BEADS: Gambling = { spot: { id: 'light well', at: { ...SPOTS.table!.at, y: 0 }, turn: Math.PI / 2, hangs: 3.4 }, game: 'beads', name: 'Counting beads', word: 'Sit down and bet on the beads', hat: 'reed-hat' };
/** (its own gangs are for levels 19 and 20 and get a place of their own behind a gate: here nobody fights) */
export const GROUND: Ground = { id: 'night-market', name: 'Night Market', levels: [1, 3], camps: [], jobs: [], rares: [], spots: SPOTS, ways: card.ways, finds: FINDS, tables: [BEADS] };
