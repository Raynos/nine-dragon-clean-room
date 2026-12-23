// What somebody left who went in a hurry, for a door in the Black Streets; all our own (tools/look/catalogue/left.py). Nothing shines, nothing is written.
// One draw for all of it.
//
//   const props = await openLeft(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'left-basket', { dirt: 0.2 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - `left-basket` (.62 x .7 m, .6 high): on its side, empty, its opening to +z.
// - `left-bowls` (1.2 x .67 m): two whole ones at -x, the second leans on the first and stands .19 high; nine shards of a third to +x.
// - `left-slippers` (.32 x .26 m): toes to +z, the one at +x askew.
// - `left-papers` (.46 m wide, 1.05 high): four blank scraps for a post or a wall at -z; the origin is the lower edge of the lowest.
import { opener, type PropFacts } from './catalogue';
import binUrl from './left.bin?url';
import list from './left.json';
import pageUrl from './left.ktx2?url';

export type LeftName = keyof typeof list.props;
export const LEFT = list.props as unknown as Readonly<Record<LeftName, PropFacts>>;
export const openLeft = opener(LEFT, binUrl, pageUrl);
