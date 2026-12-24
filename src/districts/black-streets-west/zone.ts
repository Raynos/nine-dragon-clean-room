// What there is to do on the west bank: the men who take their share of every boat, a crate and a purse to carry; three finds, one of them at the foot of the pipes behind the gang, and two long views.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y, turnAt, west } from './where';

const RATS = 'black-streets-west.rats', { spots } = card, ROUND = 6.5, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const at = (n: number, along: number, out: number) => { const [x, z] = west(n, along, out); return { x, y: Y + .05, z }; };
/** they look downstream: from there he comes */
const man = (id: string, n: number, along: number, out: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(n, along, out), facing: (turnAt(n) + 90) * Math.PI / 180 });
const HEAD = { ...OWN.hookman!, elite: true, name: 'Head wharf rat', hp: OWN.hookman!.hp * 4, dmg: 1.75 };
const M = at(5, 4.4, 2.8), round = (m: typeof M) => ({ min: { x: m.x - ROUND, y: Y - 1.5, z: m.z - ROUND }, max: { x: m.x + ROUND, y: Y + 2.5, z: m.z + ROUND } });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], rares: [], spots, people, keepers: ['tea', 'trader'], quiet: [spots.tea!.at, spots.trader!.at], board: spots.contract!.at,
  finds: {
    views: [{ id: 'river', name: 'Lamps on the black river', on: spots.river!, from: spots.river!.facing - 1.1, to: spots.river!.facing + 1.1, shows: 70, down: .2 }, { id: 'down', name: 'Down Lamp Bank', on: spots.down!, from: spots.down!.facing - 1.1, to: spots.down!.facing + 1.1, shows: 70, down: .2 }],
    hidden: [{ id: 'crates', look: 'satchel', on: spots['find 1']!, holds: { pockets: 8 } }, { id: 'hall', look: 'bundle', on: spots['find 2']!, holds: { pockets: 9 } }, { id: 'pipes', look: 'red-chest', on: spots['find 3']!, holds: { pockets: 13 } }],
  },
  camps: [
    { id: RATS, name: 'Wharf rats', level: 11, respawn: 60, mark: M, box: round(M), bands: [
      [man('hookman', 5, 5.6, 1.6), man('cleaver', 5, 4, 3.6), man('docker', 5, 3, 1.8)], [man('docker', 5, 5.4, 3.4), man('runner', 5, 3.6, 1.6), man('hookman', 5, 2.8, 3.6)],
      [{ ...man('hookman', 5, 4.2, 2.4), own: HEAD }, man('cleaver', 5, 2.8, 3.7), man('runner', 5, 5.7, 1.4)],
    ] },
  ],
  jobs: each<Job>(card.id, 'contract', {
    'black-streets-west.rats': (id) => ({ id, name: 'A share of every boat', text: 'Beat the wharf rats on the upper deck', of: 3, counts: (f) => f.den === RATS, at: M }),
    'black-streets-west.crate': (id) => workOf(id, 'It came by boat', 'Carry the crate to the hall', { kind: 'bring', take: { at: by('boatman'), word: 'Take the crate' }, give: { at: by('bank'), word: 'Hand it over' }, to: 'Bring it to the hall over the river' }),
    'black-streets-west.winnings': (id) => workOf(id, 'He left before the last throw', 'Bring him what he won', { kind: 'bring', take: { at: by('bank'), word: 'Take the purse' }, give: { at: by('smokes'), word: 'Give him his winnings' }, to: 'He stands on the lane by the stair tower' }),
  }),
};
