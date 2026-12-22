// The long tables as a place of their own in his save: a counter where he eats, served by the cook who stands there (people.ts).
import type { Ground } from '../../zone/grounds';
import { TERRACE } from './card';
import { out, STANDS } from './where';

const RAD = Math.PI / 180, stall = STANDS[4]!, mark = (a: number, o: number, turn: number) => { const [x, , z] = out(stall, a, o); return { at: { x, y: TERRACE + 0.03, z }, facing: (stall.turn + turn) * RAD }; };
export const zone: Ground = {
  id: 'kitchen-line-arm', name: 'Kitchen Line', levels: [1, 3], camps: [], rares: [], jobs: [],
  spots: { noodles: mark(-0.4, 1.5, 180), 'noodles-keeper': mark(-0.4, -0.55, 0) },
};
