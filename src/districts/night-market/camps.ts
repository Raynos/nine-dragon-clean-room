// The market's three gangs (story-v2/bosses-and-zone.md: Pui's fire watch, and 6, the kinds): a water post, a lock-up and a company gate. Whoever has beaten one has it easier with the watch.
// They come only after the mission named in states.json, for a new player begins in this market; and at his level, as everywhere. What stands there is in camps-look.ts. City metres.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { settledBy } from '../../zone/city/district';
import type { Camp, Job } from '../../zone/grounds';
import type { People, Stands } from '../../zone/people';
import states from './states.json';

export const FLOOR = 226, BACK = 75;
/** are they there yet? */ export const come = (): boolean => settledBy().includes(states.gangs);
export const WATER = 'night-market.water-post', LOCK = 'night-market.lock-up', GATE = 'night-market.company-gate';
/** the trough on the west side of its column; the shed on the east side of another, its barred door to the east; the bar over the way into the square's west end */
export const TROUGH = { x0: -21, x1: -19.85, z0: 112.9, z1: 115.1 } as const, SHED = { x0: 21.82, x1: 24.2, z0: 132.7, z1: 135.3, high: 2.7 } as const, BAR = { x: -40.2, z0: 67.3, z1: 72.9 } as const;
export const DICE = { x: 26.5, z: 136.3 } as const, LIST = { x: -43.4, z: 72.6 } as const;

const E = Math.PI / 2, W = -Math.PI / 2, S = 0, N = Math.PI, y = FLOOR + .05;
const man = (id: string, x: number, z: number, facing: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x, y, z }, facing });
const round = (x0: number, x1: number, z0: number, z1: number) => ({ min: { x: x0, y: 224.5, z: z0 }, max: { x: x1, y: 228.5, z: z1 } });
const gang = (id: string, name: string, x: number, z: number, box: Camp['box'], bands: Camp['bands']): Camp => ({ id, name, level: 19, respawn: BACK, mark: { x, y, z }, box, /* (the floor between the stalls is theirs alone: the city's own ways know nothing of a trough or a shed) */ roof: box, bands });
export const CAMPS: readonly Camp[] = [
  gang(WATER, 'Water takers', -22, 114, round(-26.5, -17.5, 109.5, 118.5), [
    [man('docker', -22, 112.4, W), man('cleaver', -22.6, 114.4, W), man('runner', -21.8, 116.2, W)], [man('cleaver', -22, 115.6, W), man('tollgun', -23, 113.6, W), man('cleaver', -21.9, 112, S)],
  ]),
  gang(LOCK, 'Lock-up guards', 25.6, 134, round(18.5, 29.5, 128.5, 139.5), [
    [man('baton', 25.2, 133.4, E), man('baton', 27.4, 136, W), man('shield', 25.9, 137.3, N)], [man('shield', 25.3, 134.4, E), man('baton', 26.8, 135.3, S), man('baton', 27.3, 137, W)],
  ]),
  gang(GATE, 'Gate men', -42, 70, round(-47.5, -36.5, 64.5, 75.5), [
    [man('baton', -41.4, 70.8, E), man('shield', -41.5, 68.9, E), man('baton', -43.3, 71.4, E)], [man('shield', -41.3, 70, E), man('baton', -42.4, 68.4, E), man('baton', -43.3, 71.4, E)],
  ]),
];
const beat = (id: string, name: string, text: string, den: string): Job => ({ id, name, text, of: 3, counts: (f) => f.den === den, at: CAMPS.find((c) => c.id === den)!.mark });
export const JOBS: readonly Job[] = [
  beat('night-market.water', 'A cut of the water', 'Beat the men who locked the tap', WATER), beat('night-market.ladder', 'The man with the ladder', 'Beat the guards at the lock-up', LOCK), beat('night-market.lanterns', 'Not on the list', 'Beat the men at the company gate', GATE),
];
/** who is there once they are beaten: a queue at the tap, the ladder man out of the shed, two who get their lanterns back */
const then = (camp: string, id: string, x: number, z: number, facing: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y: FLOOR + .02, z }, facing, does, role: 'watcher', dry: true, beaten: [camp, BACK], ...more });
export const people: People = { sky: .35, rounds: [], stands: [
  then(WATER, 'tap-1', -21.7, 114, E, 'wash', { voice: 'granny' }), then(WATER, 'tap-2', -22.7, 114.2, E, 'pole', { voice: 'porter' }), then(WATER, 'tap-3', -23.7, 114.1, E, 'bag', { voice: 'shop' }),
  then(LOCK, 'ladder-man', 25.3, 133.3, E, 'proud', { voice: 'porter' }), then(LOCK, 'let-out', 25.4, 135.5, N, 'talk', { voice: 'skewer' }),
  then(GATE, 'lantern-1', -44.6, 69, W, 'crate', { voice: 'porter' }), then(GATE, 'lantern-2', -43.2, 70.4, W, 'talk', { voice: 'shop' }),
] };
