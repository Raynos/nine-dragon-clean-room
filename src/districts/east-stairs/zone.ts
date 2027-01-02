// What there is to do on the east stair: those who take a toll on the half-way terrace, a bowl to be carried up a landing, a lamp nobody lit, a race to the ring road; two views and three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { LEVELS, on, type Level } from './where';

const TOLL = 'east-stairs.toll', S = card.spots, M = S.camp!.at, Y = LEVELS[3], by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (level: Level, a: number, b: number) => { const [x, z] = on(level, a, b); return { x, y: LEVELS[level] + .05, z }; };
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: 0 });
const HEAD = { ...OWN.tollgun!, elite: true, name: 'Half-way Kwan', hp: OWN.tollgun!.hp * 2.8, dmg: 1.15 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [13, 15], rares: [], spots: S, people, keepers: ['noodles'], quiet: [S.noodles!.at],
  finds: {
    views: [{ id: 'gorge', name: 'The city from the east stair', on: S.gorge!, from: -1.8, to: -.4, shows: 120, down: .1 }, { id: 'roofs', name: 'Over the roofs from the ring road', on: S.roofs!, from: -1.8, to: -.4, shows: 120, down: .1 }],
    hidden: [{ id: 'cards', look: 'satchel', on: S['find 1']!, holds: { pockets: 12 } }, { id: 'toll', look: 'suitcase', on: S['find 2']!, holds: { pockets: 16 } }, { id: 'shrine', look: 'bundle', on: S['find 3']!, holds: { pockets: 12 } }],
  },
  camps: [{ id: TOLL, name: 'Toll men', level: 14, /* (missions 3 and 4 lead past them: whoever is three levels below them they let by, until he strikes) */ lets: 11, respawn: 75, mark: M, box: { min: { x: 191.8, y: Y - 1.5, z: 170.6 }, max: { x: 202.6, y: Y + 3, z: 182.8 } }, bands: [
    [man('cleaver', -1.8, -.8), man('tollgun', 1.6, -1.4), man('runner', .2, 1.8)], [man('docker', -1.4, .9), man('cleaver', 1.4, 1.2), man('tollgun', 0, -2)], [{ ...man('tollgun', .2, .2), own: HEAD }, man('docker', -2, -1), man('cleaver', 1.8, 1)],
  ] }],
  jobs: [
    { id: 'east-stairs.toll', name: 'Pay with your legs', text: 'Beat the toll men on the half-way terrace', of: 3, counts: (f) => f.den === TOLL, at: M },
    workOf('east-stairs.bowl', 'One bowl, one flight up', 'Carry the noodles up to Porter Shek', { kind: 'bring', take: { at: at(1, -.5, -.9), word: 'Take the bowl' }, give: { at: by('waits-for-bowls'), word: 'Give him the bowl' }, to: 'Up the stair while it is hot' }),
    workOf('east-stairs.lamp', 'Who lights the ropes', 'Ask who lights the red lanterns', { kind: 'find', at: ['asks-1', 'asks-2', 'asks-3', 'keeps-shrine'].map(by), word: 'Ask about the lanterns', no: 'Not me. Ask higher up.' }),
    { id: 'east-stairs.kwan', name: 'Half-way Kwan', text: 'Beat Half-way Kwan', of: 1, counts: (f) => f.den === TOLL && f.rank === 'elite', at: M },
  ],
};
