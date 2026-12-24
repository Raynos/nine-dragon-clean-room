// What there is to do on Rope Street: the men who cut the porters' ropes, in the yard over the sea, and their chief behind them; a sack to be carried up two terraces, a run up to the road
// against the clock; two views and three finds, one of them at the top of the narrow stair in the rock.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { BACK, LEVELS, on, SEA, Y, type Level } from './where';

const ROPES = 'rope-street.cutters', CHIEF = 'rope-street.chief', S = card.spots, M = S.camp!.at, C = S.chief!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (l: Level, a: number, b: number) => { const [x, z] = on(a, b); return { x, y: LEVELS[l] + .05, z }; };
const man = (m: typeof M, id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: m.x + x, y: m.y, z: m.z + z }, facing: Math.PI });
const HEAD = { ...OWN.docker!, elite: true, name: 'Hook Lau', hp: OWN.docker!.hp * 2.4 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [4, 6], rares: [], spots: S, people, keepers: ['tea'], quiet: [S.tea!.at],
  finds: {
    views: [{ id: 'gorge', name: 'The gorge from Rope Street', on: S.gorge!, from: .5, to: 2.5, shows: 120, down: .15 }, { id: 'sea', name: 'The yard over the sea', on: S.sea!, from: -.9, to: 1.2, shows: 90, down: .15 }],
    hidden: [{ id: 'lane', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'rock', look: 'suitcase', on: S['find 2']!, holds: { pockets: 12 } }, { id: 'yard', look: 'bundle', on: S['find 3']!, holds: { pockets: 8 } }],
  },
  camps: [
    { id: ROPES, name: 'Rope cutters', level: 5, respawn: 60, mark: M, box: { min: { x: BACK + .6, y: Y - 1.5, z: 223 }, max: { x: -200.9, y: Y + 3, z: 236.6 } }, bands: [
      [man(M, 'cleaver', -1.8, -.8), man(M, 'runner', 1.7, .2), man(M, 'cleaver', .2, 2)], [man(M, 'docker', 0, .3), man(M, 'cleaver', -2, 1.4), man(M, 'runner', 2, -.8)], [man(M, 'cleaver', -1.4, -1.2), man(M, 'tollgun', 1.8, 1.8), man(M, 'docker', .2, .6)],
    ] },
    { id: CHIEF, name: 'Hook Lau\'s yard', level: 6, respawn: 90, mark: C, box: { min: { x: BACK + .6, y: Y - 1.5, z: 239.6 }, max: { x: -201.2, y: Y + 3, z: SEA - .4 } }, bands: [[{ ...man(C, 'docker', 0, .4), own: HEAD }, man(C, 'cleaver', -2.2, -1), man(C, 'runner', 2.2, -.6)]] },
  ],
  jobs: [
    { id: 'rope-street.cutters', name: 'Who cuts the ropes', text: 'Beat the rope cutters in the yard', of: 3, counts: (f) => f.den === ROPES, at: M },
    workOf('rope-street.sack', 'Two terraces up', 'Carry the sack up to Porter Ngan', { kind: 'bring', take: { at: by('weighs'), word: 'Take the sack' }, give: { at: by('waits-sack'), word: 'Give him the sack' }, to: 'Up the stair, he waits on the second terrace' }),
    workOf('rope-street.count', 'One load too few', 'Ask who saw the load that fell', { kind: 'find', at: ['fruit', 'lodger', 'looks-up', 'rests-3'].map(by), word: 'Ask about the load', no: 'Not from here. Ask further up.' }),
    workOf('rope-street.stair', 'Faster than the rope', 'Run up to the porters\' road', { kind: 'run', word: 'Start running', secs: 75, through: [at(4, 5, 0), at(3, 0, 0), at(2, 0, 0), at(1, 0, 0), at(0, 0, 0)] }),
    { id: 'rope-street.lau', name: 'Hook Lau', text: 'Beat Hook Lau in his yard', of: 1, counts: (f) => f.den === CHIEF && f.rank === 'elite', at: C },
  ],
};
