// Things for Dragon Gate Square, out of the art catalogue: a pavilion, a lotus of inlaid stone for the floor, the dragon in its ring, a board with
// the map, benches, bollards, lamps, a clock with two faces, the incense bowl, a scholar's stone and plants.
//
//   const props = await openSquare(), g = new Green();
//   g.at([0, 250, 100], 0, () => props.put(g, 'medallion'));
//   things.push(props.mesh(g));
//
// All have their front to +z and the middle of their foot at the origin. `medallion` is 3.84 m across and lies sunk in the floor: put at the floor's
// height, only its top centimetre or two stands out. The lamp's glass glows. The map names the city's own districts, with the square in the south.
import { opener, type PropFacts } from './catalogue';
import binUrl from './square.bin?url';
import list from './square.json';
import pageUrl from './square.ktx2?url';

export type SquareName = keyof typeof list.props;
export const SQUARE = list.props as unknown as Readonly<Record<SquareName, PropFacts>>;
export const openSquare = opener(SQUARE, binUrl, pageUrl);
