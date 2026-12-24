// What there is to do on the stair to the New Tower: men who want money of whoever goes up, tea to carry, a kite for a child; two views, three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { TERRACES, levelOf } from './plan';

const TOLL = 'tower-stair.toll', M = card.spots.yard!.at, Y = levelOf('yard'), { x0, x1, z0, z1 } = TERRACES.yard, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI / 2 });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [3, 5], rares: [], spots: card.spots, people, keepers: ['tea'], quiet: [card.spots.tea!.at, card.spots.kites!.at],
  finds: {
    views: [{ id: 'gorge', name: 'Halfway up', on: card.spots.gorge!, from: 1.2, to: 3.4, shows: 90, down: 0.2 }, { id: 'market', name: 'Over the market’s roofs', on: card.spots.top!, from: 2.2, to: 4.1, shows: 90, down: 0.35 }],
    hidden: [{ id: 'under-the-roof', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 5 } }, { id: 'behind-the-crates', look: 'bundle', on: card.spots['find 2']!, holds: { pockets: 6 } }, { id: 'under-the-kites', look: 'suitcase', on: card.spots['find 3']!, holds: { pockets: 6 } }],
  },
  camps: [{ id: TOLL, name: 'Stair men', level: 4, respawn: 60, mark: M, box: { min: { x: x0 + 0.5, y: Y - 1.5, z: z0 + 0.5 }, max: { x: x1 - 0.4, y: Y + 2.5, z: z1 - 0.5 } }, bands: [
    [man('cleaver', -1.4, -1.6), man('runner', 1.4, 0.4), man('docker', -0.4, 2)],
    [man('docker', 0.2, -0.6), man('cleaver', -1.9, 1.6), man('cleaver', 1.8, 1.3)],
  ] }],
  jobs: [
    { id: 'tower-stair.toll', name: 'Nobody owns a stair', text: 'Beat the men who want a toll', of: 3, counts: (f) => f.den === TOLL, at: M },
    workOf('tower-stair.kite', 'The red one', 'Take the kite to the woman at the top', { kind: 'bring', take: { at: by('kite-maker'), word: 'Take the kite' }, give: { at: by('has-letter'), word: 'Give her the kite' }, to: 'Take it to the top of the stair' }),
    workOf('tower-stair.tea', 'He carries, she pours', 'Bring the tea to the man who is out of breath', { kind: 'bring', take: { at: by('drinks-1'), word: 'Take the tea' }, give: { at: by('out-of-breath'), word: 'Give him the tea' }, to: 'He stands at the landing' }),
  ],
};
