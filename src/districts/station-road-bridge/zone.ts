// What there is at the south end of Station Road: a telescope on the bridge, and something left behind at the tower's shut gate. No fight: it is a place to look.
import { workOf, type Ground } from '../../zone/grounds';
import { bridge, VIEW } from './plan';

const on = (along: number, across: number, facing: number) => { const [x, y, z] = bridge.on(along, across, .05).at; return { on: { at: { x, y, z }, facing } }; };

export const zone: Ground = {
  id: 'station-road-bridge', name: 'Station Road', levels: [1, 3], camps: [], rares: [], jobs: [
    workOf('station-road-bridge.race', 'To the gate and back', 'Run to the tower\'s gate and back', { kind: 'run', word: 'Go', through: [33.4, 20, 8, 20, 33.4].map((a) => on(a, a === 33.4 ? 2.2 : -.6, 0).on.at), secs: 22 }),
  ], spots: {},
  finds: { views: [{ id: 'tower-bridge', name: 'Tower bridge', ...on(VIEW.along, VIEW.across - .9, -.35), from: .7, to: -.9, shows: 90, down: .1 }], hidden: [{ id: 'gate', look: 'satchel', ...on(2.2, -2.9, 2.4), holds: { pockets: 5 } }] },
};
