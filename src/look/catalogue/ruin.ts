// What lies on the heap of the fallen opera house in Red Door; all our own (tools/look/catalogue/ruin.py). Nothing shines. One draw for all of it.
//
//   const props = await openRuin(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'fallen-curtain', { dirt: 0.3 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot, as on flat ground: lean them to the slope they lie on. Front to +z.
// - `fallen-curtain` (2.75 x 1.75 m, .3 high) lies in folds, its gold border to the front, the corner at +x -z torn off.
// - `broken-seats` (1.75 x .75 m, .95 high): three theatre seats still joined, the right one without its back.
// - `crushed-lantern` (.9 m with its tassel, .4 high), unlit. `lost-mask` (.3 m) lies whole, face up; `split-mask` (.35 m) broken from brow to chin.
import { opener, type PropFacts } from './catalogue';
import binUrl from './ruin.bin?url';
import list from './ruin.json';
import pageUrl from './ruin.ktx2?url';

export type RuinName = keyof typeof list.props;
export const RUIN = list.props as unknown as Readonly<Record<RuinName, PropFacts>>;
export const openRuin = opener(RUIN, binUrl, pageUrl);
