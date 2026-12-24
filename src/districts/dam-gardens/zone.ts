// What there is to do in the dam gardens: water for the melons, eggs for the card table, and the question whose turn it is. Two views and three finds. Nobody fights here.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { stool } from './plan';
import { Y } from './where';

const by = (id: string) => people.stands.find((p) => p.id === id)!.at, { dam, water } = card.spots, RAD = Math.PI / 180, free = stool(1, 0);
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], camps: [], rares: [], spots: card.spots, people,
  finds: {
    views: [{ id: 'dam', name: 'The dam from the gardens', on: dam!, from: dam!.facing - .9, to: dam!.facing + .9, shows: 120, down: .1 }, { id: 'water', name: 'Over the water', on: water!, from: water!.facing - .9, to: water!.facing + .9, shows: 90, down: .1 }],
    hidden: [{ id: 'corner', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 5 } }, { id: 'washing', look: 'bundle', on: card.spots['find 2']!, holds: { pockets: 4 } }, { id: 'stair', look: 'kitbag', on: card.spots['find 3']!, holds: { pockets: 6 } }],
  },
  // (beside the old man on the bench under the pine, and the free stool at the second table)
  seats: [{ id: 'dam bench', at: { x: 88.82, y: Y + .02, z: -233.95 }, facing: -98 * RAD, up: .46, word: 'Sit down' }, { id: 'dam table', at: { x: free[0], y: Y + .02, z: free[1] }, facing: free[2] * RAD, up: .43, word: 'Sit down with them' }],
  jobs: [
    workOf('dam-gardens.water', 'Water for the melons', 'Bring Mrs Lo a can of water', { kind: 'bring', take: { at: by('tap'), word: 'Take the can' }, give: { at: by('melons'), word: 'Give her the water' }, to: 'Mrs Lo stands by her beds, along the way' }),
    workOf('dam-gardens.eggs', 'Six eggs', 'Bring the eggs to the card table', { kind: 'bring', take: { at: by('feeds'), word: 'Take the eggs' }, give: { at: by('lends'), word: 'Give him the eggs' }, to: 'Old Tam waits by the roof over the tables' }),
    workOf('dam-gardens.shears', 'Whose shears are these?', 'Ask whose shears lay in the beans', { kind: 'find', at: ['weeds-1', 'weeds-2', 'cuts'].map(by), word: 'Show the shears', no: 'Mine hang at home. Ask further on.' }),
  ],
};
