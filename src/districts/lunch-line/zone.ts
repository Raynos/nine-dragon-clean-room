// What there is to do at the lunch line: thieves who fish the tins from the rope, with a contract; a race against one's own lunch; and a tin without a number, whose owner nobody knows.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

export const THIEVES = 'lunch-line.thieves';
const S = card.spots, at = (x: number, z: number) => ({ x, y: Y + .05, z }), MIDDLE = at(-116.2, -112.4), by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(x, z), facing: turn * Math.PI / 180 });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], spots: S, people, rares: [], quiet: [S.rise!.at, by('packs'), by('takes')],
  finds: {
    views: [{ id: 'wheel', name: 'The wheel of dishwater', on: S.view!, from: -1.9, to: -.5, shows: 60, down: -.12 }],
    hidden: [{ id: 'behind', look: 'satchel', on: S['find 1']!, holds: { pockets: 5 } }, { id: 'shed', look: 'bundle', on: S['find 2']!, holds: { pockets: 4 } }, { id: 'last', look: 'suitcase', on: S['find 3']!, holds: { pockets: 6 } }],
  },
  camps: [{ id: THIEVES, name: 'Tin fishers', level: 3, respawn: 60, mark: MIDDLE, box: { min: { x: -118.4, y: Y - 1.5, z: -118.4 }, max: { x: -114.2, y: Y + 2.5, z: -107 } }, bands: [
    [man('cleaver', -117.4, -110.6, 180), man('docker', -115.2, -112.8, 180), man('runner', -117, -114.6, 180)], [man('docker', -117.2, -111, 180), man('cleaver', -115.2, -113.6, 180), man('cleaver', -117.2, -115, 180)],
  ] }],
  jobs: [...each<Job>(card.id, 'contract', { 'lunch-line.thieves': (id) => ({ id, name: 'Short by three tins', text: 'Beat the men who fish the tins', of: 3, counts: (f) => f.den === THIEVES, at: MIDDLE }) }),
    workOf('lunch-line.race', 'Faster than lunch', 'Run along the rope to the other shed', { kind: 'run', word: 'Start running', secs: 15, through: [at(-117.7, -92.4), at(-117.7, -104), at(-117.7, -118), at(-117.7, -130), at(-117.6, -139.4)] }),
    workOf('lunch-line.number', 'A tin with no number', 'Ask whose tin has no number', { kind: 'find', at: ['eats-2', 'eats-4', 'oils', 'eats-6'].map(by), word: 'Ask about the tin', no: 'Mine says nineteen. Look.' })],
};
