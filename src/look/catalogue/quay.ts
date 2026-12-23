// What lies at the water under the Black Streets; all our own (tools/look/catalogue/quay.py). Nothing shines. One draw for all of it.
//
//   const props = await openQuay(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'sunk-sampan', { dirt: 0.3 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - `sunk-sampan` (4.3 x 1.35 m, 1.5 high) went down by the stern: its nose, with a slack rope, stands up at +x. Let the water stand about .5 over its foot.
// - `water-ladder` (.6 m wide, 4 high) has its back on a wall at -z and stands .24 out from it; two rungs are gone, weed grows on its lowest .75 m.
// - `wet-nets` (1.4 x 1 m, .57 high), a heap with cork and red floats. `cracked-jar` (.75 m, .83 high), the crack to the front.
import { opener, type PropFacts } from './catalogue';
import binUrl from './quay.bin?url';
import list from './quay.json';
import pageUrl from './quay.ktx2?url';

export type QuayName = keyof typeof list.props;
export const QUAY = list.props as unknown as Readonly<Record<QuayName, PropFacts>>;
export const openQuay = opener(QUAY, binUrl, pageUrl);
