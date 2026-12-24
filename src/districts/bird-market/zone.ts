// What there is to do in the bird market: men with lime twigs who take the birds off the bars, millet for the one who sings, a cloth to be laid over the cages before the wind, a lost thrush to ask
// after; two views from the market and one from the ledge, three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

const TWIGS = 'bird-market.twigs', S = card.spots, M = S.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
/** he carries the sack with the birds */ const HEAD = { ...OWN.spear!, elite: true, name: 'Lime twig Hung', hp: OWN.spear!.hp * 2.6, dmg: 1.15 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [13, 15], rares: [], spots: S, people, keepers: ['tea'], quiet: [S.tea!.at, S.contest!.at], board: at(195.2, 220.2),
  finds: {
    views: [{ id: 'gorge', name: 'Over the gorge from the bird market', on: S.gorge!, from: -2.6, to: -.6, shows: 90, down: .1 }, { id: 'south', name: 'The far shore', on: S.south!, from: -1.2, to: .9, shows: 80, down: .1 }],
    hidden: [{ id: 'millet', look: 'satchel', on: S['find 1']!, holds: { pockets: 12 } }, { id: 'cart', look: 'bundle', on: S['find 2']!, holds: { pockets: 12 } }, { id: 'ledge', look: 'suitcase', on: S['find 3']!, holds: { pockets: 16 } }],
  },
  camps: [{ id: TWIGS, name: 'Lime twig men', level: 14, respawn: 75, mark: M, box: { min: { x: 191.4, y: Y - 1.5, z: 237.4 }, max: { x: 200.2, y: Y + 2.6, z: 247 } }, bands: [
    [man('knives', -1.6, -1), man('spear', 1.2, -.6), man('dashsword', .1, 1.8)],
    [man('spear', -1.4, 1), man('knives', 1.3, 1.3), man('knives', .2, -1.6), man('spear', 2, -1.2)],
    [{ ...man('spear', .2, .4), own: HEAD }, man('knives', -1.8, -.8), man('dashsword', 1.8, .8)],
  ] }],
  jobs: [
    { id: 'bird-market.twigs', name: 'Off the bars', text: 'Beat the men who take the birds', of: 3, counts: (f) => f.den === TWIGS, at: M },
    workOf('bird-market.millet', 'Sing for your supper', 'Bring the champion his millet', { kind: 'bring', take: { at: by('sells-seed'), word: 'Take the millet' }, give: { at: by('champion'), word: 'Give him the millet' }, to: 'Bring it to the bars before he stops' }),
    workOf('bird-market.thrush', 'One cage is open', 'Ask whose thrush it is', { kind: 'find', at: ['cage-1', 'cage-2', 'cage-3', 'mends-cages'].map(by), word: 'Ask about the thrush', no: 'Mine is here. Hear him?' }),
    workOf('bird-market.wind', 'The wind is coming', 'Run and have the cages covered', { kind: 'run', word: 'Start running', secs: 36, through: [at(192.4, 193), at(191.9, 206), at(192, 219), at(193.4, 232), at(200.8, 233), at(200.4, 215), at(200, 193.6), at(193, 190.4)] }),
    { id: 'bird-market.sack', name: 'What is in his sack', text: 'Beat Lime twig Hung', of: 1, counts: (f) => f.den === TWIGS && f.rank === 'elite', at: M },
  ],
};
