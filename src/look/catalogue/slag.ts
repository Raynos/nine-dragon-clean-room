// The Foundry's second set: what lies on and over the melt, a hood, moulds, slag and the founders' long tools; all our own (tools/look/catalogue/slag.py).
// Nothing in it gives light; the cracks in the pot's slag are only painted. One draw for all of it.
//
//   const props = await openSlag(), g = new Green();
//   g.at([0, 0.34, 0], 0, () => props.put(g, 'melt-grate'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - `melt-lip` (2 m along x) lies on a kerb .24 wide: its foot goes LIP_DROP under the kerb's top, its nose hangs over the channel at +z.
// - `melt-grate` (2.2 m along x, 1.3 across) lies on both kerbs, .06 thick: put its foot at the kerbs' height.
// - `soot-hood` (3 x 1.8 m, 1.1 deep) hangs on a wall. `mould-stack` (1.3 m), `slag-pot` (1.4 m, its handle at +x), `slag-lump` (1 m),
//   `founder-tools` (1.9 m high, three that lean together and stand by themselves).
import { opener, type PropFacts } from './catalogue';
import binUrl from './slag.bin?url';
import list from './slag.json';
import pageUrl from './slag.ktx2?url';

export type SlagName = keyof typeof list.props;
export const SLAG = list.props as unknown as Readonly<Record<SlagName, PropFacts>>;
export const openSlag = opener(SLAG, binUrl, pageUrl);
export const LIP_DROP = 0.07;
