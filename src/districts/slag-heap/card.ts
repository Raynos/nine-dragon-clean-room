// D11, The Foundry: the slag heap, where everything is tipped that is no use to anybody, and what grows round it.
//
//   Shape      a yard with a hill of slag in it, a gap beside a brick house, and a back yard with one furnace.
//   Moving     the ladle on the crane: it tips, and the hill is white on top for a while.
//   Light      fire and nothing else: the hill's cracks, baskets of coke, a furnace mouth. No lantern.
//   Landmark   the crane, and the smoke under it that glows from below. One sees it from the canteen's tables.
//   Runs it    pickers in front, guards of the works in the gap, and at the back somebody who minds his own fire.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { GATE, MARK, Y } from './where';

/** shut until it was walked by keys from end to end */ export const STANDS = true;
const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true } : { waits: true }), id: 'slag-heap', partOf: 'foundry', number: 11, name: 'The Foundry', /* (no stop of its own; the canteen is 60 m away) */ stops: {},
  box: { min: { x: GATE.x, y: Y - 2, z: 156 }, max: { x: -98, y: Y + 34, z: 199 } }, floor: [[GATE.x, 156], [GATE.x, 199], [-117, 199], [-111, 184], [-105.6, 173], [-98, 162], [-98, 156]],
  walk: [{ min: { x: GATE.x, y: Y - 1, z: 156 }, max: { x: -99, y: Y + 9, z: 172.6 } }, { min: { x: -117, y: Y - 1, z: 172 }, max: { x: -107, y: Y + 9, z: 184 } }, { min: { x: -126.2, y: Y - 1, z: 182 }, max: { x: -111, y: Y + 9, z: 199 } }],
  ways: [{ at: { x: GATE.x, y: Y, z: GATE.z }, facing: Math.PI / 2, wide: GATE.half * 2 - .4, high: 3.2, to: 'foundry-homes' }, { at: { x: -104.4, y: Y, z: 156 }, facing: Math.PI, wide: 8, high: 3.4, to: 'pot-line' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(-125.2, 169.4, 120), stoker: spot(MARK[0], MARK[1], 150), 'stoker-in': spot(-113.6, 182.6, -56),
    view: spot(-117.4, 162.2, 76), 'find 1': spot(-124.8, 160.4, 90), 'find 2': spot(-101.2, 166.8, -90), 'find 3': spot(-124.6, 197, 120),
  },
};
// (on the topmost bale)
card.spots['find 1']!.at.y += 2.8;
