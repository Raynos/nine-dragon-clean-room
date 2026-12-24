// W12 and W13, First Station: the lift from its round hall up to The Well, and the winding stair out to Riverside. (The ten lines of the district are in ../first-station.) What is true only here: one
// rides through the whole tower, from under the river to a street 211 m up, and sees all that hangs in it go by.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { BRIDGE, CARVED, FOOT, GANGWAY, GATE, GONE, HEAD, LOOKS, LOW, MID, RAD, RIM, STAIR, STANDS, STREET, on, out } from './where';

const spot = (deg: number, r: number, y: number, turn: number): Mark => { const [x, z] = on(deg, r); return { at: { x, y: y + .05, z }, facing: turn * RAD }; }, joint = (deg: number, r: number, y: number) => { const [x, z] = on(deg, r); return { x, y, z }; }, [ox, oz] = out(LOOKS);
export const card: Card = {
  ...(STANDS ? { open: true } : { waits: true }), id: 'tower-lift', partOf: 'first-station', number: 13, name: 'First Station', stops: {},
  box: { min: { x: -36, y: 3.2, z: -40 }, max: { x: 15.4, y: 215.5, z: 24.2 } },
  joins: [{ at: joint(STAIR.from - 360 + 6, 10.7, LOW), to: 'round-hall' }, { at: joint(-140.6, 53, RIM), to: 'riverside' }, { at: joint(LOOKS, GANGWAY.to + .6, STREET), to: 'the-well' }], rides: [[FOOT, HEAD]],
  gone: GONE, carved: CARVED,
  // (nothing unseen stands over these rails: over the stair's and the rim's into the hall, over the gangway's down through the tower, and his umbrella opens)
  leaps: [{ min: { x: MID.x - 16, y: 3, z: MID.z - 16 }, max: { x: MID.x + 16, y: RIM + 3, z: MID.z + 16 } }, { min: { x: -28, y: STREET - 1, z: 15 }, max: { x: -18, y: STREET + 3, z: 24.2 } }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(-128, 16.6, RIM, -135), lift: { at: { x: FOOT.x + ox * (GATE + 1), y: LOW + .05, z: FOOT.z + oz * (GATE + 1) }, facing: (LOOKS + 180) * RAD }, stair: spot(STAIR.from - 360 + 8, 10.7, LOW, 60), head: spot(BRIDGE.deg, 15.6, RIM, BRIDGE.deg + 180), gate: spot(-140.6, 44, RIM, -140.6), street: spot(LOOKS, GANGWAY.to - 1.4, STREET, LOOKS + 180),
    'find 1': spot(40, 15.4, RIM, 220), 'find 2': spot(-170, 30, RIM, -170),
  },
};
