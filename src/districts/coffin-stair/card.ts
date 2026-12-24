// D8, Coffin Row: the public stair on the gorge's western side, from the ledge at 180 past The Well's deck up to Kitchen Line. (The ten lines are in ../coffin-row.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { BEHIND, DECK, FOOT, HEAD, STREETS } from './plan';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 }), [, , WELL] = STREETS;
export const card: Card = {
  id: 'coffin-stair', partOf: 'coffin-row', number: 8, name: 'Coffin Row',
  box: { min: { x: -136, y: FOOT.y - 2, z: -49 }, max: { x: -119, y: HEAD.y + 4, z: -27.5 } },
  // (the box of the medicine yard under it reaches over its two lowest storeys)
  floor: [[-127.85, -29.15], [-119.6, -37.4], [-131.2, -49], [-139.45, -40.75]],
  // (at the top not as far north: behind Kitchen Line's stalls the bare rock ends in the air, 65 m over the next floor)
  walk: [{ min: { x: -139, y: FOOT.y - 1, z: -49 }, max: { x: -119, y: HEAD.y - 2.5, z: -27.5 } }, { min: { x: -139, y: HEAD.y - 4, z: -44.5 }, max: { x: -119, y: HEAD.y + 7, z: -27.5 } }],
  // the stair with its homes, which are drawn here
  covers: stair,
  // (a stand over the street at 180 and a board beside the landing at 238: no picture showed them, and he ran into them)
  unpainted: [{ min: { x: -125, y: 185.4, z: -45.6 }, max: { x: -124.2, y: 186.1, z: -44.8 } }, { min: { x: -129.8, y: 237.8, z: -33.2 }, max: { x: -129.2, y: 238.4, z: -32.6 } }],
  ways: [{ at: { x: FOOT.x, y: FOOT.y, z: FOOT.z }, facing: FOOT.facing, wide: FOOT.wide, high: 3, over: 4, to: 'temple-stair' }, { at: { x: DECK.x, y: DECK.y, z: DECK.z }, facing: DECK.facing, wide: DECK.wide, high: 3.4, over: 3, to: 'the-well-west' },
    { at: { x: HEAD.x, y: HEAD.y, z: HEAD.z }, facing: HEAD.facing, wide: HEAD.wide, high: 4, to: 'kitchen-line' },
    { at: { x: BEHIND.x, y: BEHIND.y, z: BEHIND.z }, facing: BEHIND.facing, wide: BEHIND.wide, high: 3, over: 4, to: 'hatless-street' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-124.4, FOOT.y, -36.6, 45), middle: spot(-124.4, WELL, -36.6, 45), foot: spot(-122.6, FOOT.y, -38, 45), head: spot(-125, HEAD.y, -36, 45),
    // (behind the crates at 215, and between the pots at 232.5)
    'find 1': spot(-120.8, 215, -36.9, -90), 'find 2': spot(-126.8, 232.5, -31.6, 135) },
  open: true, stops: {},
};
