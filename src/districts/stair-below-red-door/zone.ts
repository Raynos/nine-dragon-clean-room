// The stairs under Red Door as a place of their own in his save. Nobody fights here: it is a way, and people live on it. The soup at the top is ready, and the porters 128 m lower hear it by the bells.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { BELLS, on } from './galleries';
import { people } from './people';

const S = card.spots, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
/** a step in from the railing, before each bell */
const before = BELLS.map(({ at: [x, y, z], turn }) => { const a = turn * Math.PI / 180; return { x: x + Math.sin(a) * .8, y: y + .05, z: z + Math.cos(a) * .8 }; });
const [rx, ry, rz] = on('upper', 175, 5, 2.4, .05);
export const zone: Ground = {
  id: 'stair-below-red-door', name: 'Red Door', levels: [2, 4], camps: [], rares: [], spots: S, people,
  finds: {
    views: [{ id: 'gorge', name: 'The gorge from the seven bells', on: S.view!, from: -1.75, to: -.25, shows: 130, down: .25 }],
    hidden: [{ id: 'washing', look: 'bundle', on: S['find 1']!, holds: { pockets: 5 } }, { id: 'landing', look: 'satchel', on: S['find 2']!, holds: { pockets: 6 } }],
  },
  jobs: [
    workOf('stair-below-red-door.bells', 'Seven bells to supper', 'Ring the bells down the stairs, one after the other', { kind: 'run', word: 'Ring them to supper', secs: 150, through: [{ x: rx, y: ry, z: rz }, ...before] }),
    workOf('stair-below-red-door.soup', 'The soup goes down', 'Carry the pot to the porters at the foot', { kind: 'bring', take: { at: by('soup'), word: 'Take the pot of soup' }, give: { at: by('tea'), word: 'Put the pot down' }, to: 'Down both stairs, to the porters\u2019 tea stall' }),
  ],
};
