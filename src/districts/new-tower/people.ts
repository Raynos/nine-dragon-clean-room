// Who is on the New Tower's bridge while its gate is shut: people who came to look, and one who was told to wait. Nobody lives here, so nobody is at home.
// src/zone/people.ts says how it is read.
import type { People, Stands } from '../../zone/people';
import { BRIDGE, Y } from './plan';

const y = Y + .03, E = 90, RAD = Math.PI / 180, [north, south] = [BRIDGE.z[0] + .75, BRIDGE.z[1] - .75];
/** `turn` in degrees: 90 looks at the gate, 180 north over the drop */
const one = (id: string, x: number, z: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => ({ id, at: { x, y, z }, facing: turn * RAD, does, ...more });

export const people: People = {
  stands: [
    // two before the gate: she looks up at the lit windows, he tells her what it is going to cost
    one('looks-up', 73.1, 144.6, E + 8, 'up', { voice: 'granny', role: 'watcher' }), one('tells', 72.3, 145.7, E + 50, 'tells', { voice: 'tiles', role: 'watcher' }),
    // the carrier who was sent here and finds it shut. (Not north of the gate: there one goes round to the letter walk)
    one('waits', 72.4, 141, E + 150, 'phone', { voice: 'porter', role: 'watcher' }),
    // halfway over, somebody who only wants the view
    one('view', 60.1, north, 180, 'rail', { voice: 'bun', role: 'watcher' }),
  ],
  rounds: [
    // over the bridge to the gate and home again, along the side strip
    { id: 'comes-to-look', along: [[37.5, 152.9], [45.4, 148.2], [51, south - .4], [62, south - .4], [71, south - .9]].map(([x, z]) => ({ x: x!, y, z: z! })), voice: 'shop', pace: .95, stops: [{ at: 0, secs: 9 }, { at: 4, secs: 12, does: 'pockets', facing: E * RAD }] },
  ],
};
