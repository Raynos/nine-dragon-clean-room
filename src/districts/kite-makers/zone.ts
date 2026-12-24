// What there is to do in the kite makers' street: men who cut other people's string off its reels, a knot to ask about, a kite to be tied on over the yard, a run with the storm warning; two views
// and three finds, one of them up on the yard's roof. And kites are flown against each other at the lip (src/zone/open/kite-fights.ts).
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { COVER, LINES, Y, rim } from './plan';

const STRING = 'kite-makers.string', S = card.spots, M = S.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (x: number, z: number) => ({ x, y: Y + .05, z });
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: 0 });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], rares: [], spots: S, people, keepers: ['noodles'], quiet: [S.noodles!.at], board: S.board!.at,
  finds: {
    views: [{ id: 'corner', name: 'The cliff\'s corner', on: S.corner!, from: -2.9, to: -.9, shows: 90, down: .2 }, { id: 'lip', name: 'Down from the kite makers', on: S.lip!, from: -2.4, to: -.7, shows: 80, down: .35 }],
    hidden: [{ id: 'cover', look: 'satchel', on: S['find 1']!, holds: { pockets: 16 } }, { id: 'hall', look: 'cane-case', on: S['find 2']!, holds: { pockets: 12 } }, { id: 'ground', look: 'bundle', paint: 'red', on: S['find 3']!, holds: { pockets: 14 } }],
  },
  kiteFights: [{ id: 'kite-makers.lines', name: 'Line over line', word: 'Take a line', start: S.line!.at, facing: S.line!.facing, rival: at(...LINES.other), medals: { bronze: 1, silver: 2, gold: 3 } }],
  camps: [{ id: STRING, name: 'String men', level: 17, respawn: 90, mark: M, box: { min: { x: M.x - 5.2, y: M.y - 1.5, z: M.z - 6.5 }, max: { x: M.x + 3.8, y: M.y + 2.5, z: M.z + 6 } }, bands: [
    [man('knives', -1.4, -.8), man('spear', 1.2, -.4), man('dashsword', .1, 1.9)],
    [man('spear', -1.2, 1), man('knives', 1.1, 1.2), man('knives', 0, -1.5)],
  ] }],
  jobs: [
    { id: 'kite-makers.string', name: 'String by the metre', text: 'Beat the men who cut the string off the reels', of: 3, counts: (f) => f.den === STRING, at: M },
    workOf('kite-makers.knot', 'Whose knot is this?', 'Ask the makers whose knot it is', { kind: 'find', at: ['maker-1', 'maker-2', 'maker-3', 'maker-4'].map(by), word: 'Show the knot', no: 'Not mine. Ask at the next bench.' }),
    workOf('kite-makers.tail', 'It wants more tail', 'Fetch the kite from the drying lines', { kind: 'bring', take: { at: S.yard!.at, word: 'Take the kite' }, give: { at: { x: COVER.x, y: COVER.top + .05, z: COVER.z }, word: 'Tie it on' }, to: 'Tie it on, on the yard\'s roof' }),
    workOf('kite-makers.gusts', 'Reel them in', 'Run round and warn the flyers', { kind: 'run', word: 'Start running', secs: 34, through: [at(178.6, -196.6), at(171.4, -200), at(173.4, -212), at(rim(-228) + 2.6, -228), at(196, -233), at(196.6, -224.6), at(191, -203.6), at(188.6, -196.4)] }),
  ],
};
