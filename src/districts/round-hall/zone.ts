// What there is to do in the round hall: men who sell seats that belong to nobody, a trolley of soup to bring round, a train that somebody still waits for, a run round the ring; two views, three finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { RAD, at } from './where';

const SEATS = 'round-hall.seats', S = card.spots, M = S.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at, up = (deg: number, r: number) => at(deg, r, .05);
/** by the angle and how far from the middle, with their eyes to the market */
const man = (id: string, deg: number, r: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: up(deg, r), facing: (deg + 180) * RAD });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], rares: [], spots: S, people, keepers: ['noodles', 'trader'], quiet: [S.noodles!.at, S.stop!.at], board: S.board!.at,
  finds: {
    views: [{ id: 'ring', name: 'The round hall', on: S.stop!, from: S.stop!.facing - .5, to: S.stop!.facing + .5, shows: 40 }, { id: 'sky', name: 'The hole in the roof', on: S.middle!, from: -Math.PI, to: Math.PI, shows: 90, down: -.9 }],
    hidden: [{ id: 'office', look: 'satchel', on: S['find 1']!, holds: { pockets: 8 } }, { id: 'seats', look: 'bundle', paint: 'red', on: S['find 2']!, holds: { pockets: 12 } }, { id: 'room', look: 'keepsake-box', on: S['find 3']!, holds: { pockets: 9 } }],
  },
  camps: [{ id: SEATS, name: 'Seat sellers', level: 12, respawn: 90, mark: M, box: { min: { x: M.x - 6.4, y: M.y - 1.5, z: M.z - 6.4 }, max: { x: M.x + 5.4, y: M.y + 2.5, z: M.z + 6.4 } }, bands: [
    [man('cleaver', 52, 23.8), man('runner', 60, 25.2), man('hookman', 56, 26.4)],
    [man('docker', 57, 24), man('cleaver', 52, 25.6), man('slinger', 61, 26.2)],
  ] }],
  jobs: [
    { id: 'round-hall.seats', name: 'Nobody\'s seats', text: 'Beat the men who sell seats in the round hall', of: 3, counts: (f) => f.den === SEATS, at: M },
    workOf('round-hall.soup', 'Soup for the offices', 'Bring soup to the man at the ticket offices', { kind: 'bring', take: { at: up(-97, 18.5), word: 'Take the soup' }, give: { at: { ...by('clerk'), z: by('clerk').z + .9 }, word: 'Give him the soup' }, to: 'Bring it to the ticket offices' }),
    workOf('round-hall.train', 'The last train', 'Ask who still has a ticket for it', { kind: 'find', at: ['waits', 'old', 'mends', 'washes'].map(by), word: 'Ask', no: 'I sold mine years ago.' }),
    workOf('round-hall.ring', 'Round the hall', 'Run once round the hall', { kind: 'run', word: 'Start running', secs: 34, through: [-100, -67, -34, 0, 34, 80, 112, 146, 180, -160, -132].map((d) => up(d, 23.6)) }),
  ],
};
