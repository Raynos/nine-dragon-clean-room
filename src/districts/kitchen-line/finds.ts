// What there is to find on Kitchen Line, and where one looks out from. The places are the spots of card.ts (`find 1` and so on).
import type { Finds } from '../../zone/finds';
import { card } from './card';
import { TOPS } from './plan';

const spots = card.spots, EAST = Math.PI / 2;
const roof = (x: number, z: number, facing: number) => ({ on: { at: { x, y: TOPS.low + .05, z }, facing } });
export const finds: Finds = {
  views: [
    { id: 'yard', name: 'The cooks\' yard', on: spots.view!, from: spots.view!.facing + .7, to: spots.view!.facing - .7, shows: 40, down: .1 },
    // across by the swing: from the southern row's roof over the valley. (On this side of the gap in the row: an unseen edge holds him there, and the gap is open to the street)
    { id: 'roofs', name: 'Roof kitchens', on: { at: { x: -165, y: TOPS.low + .05, z: 16 }, facing: 0 }, from: 1, to: -1, shows: 90, down: .3 },
  ],
  hidden: [
    // up on the roofs, one on each side of the railway, behind the sheds (on the card's own two places stand the city's)
    { id: 'cistern', look: 'red-chest', ...roof(-172.5, -17.2, 0), holds: { base: 'reed-hat', grade: 2 } }, { id: 'south-roof', look: 'parcels', ...roof(-171.5, 15.5, EAST), holds: { pockets: 7 } },
    // on the street: under the high trestle, behind the last cook, in the lane by the station, at the gate's foot
    { id: 'trestle', look: 'kitbag', paint: 'olive', on: spots['find 3']!, holds: { base: 'step-boots', grade: 1 } }, { id: 'last-cook', look: 'keepsake-box', on: spots['find 4']!, holds: { pockets: 5 } },
    { id: 'station-lane', look: 'suitcase', paint: 'brown', on: spots['find 5']!, holds: { pockets: 5 } }, { id: 'gate', look: 'bundle', paint: 'red', on: spots['find 6']!, holds: { pockets: 4 } },
  ],
};
