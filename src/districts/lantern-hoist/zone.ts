// What there is on the bridge and at the hoist: a place of peace, with two views, one find, and the first lantern to light, which the whole gorge answers (sky-lanterns.ts).
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { LIT, SKY } from './sky-lanterns';

const S = card.spots; let had = 0;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], spots: S, people, rares: [], camps: [], jobs: [workOf('lantern-hoist.first', 'The first lantern', 'Light a paper lantern at the hoist', {
    kind: 'bring', take: { at: people.stands.find((p) => p.id === 'beans')!.at, word: 'Take a paper lantern' }, give: { at: LIT, word: 'Light it and let it go' }, to: 'Over the bridge, to the rail by the hoist', tells: (have) => { SKY.is?.tells(have, have === 2 && had === 1); had = have; } })], quiet: [S.rise!.at, S.lift!.at],
  finds: { views: [{ id: 'gorge', name: 'Between the tower and the rock', on: S.look!, from: -1.2, to: .5, shows: 90, down: .3 }, { id: 'boards', name: 'From the lanterns to the fire', on: S.sill!, from: -2.3, to: -.8, shows: 90, down: .5 }], hidden: [{ id: 'platform', look: 'suitcase', on: S['find 1']!, holds: { pockets: 16 } }] },
};
