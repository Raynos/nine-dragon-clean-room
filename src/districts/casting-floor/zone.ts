// What there is to do on the casting floor: the crew that holds the middle of it, with a contract; and whoever poured the wheel short.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

export const CREW = 'casting-floor.crew';
const S = card.spots, at = (x: number, z: number) => ({ x, y: Y + .05, z }), MIDDLE = at(-122.2, 58.6), by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(x, z), facing: turn * Math.PI / 180 });
/** he taps the furnaces, and he decides who warms his hands */ const HEAD = { ...OWN.torch!, elite: true, name: 'First tapper', hp: OWN.torch!.hp * 3.4, dmg: 1.4 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], spots: S, people, rares: [], quiet: [S.rise!.at, by('presses')],
  finds: { views: [{ id: 'iron', name: 'The iron runs', on: S.view!, from: -1.2, to: .4, shows: 60, down: .1 }], hidden: [{ id: 'boxes', look: 'iron-chest', on: S['find 1']!, holds: { pockets: 16 } }, { id: 'behind', look: 'bundle', on: S['find 2']!, holds: { pockets: 10 } }, { id: 'warm', look: 'satchel', on: S['find 3']!, holds: { pockets: 11 } }] },
  camps: [
    /* (their backs to the way in, so that he has the contract before they have him) */ { id: CREW, name: 'Casting crew', level: 11, respawn: 75, mark: MIDDLE, box: { min: { x: -125, y: Y - 1.5, z: 53.4 }, max: { x: -119.4, y: Y + 2.5, z: 63 } }, bands: [
      [man('torch', -122.2, 56.2, 180), man('docker', -123.8, 59, 180), man('hookman', -120.8, 59.6, 180)], [man('winchman', -121, 56, 180), man('docker', -123.6, 58.2, 180), man('cleaver', -121.4, 60.4, 180)],
      [{ ...man('torch', -122.2, 57, 180), own: HEAD }, man('hookman', -123.8, 60.2, 180), man('docker', -120.6, 60, 180)],
    ] },
  ],
  jobs: [...each<Job>(card.id, 'contract', { 'casting-floor.crew': (id) => ({ id, name: 'Warm hands are free', text: 'Beat the casting crew under the hanging wheel', of: 3, counts: (f) => f.den === CREW, at: MIDDLE }) }),
    workOf('casting-floor.short', 'Six spokes and a half', 'Ask who poured the last wheel short', { kind: 'find', at: ['skims', 'waits', 'presses'].map(by), word: 'Ask about the wheel', no: 'Not me. My iron runs to the end.' })],
};
