// Things for flat roofs and for the switch hall, out of the art catalogue: tanks, a stair house, a chimney, ventilators, a duct, a tea
// umbrella; a relay cabinet, a signal, a repair cart with tool boxes, a cable drum, a rack of spanners.
//
//   const props = await openRoofs(), g = new Green();
//   g.at([4, 0, -2], 90, () => props.put(g, 'stair-house', { near: 0 }));   // near 0: flat pictures, from about 25 m
//   things.push(props.mesh(g));
//
// All stand with their front to +z, the middle of their foot at the origin. `spanners` is a small rack for a table, 33 cm wide.
import { opener, type PropFacts } from './catalogue';
import binUrl from './roofs.bin?url';
import list from './roofs.json';
import pageUrl from './roofs.ktx2?url';

export type RoofName = keyof typeof list.props;
export const ROOFS = list.props as unknown as Readonly<Record<RoofName, PropFacts>>;
export const ROOF_NAMES = Object.keys(ROOFS) as RoofName[];
export const openRoofs = opener(ROOFS, binUrl, pageUrl, 'roofs');
