// The underfloor lane between the lowest terrace and the line of
// houses. Cross the lane through the four work rooms between the homes.
import { block } from '../../zone/rooms/street/block';
import { BELOW } from '../hanging-village/below';

const side = 'hanging-village';
export const street = block('rope-lofts', side, 16, 'Hanging Village', [13, 15], [
  ['reed', 'route', 'court', side, [-171.48, BELOW, -131.76, -90], 2.48, 2.42],
  ['cradle', 'home', 'court', side, [-168.64, BELOW, -128.56, 90], 3.2, 2.42],
  ['spool', 'hardware', 'court', side, [-171.48, BELOW, -125.01, -90], 3.2, 2.42, [.4, .86]],
  ['sounding', 'route', 'court', side, [-168.64, BELOW, -121.8, 90], 2.48, 2.42],
  ['gutter', 'route', 'court', side, [-171.17, BELOW, -115.35, -90], 2.44, 2.42],
  ['darning', 'home', 'court', side, [-171.32, BELOW, -108.03, -90], 3.2, 2.42],
  ['splice', 'route', 'court', side, [-171.17, BELOW, -111.18, -90], 2.44, 2.42],
]);
export const { card, rooms, work } = street;

// The bench by the seam and the sheltered table between the last
// crossings are reserved for the splicer's visits and the rain pots.
const board = (x: number, z: number) => ({ x, y: BELOW + .05, z });
export const rain = board(-170.12, -119.62);
export const dry = board(-170.15, -113.25);
export const turn = { x: -173.43, y: 331.31, z: -137.35 };
export const lane = { min: { x: -173.3, y: BELOW - .2, z: -138.53 },
  max: { x: -166.45, y: BELOW + 3.21, z: -106.04 } };
card.walk = [...card.walk!, lane];
// Retain actual room ownership on the beds, the service counter and
// the four through rooms. The public boards keep the village's name.
card.box = { min: { x: -181.34, y: BELOW - 2.66, z: -138.67 },
  max: { x: -165.96, y: BELOW + 3.45, z: -105.98 } };
