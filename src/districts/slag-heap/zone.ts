// What there is to do at the slag heap: pickers who hold the yard before the hill, guards of the works in the gap behind it, a contract for each; the Stoker at the back (src/zone/open/stoker.ts);
// something on the topmost bale, for whoever climbs.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

export const PICKERS = 'slag-heap.pickers', GUARDS = 'slag-heap.guards';
const S = card.spots, at = (x: number, z: number) => ({ x, y: Y + .05, z }), YARD = at(-117.4, 160.2), GAP = at(-112.4, 177.4), by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(x, z), facing: turn * Math.PI / 180 });
/** he has the longest rake, and everybody else's coke */ const HEAD = { ...OWN.docker!, elite: true, name: 'Head picker', hp: OWN.docker!.hp * 3.2, dmg: 1.4 };
const FOREMAN = { ...OWN.baton!, elite: true, name: 'Yard foreman', hp: OWN.baton!.hp * 4, dmg: 1.4 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], spots: S, people, rares: [], /* (none where he gets up: it would reach into the yard, and in the middle of a fight they would let him go) */ quiet: [by('counts')],
  finds: { views: [{ id: 'crane', name: 'The ladle tips', on: S.view!, from: 2.5, to: 3.6, shows: 60, down: -.35 }], hidden: [{ id: 'bales', look: 'iron-chest', on: S['find 1']!, holds: { base: 'plate-coat', grade: 3 } }, { id: 'coke', look: 'bundle', on: S['find 2']!, holds: { pockets: 10 } }, { id: 'doors', look: 'satchel', on: S['find 3']!, holds: { pockets: 14 } }] },
  camps: [
    /* (they rake at the heap, their backs to the gate: so he has the contract before they have him) */ { id: PICKERS, name: 'Slag pickers', level: 11, respawn: 60, mark: YARD, box: { min: { x: -120, y: Y - 1.5, z: 156.6 }, max: { x: -114, y: Y + 2.5, z: 164 } }, bands: [
      [man('docker', -118.8, 159.2, 64), man('hookman', -116.2, 162.2, 64), man('cleaver', -115.8, 159.0, 64)], [man('hookman', -118.6, 161.6, 64), man('docker', -116.4, 159.0, 64), man('torch', -115.4, 162.2, 64)],
      [{ ...man('docker', -117.6, 160.4, 64), own: HEAD }, man('cleaver', -115.6, 158.6, 64), man('hookman', -116.0, 162.8, 64)],
    ] },
    { id: GUARDS, name: 'Works guards', level: 11, respawn: 90, mark: GAP, box: { min: { x: -116.2, y: Y - 1.5, z: 173 }, max: { x: -108.8, y: Y + 2.5, z: 182 } }, bands: [
      [man('shield', -113.4, 176, 180), man('baton', -111.2, 177.4, 180), man('baton', -113, 179, 180)], [{ ...man('baton', -112.4, 176.4, 180), own: FOREMAN }, man('shield', -110.8, 178.4, 180), man('baton', -113.6, 179, 180)],
    ] },
  ],
  jobs: [...each<Job>(card.id, 'contract', {
    'slag-heap.pickers': (id) => ({ id, name: 'Coke for the canteen', text: 'Beat the slag pickers at the heap', of: 3, counts: (f) => f.den === PICKERS, at: YARD }),
    'slag-heap.guards': (id) => ({ id, name: 'Nobody pays for cinders', text: 'Beat the works guards in the gap', of: 3, counts: (f) => f.den === GUARDS, at: GAP }),
  }), workOf('slag-heap.tally', 'Nineteen or twenty', 'Ask who counted the last ladle', { kind: 'find', at: ['rakes', 'rakes-2', 'counts'].map(by), word: 'Ask about the ladle', no: 'I count coke, not ladles. Ask the one with the chalk.' })],
};
