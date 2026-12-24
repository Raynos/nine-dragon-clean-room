// What there is on the slag road: no gang, for the lift and the soup are everybody's; a round of work with the brass that came down, and one with the cook's bowls.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

const S = card.spots, at = (x: number, z: number) => ({ x, y: Y + .05, z }), by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], rares: [], camps: [], spots: S, people, quiet: [S.rise!.at],
  finds: { views: [{ id: 'up', name: 'Up the brass lift', on: S.view!, from: -2, to: -1.1, shows: 90, down: -.3 }], hidden: [{ id: 'wall', look: 'satchel', on: S['find 1']!, holds: { pockets: 9 } }, { id: 'corner', look: 'suitcase', on: S['find 2']!, holds: { pockets: 10 } }, { id: 'coke', look: 'bundle', on: S['find 3']!, holds: { pockets: 9 } }] },
  jobs: [
    workOf('slag-road.brass', 'Before it is cold', 'Bring the furnace man his brass', { kind: 'bring', take: { at: at(-168.4, 97.6), word: 'Take the brass' }, give: { at: by('stoker'), word: 'Give him the brass' }, to: 'Along the road and round the corner, to the man with his hands on his hips' }),
    workOf('slag-road.bowl', 'One bowl short', 'Ask who still has a bowl of the cook\'s', { kind: 'find', at: ['tells', 'waits', 'eats'].map(by), word: 'Ask for the bowl', no: 'I gave mine back. Look, clean hands.' }),
    workOf('slag-road.coke', 'A pound of warm', 'Bring the soup cook her coke', { kind: 'bring', take: { at: by('weighs'), word: 'Take the coke' }, /* (over her counter: she stands too far behind it) */ give: { at: at(-158.6, 92.2), word: 'Give her the coke' }, to: 'Along the road and round the corner, to the soup by the lift' }),
  ],
};
