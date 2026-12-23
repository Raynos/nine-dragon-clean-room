// First Station's second set: the hoarder's rice, a low lamp for the long tables, a mender's bench, a platform scale; all our own
// (tools/look/catalogue/store.py). Nothing shines. One draw for all of it.
//
//   const props = await openStore(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'rice-pile-a', { dirt: 0.2 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - `rice-pile-a` (2.3 x .87 m, 1 high, eleven sacks) and `rice-pile-b` (2.2 x .9 m, .75 high, eight, one slid down) lean on a wall at -z; 2,000 and 1,500
//   triangles. `rice-sack` (.84 x .45 m, .3 high) fell off, a little rice before its neck.
// - `low-lamp` hangs: its origin is the upper end of its cord, 3 m over the shade's edge; it gives no light. The shade is .45 across.
// - `mender-bench` (1.5 x .5 m, .8 high; with its spools 1.12): a sewing machine with cloth under the needle. `platform-scale` (.55 x .7 m, 1.2 high).
import { opener, type PropFacts } from './catalogue';
import binUrl from './store.bin?url';
import list from './store.json';
import pageUrl from './store.ktx2?url';

export type StoreName = keyof typeof list.props;
export const STORE = list.props as unknown as Readonly<Record<StoreName, PropFacts>>;
export const openStore = opener(STORE, binUrl, pageUrl);
