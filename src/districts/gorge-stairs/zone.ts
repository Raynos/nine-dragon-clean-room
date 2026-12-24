// The public stair up the gorge as a place of its own in his save: seven storeys, a view, and a bowl of soup that has to be at the top while it is hot. Nobody fights here.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { LOW } from './where';

const S = card.spots, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [8, 13], camps: [], rares: [], spots: S, people,
  jobs: [workOf('gorge-stairs.soup', 'Seven storeys, still hot', 'Carry a bowl up before it is cold', { kind: 'bring', take: { at: { x: -81.5, y: LOW + .03, z: -177.6 }, word: 'Take the soup' }, give: { at: by('talks-1'), word: 'Hand it over' }, to: 'Up the stair, to the last landing', secs: 60 })],
  finds: { views: [{ id: 'gorge', name: 'Down the gorge, from the stair over the coffin makers', on: S.view!, from: .6, to: 2.5, shows: 120, down: .15 }], hidden: [{ id: 'crates', look: 'satchel', on: S['find 1']!, holds: { pockets: 8 } }] },
};
