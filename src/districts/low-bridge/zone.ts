// What there is to do on the low bridge: those who break the wheels so that nobody has wind but they, a gift for the lucky stall, four who know where the draught comes from, a race with it; two views, three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { by, CAMP, DECK, LANE, ring, Y, type XZ } from './where';

const BREAK = 'low-bridge.breakers', S = card.spots, M = S.camp!.at, who = (id: string) => people.stands.find((p) => p.id === id)!.at, at = ([x, z]: XZ) => ({ x, y: Y + .05, z }), RAD = Math.PI / 180;
/** by degrees and metres from the tower's middle; they look to where he comes from */
const man = (id: string, deg: number, r: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(ring(deg, r)), facing: (deg + 90) * RAD });
const BOSS = { ...OWN.docker!, elite: true, name: 'Still Air Fong', hp: OWN.docker!.hp * 2.6, dmg: 1.12 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [5, 8], rares: [], spots: S, people, keepers: ['tea'], quiet: [S.tea!.at], board: at([-97.6, 1.4]),
  finds: {
    views: [{ id: 'gorge', name: 'The gorge from the low bridge', on: S.gorge!, from: -1.1, to: 1.1, shows: 100, down: .12 }, { id: 'tower', name: 'Down through the main tower', on: S.over!, from: -58 * RAD, to: 82 * RAD, shows: 60, down: .3 }],
    hidden: [{ id: 'arcade', look: 'satchel', on: S['find 1']!, holds: { pockets: 10 } }, { id: 'alcove', look: 'suitcase', on: S['find 2']!, holds: { pockets: 14 } }, { id: 'gate', look: 'bundle', on: S['find 3']!, holds: { pockets: 10 } }],
  },
  camps: [{ id: BREAK, name: 'Wheel breakers', level: 7, respawn: 70, mark: M, /* the alcoves on the ring's northern side */ box: { min: { x: 1.2, y: Y - 1.5, z: -42.4 }, max: { x: 19.6, y: Y + 3, z: -26.6 } }, bands: [
    [man('cleaver', CAMP.deg + 4, 37), man('runner', CAMP.deg - 3, 40)], [man('docker', CAMP.deg, 37), man('cleaver', CAMP.deg - 5, 39), man('runner', CAMP.deg + 5, 41)], [{ ...man('docker', CAMP.deg - 1, 38), own: BOSS }, man('cleaver', CAMP.deg + 5, 37), man('runner', CAMP.deg - 6, 41)],
  ] }],
  jobs: [
    { id: 'low-bridge.breakers', name: 'Still air', text: 'Beat the men who break the wheels', of: 2, counts: (f) => f.den === BREAK, at: M },
    workOf('low-bridge.wheels', 'Nine new wheels', 'Bring Lucky Pang the new wheels', { kind: 'bring', take: { at: who('folds'), word: 'Take the wheels' }, give: { at: who('waits-wheels'), word: 'Give him the wheels' }, to: 'Over the bridge, and keep them out of the wind' }),
    workOf('low-bridge.draught', 'Where the wind comes from', 'Ask who knows where the draught begins', { kind: 'find', at: ['wind-1', 'wind-2', 'wind-3', 'wind-4'].map(who), word: 'Ask about the wind', no: 'From below, my mother said. She said that of everything.' }),
    workOf('low-bridge.race', 'Before the wheels stop', 'Run from the deck round the ring', { kind: 'run', word: 'Start running', secs: 34, through: [at(by(DECK, 6.4, -.8)), at([-94, -.7]), at([-80, -.7]), at([-66, -.7]), at([-52, -.7]), ...[0, 1, 5, 8, 12].map((i) => at(LANE[i]!))] }),
    { id: 'low-bridge.fong', name: 'Still Air Fong', text: 'Beat Still Air Fong', of: 1, counts: (f) => f.den === BREAK && f.rank === 'elite', at: M },
  ],
};
