// What there is to do at the foot of the porters' stair: men who take the new bars off whoever carries them, a view over the valley, two finds. It is a way, and not a street of its own.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { GATE, LEVELS, on, SOUTH, WIDENS, Y, type Level } from './where';

const by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (l: Level, a: number, b: number) => { const [x, z] = on(a, b); return { x, y: LEVELS[l] + .05, z }; };
const TOLL = 'foundry-stair.toll', S = card.spots, M = S.camp!.at, man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: -Math.PI / 2 });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [8, 10], rares: [], spots: S, people, keepers: ['skewers'], quiet: [S.skewers!.at],
  finds: { views: [{ id: 'valley', name: 'The valley from the porters\' stair', on: S.valley!, from: .9, to: 2.4, shows: 110, down: .25 }, { id: 'fires', name: 'The low houses and their fires', on: S.fires!, from: .7, to: 2.2, shows: 70, down: .3 }], hidden: [{ id: 'fence', look: 'satchel', on: S['find 1']!, holds: { pockets: 9 } }, { id: 'terrace', look: 'suitcase', on: S['find 2']!, holds: { pockets: 10 } }, { id: 'corner', look: 'bundle', on: S['find 3']!, holds: { pockets: 9 } }] },
  camps: [{ id: TOLL, name: 'Bar thieves', level: 9, respawn: 70, mark: M, box: { min: { x: -189, y: Y - 1.5, z: WIDENS + .6 }, max: { x: GATE.x - .8, y: Y + 3, z: SOUTH - .8 } }, bands: [[man('docker', -1.8, -.4), man('tollgun', 1.6, 1.8), man('runner', 1.4, -2)], [man('docker', -1.6, 1.4), man('docker', -1.4, -1.6), man('tollgun', 2, 0)]] }],
  jobs: [
    { id: 'foundry-stair.toll', name: 'Hot iron', text: 'Beat the bar thieves at the foot of the stair', of: 3, counts: (f) => f.den === TOLL, at: M },
    workOf('foundry-stair.soup', 'Two flights of soup', 'Bring the soup up to the old porter', { kind: 'bring', take: { at: by('sells-soup'), word: 'Take the soup' }, give: { at: by('rests-2'), word: 'Give him the soup' }, to: 'Up the stair, to the porter on the first terrace' }),
    workOf('foundry-stair.first', 'First up', 'Run up to the second terrace', { kind: 'run', word: 'Start running', secs: 45, through: [at(1, 10.4, 0), at(0, 10.4, 0)] }),
  ],
};
