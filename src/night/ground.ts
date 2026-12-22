// What there is to do in the night market as a place of the open zone: a place of peace, its ways out and what lies hidden in it.
import card from '../../districts/night-market/place.json';
import type { Finds } from '../zone/finds';
import type { Ground } from '../zone/grounds';
import { SPOTS } from './spots';

/** where each lies is a spot of that name (spots.ts) */
const FINDS: Finds = {
  views: [{ id: 'rail', name: 'The gorge', from: Math.PI + 0.75, to: Math.PI - 0.6, shows: 30, down: 0.1 }],
  hidden: [
    { id: 'wreck', look: 'bundle', paint: 'red', holds: { pockets: 2 } }, { id: 'ice', look: 'sack', holds: { pockets: 2 } }, { id: 'lane', look: 'valise', paint: 'green', holds: { pockets: 3 } },
    { id: 'shops', look: 'parcels', holds: { pockets: 2 } }, { id: 'passage', look: 'chest', paint: 'red', holds: { pockets: 4 } },
  ],
};
/** (its own gangs are for levels 19 and 20 and get a place of their own behind a gate: here nobody fights) */
export const GROUND: Ground = { id: 'night-market', name: 'Night Market', levels: [1, 3], camps: [], jobs: [], rares: [], spots: SPOTS, ways: card.ways, finds: FINDS };
