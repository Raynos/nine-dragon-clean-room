// How far each of the 24 districts reaches: together its boxes are the whole district, dressed or not. Its cards (src/districts/<id>/card.ts) are the parts
// of it that are dressed, each a street or two, so that a phone holds only the part he is in. A district grows by one more card inside its own ground here.
//
// The rule (tests/zone/territory.test.ts): each has at least a hundredth of the cube, 1.25 million cubic metres, and no two lie over each other. The plan
// behind it, with the ways between them: docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-23-opus-bigger-districts-PLAN.md.
// Data, and so here and not in the engine; what asks it is src/zone/city/territory.ts.
import type { Box } from '../zone/city/district';

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
/** by the folder of the whole district; x east, y up, z south, in the city's metres */
export const TERRITORY: Readonly<Record<string, readonly Box[]>> = {
  // round the start, 210 to 320 m
  'dragon-gate': [box(-100, 34, 236, 310, 68, 165), box(-100, 66, 236, 310, 165, 250), /* the way to its south-east, past the tower's foot */ box(34, 46, 236, 310, 146, 165)],
  'west-market': [box(-250, -100, 236, 320, 90, 250), box(-250, -204, 236, 320, 20, 90), /* the street under the porters' road */ box(-250, -190, 107.5, 236, 174, 250), box(-190, -186, 107.5, 215, 174, 224)],
  'kitchen-line': [box(-204, -100, 215, 320, -60, 90), box(-250, -204, 236, 320, -60, 20), /* the north road, over the dam */ box(-128, -94, 248, 262, -177, -60), box(-106.5, -94, 248, 262, -192, -177), box(-128, -94, 248, 262, -212, -192), box(-128, 98, 248, 262, -245, -212), box(-94, 98, 248, 262, -212, -200), box(84, 104, 248, 262, -200, -130), box(84, 100, 248, 262, -130, -117)],
  'station-road': [box(100, 250, 248, 320, -130, 88), box(166, 250, 236, 320, 88, 250), box(66, 166, 236, 264, 165, 196)],
  'new-tower': [box(46, 166, 236, 370, 88, 165), box(34, 46, 236, 370, 88, 146), /* the stair to it from the market's square */ box(60, 80, 221, 236, 75, 137), box(60, 80, 236, 260, 75, 88)],
  // the halls under the square, storey under storey, and the open square north of them
  'night-market': [box(-46, 60, 82, 236, 82, 151), box(-50, 60, 226, 300, 56, 68), box(-50, 60, 226, 236, 68, 82), box(-46, 60, 100, 176, 68, 82)],
  // below it
  'red-door': [box(100, 250, 126, 244, -52, 74), box(108, 160, 62, 126, -52, 38)],
  'hum-street': [box(10, 135, 120, 248, -210, -62), /* the round tower */ box(-34, 10, 120, 248, -176, -104)],
  'the-well': [box(-62, 64, 100, 236, -62, 56), box(-62, 54, 176, 226, 56, 82)],
  'coffin-row': [box(-190, -62, 100, 215, -210, -42), box(-190, -62, 215, 248, -210, -60)],
  'temple-street': [box(-180, -62, 88, 215, -42, 74)],
  'foundry': [box(-186, -46, 104, 215, 82, 250), box(-190, -46, 62, 104, 82, 250), box(-190, -186, 104, 215, 82, 174), box(-190, -186, 104, 215, 224, 250), box(-140, -62, 62, 88, 38, 82), /* the foot of the porters' stair */ box(-250, -190, 62, 107.5, 174, 250)],
  'drowned-market': [box(66, 206, 60, 126, 38, 176), box(66, 178, 60, 126, 176, 194)],
  'sparrow-town': [box(166, 250, 126, 236, 74, 250), box(66, 250, 62, 126, 194, 250), box(206, 250, 62, 126, 74, 176), box(178, 250, 62, 126, 176, 194)],
  'riverside': [box(-100, 100, 62, 100, -250, -42), box(-62, 100, 62, 88, -42, 38), box(-62, 66, 62, 82, 38, 82), box(-46, 66, 62, 82, 82, 151)],
  'black-streets': [box(-160, -30, 0, 62, 60, 250)],
  'first-station': [box(-110, 40, 0, 58, -210, 60)],
  // above it
  'hanging-village': [box(-250, -128, 248, 395, -215, -71), box(-128, -110, 262, 395, -215, -71), /* the foot of its stair at the north road */ box(-128, -106.5, 248, 262, -192, -177), box(-204, -136, 320, 395, -71, -40)],
  'white-wards': [box(-70, 70, 262, 410, -215, -200), box(-70, 70, 248, 410, -200, -108)],
  'goodnight-bridge': [box(-100, 104, 320, 410, -108, -40), box(104, 205, 320, 385, -95, -40)],
  'four-towers': [box(104, 205, 320, 385, -250, -95), box(70, 104, 320, 385, -250, -108), box(70, 155, 385, 470, -250, -108), box(104, 155, 385, 470, -108, -60)],
  'kite-roofs': [box(155, 205, 385, 500, -250, 10), /* where the cut kites come down, and the long bridge from there */ box(205, 233, 322, 350, -71, 40), box(167, 205, 322, 350, -40, 82)],
  'cloud-gardens': [box(205, 250, 385, 500, -250, 30)],
  'engine-row': [box(-250, -110, 395, 500, -250, -60)],
};
