// D9, Temple Street: the low bridge, from the temple stair over the gorge into the main tower, and round its ring at 160 m to the stair up to The Well. (The ten lines of the district are in ../temple-street.)
// What is true only here: the temple's paper wind wheels stand along both rails, and the draught out of the tower turns them, all the same way.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { ARCADE, BRIDGE, by, CAMP, DECK, GATE, HEAD, inn, ring, RING, STANDS, TO, Y, type XZ } from './where';

const RAD = Math.PI / 180, spot = ([x, z]: XZ, facing: number, y: number = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * RAD });
/** round the ring, from the bridge's gate to where its paving ends */ const arc = (r: number, from: number, to: number): XZ[] => Array.from({ length: 13 }, (_, i) => ring(from + (to - from) * i / 12, r));
export const card: Card = {
  ...(STANDS ? { open: true } : {}), id: 'low-bridge', partOf: 'temple-street', number: 9, name: 'Temple Street', stops: { stop: 'The Low Bridge' },
  box: { min: { x: -124, y: 157, z: -43 }, max: { x: 36, y: 177.4, z: 12 } },
  // (the temple stair's box lies over its beginning)
  floor: [by(ARCADE, 3, -1.7), by(ARCADE, -4, -1.7), by(ARCADE, -4, 14.6), by(DECK, 1, -3.6), by(DECK, 1, 3.8), by(DECK, 8.4, 3.8), [-95.6, 3], [BRIDGE.x1, 3], ...arc(47, GATE + 4, GATE + 8.6), ...arc(29.6, GATE + 8.6, TO - 45), ...arc(47, TO, GATE - 6), [BRIDGE.x1, -4.4], [-94, -4.4], by(DECK, 8.4, -3.8), by(ARCADE, 1, 17.6), by(ARCADE, 3, 14.8)],
  walk: [{ min: { x: -112, y: 159, z: -29 }, max: { x: -101.6, y: 166.4, z: -13 } }, { min: { x: -121.8, y: 159, z: -18 }, max: { x: -94, y: 166.4, z: 3.4 } }, { min: { x: -96, y: 159, z: -4.6 }, max: { x: -44, y: 172, z: 3.2 } }, { min: { x: -45, y: 159, z: -43 }, max: { x: 36, y: 177.4, z: 6 } }],
  // the plain city's stalls and boards on the deck and round the ring: this street has its own
  unpainted: [{ min: { x: -124, y: 160.01, z: -28 }, max: { x: -46, y: 163.6, z: 4 } }, { min: { x: -48, y: 160.01, z: -42.6 }, max: { x: 30, y: 164.7, z: 6 } }],
  ways: [{ ...HEAD, over: 4, to: 'temple-stair' }], joins: [{ at: { x: 33.6, y: 178, z: 3.4 }, to: 'the-well' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot([-99, -2.2], 90), stop: spot([-91.6, -2.6], 90), tea: spot(by(DECK, 3.1, .6), DECK.turn), 'tea-keeper': spot(by(DECK, 3.1, 3), DECK.turn + 180),
    arcade: spot(by(ARCADE, -.6, 5), ARCADE.turn), middle: spot([-70, -.7], 90), gorge: spot([-70, 1.6], 0), gate: spot(ring(GATE, 41), 90), camp: spot(ring(CAMP.deg, CAMP.r), CAMP.deg + 90), stair: spot(ring(-210, 35.4), inn(-210)), over: spot(ring(-168, RING.edge + .9), inn(-168)),
    'find 1': spot(by(ARCADE, -3.2, 13.6), ARCADE.turn), 'find 2': spot(ring(-184, 45.2), -184), 'find 3': spot(ring(-103.4, 45.2), -103.4),
  },
};
