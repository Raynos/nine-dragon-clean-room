// Things for Dragon Gate Square, out of the art catalogue: a pavilion, a lotus of inlaid stone for the floor, the dragon in its ring, a board with
// the map, benches, bollards, lamps, a clock with two faces, the incense bowl, a scholar's stone and plants.
//
//   const props = await openSquare(), g = new Green();
//   g.at([0, 250, 100], 0, () => props.put(g, 'medallion'));
//   things.push(props.mesh(g));
//
// All have their front to +z and the middle of their foot at the origin. `medallion` is 3.84 m across and lies sunk in the floor: put at the floor's
// height, only its top centimetre or two stands out. The lamp's glass glows. The map names the city's own districts, with the square in the south.
// The papers of `map-board` and `poster-stand-lit` shine a little of themselves, so that both can be read by night with no lamp; by noon one does not see it.
// Our own (tools/look/catalogue/gate.py): `old-tree` in its stone seat (3.2 m across, the crown 4.5 m wide and 5.4 high, nothing but ribbons lower than 3.2;
// its five lanterns glow at 3.4), `dragon-board` (2.6 x 1.2 m, on a wall: its middle lies .6 over its foot), `flower-tiers` (2 x 1.25 m) and
// `performer-place` (2.4 x 2 m: a lion's head on its stand, the drum, a mat).
import { opener, type PropFacts } from './catalogue';
import binUrl from './square.bin?url';
import list from './square.json';
import pageUrl from './square.ktx2?url';

export type SquareName = keyof typeof list.props;
export const SQUARE = list.props as unknown as Readonly<Record<SquareName, PropFacts>>;
export const openSquare = opener(SQUARE, binUrl, pageUrl, 'square');
