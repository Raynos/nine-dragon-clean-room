// The long tables as a place of their own in his save: a counter where he eats, served by the cook who stands there (people.ts).
import { workOf, type Ground } from '../../zone/grounds';
import { people } from './people';
import { TERRACE } from './card';
import { out, STANDS, TABLES } from './where';

const RAD = Math.PI / 180, stall = STANDS[4]!, mark = (a: number, o: number, turn: number) => { const [x, , z] = out(stall, a, o); return { at: { x, y: TERRACE + 0.03, z }, facing: (stall.turn + turn) * RAD }; };

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = {
  id: 'kitchen-line-arm', name: 'Kitchen Line', levels: [1, 3], camps: [], rares: [], jobs: [
    workOf('kitchen-line-arm.bowls', 'Two bowls, still hot', 'Bring two bowls to the last table', { kind: 'bring', take: { at: by('cook-0'), word: 'Take the bowls' }, give: { at: by(`table-${TABLES.length - 1}-0`), word: 'Put them down' }, to: 'To the far end of the tables', secs: 45 }),
  ],
  spots: { noodles: mark(-0.4, 1.5, 180), 'noodles-keeper': mark(-0.4, -0.55, 0) },
};
