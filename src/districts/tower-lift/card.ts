// W12 and W13, First Station: the lift from its round hall up to The Well, and the winding stair out to Riverside. (The ten lines of the district are in ../first-station.) What is true only here: one
// rides through the whole tower, from under the river to a street 211 m up, and sees all that hangs in it go by.
import type { Mark } from '../../../pages/one/types';
import type { Box, Card } from '../../zone/city/district';
import { BRIDGE, FOOT, GANGWAY, GATE, GONE, HEAD, LOOKS, LOW, RAD, RIM, STAIR, STANDS, STREET, UNPAINTED, on, out } from './where';

const spot = (deg: number, r: number, y: number, turn: number): Mark => { const [x, z] = on(deg, r); return { at: { x, y: y + .05, z }, facing: turn * RAD }; }, joint = (deg: number, r: number, y: number) => { const [x, z] = on(deg, r); return { x, y, z }; }, [ox, oz] = out(LOOKS);
/** up to where The Well begins: from there on he is in The Well, in the cage as well. (It is all there for him all the same: it comes when he is within 90 m) */
const BOX: Box = { min: { x: -36, y: 3.2, z: -40 }, max: { x: 15.4, y: 176, z: 24.2 } };
export const card: Card = {
  ...(STANDS ? { open: true } : { waits: true }), id: 'tower-lift', partOf: 'first-station', number: 13, name: 'First Station', stops: {},
  box: BOX, walk: [BOX, { min: { x: -50.4, y: 62.5, z: -44 }, max: { x: -30, y: 72, z: -30 } }],
  joins: [{ at: joint(STAIR.from - 360 + 6, 10.7, LOW), to: 'round-hall' }, /* out of the gate and between two houses to the river bank, where the fence is open */ { at: { x: -49.6, y: RIM - .14, z: -32.9 }, to: 'river-bank' }, { at: joint(LOOKS, GANGWAY.to + .6, STREET), to: 'the-well' }], rides: [[FOOT, HEAD]],
  gone: GONE, unpainted: UNPAINTED,
  // (nothing unseen stands over these rails, all the way up the tower: whoever leaps over one falls, and his umbrella opens)
  leaps: [BOX],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(-128, 16.6, RIM, -135), lift: { at: { x: FOOT.x + ox * (GATE + 1), y: LOW + .05, z: FOOT.z + oz * (GATE + 1) }, facing: (LOOKS + 180) * RAD }, stair: spot(STAIR.from - 360 + 8, 10.7, LOW, 60), head: spot(BRIDGE.deg, 15.6, RIM, BRIDGE.deg + 180), gate: spot(-140.6, 44, RIM, -140.6),
    'find 1': spot(-141.6, 10.4, RIM, 0), 'find 2': spot(-145.2, 45.3, RIM, -145),
  },
};
