// Bare ground and backs of houses, for every district: what one sees past its edge. Large, cheap pieces meant for 8 m and more; not for beside a path.
// All of them are our own (tools/look/catalogue/backs.py), one material, one sheet.
//
//   const props = await openBacks(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'ground-rubble'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z. What stands against a wall has its back on it.
// - Ground, 5 to 6 m across, let into the floor by GROUND_IN or its rim shows: `ground-rubble`, `ground-earth`, `ground-weeds`. Turn and overlap them.
// - Where a block meets the ground: `bank-rubble`, `bank-weeds` (6 m along x, their high side to -z, against the block), `weed-row`, `weed-tuft`.
// - Tops of blocks: `roof-felt` (4 by 4 m, side by side), `parapet` (4 m, its outside to +z), `tin-roof`, `shack`, `tank-tower`, `tank-box`, `pipe-run`.
// - Cloth: `tarp-lean` (its high side to -z, against a wall), `tarp-heap`.
// - Backs of houses in panels of PANEL, side by side and on top of each other: `back-windows`, `back-brick`, `back-concrete`, `back-sheets`.
// - Slopes and edges: `retaining-wall` (4 by 3.6 m), `drain-mouth`, `sheet-fence` (4 m).
// Nothing here is solid by itself.
import { opener, type PropFacts } from './catalogue';
import binUrl from './backs.bin?url';
import list from './backs.json';
import pageUrl from './backs.ktx2?url';

export type BackName = keyof typeof list.props;
export const BACKS = list.props as unknown as Readonly<Record<BackName, PropFacts>>;
export const openBacks = opener(BACKS, binUrl, pageUrl);
/** m, how deep a piece of ground is let in */
export const GROUND_IN = 0.06;
/** m, a panel's width and height */
export const PANEL = [4, 3.5] as const;
