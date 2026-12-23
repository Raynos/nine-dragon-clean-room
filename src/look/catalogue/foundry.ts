// The Foundry's set: what iron is melted, poured, beaten and hung up with. The first eighteen are our own (tools/look/catalogue/foundry.py); the cart,
// dials, pipe elbow, vise, hand truck, racks and lamp are out of the art catalogue.
//
//   const props = await openFoundry(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'pour-ladle'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z. What hangs (`crucible`, `chain-hoist`, `shop-lamp`) has its origin at its top.
// Melt is a piece of its own and glows, but gives no light: `ladle-melt` at LADLE_MELT from the ladle, `crucible-melt` at CRUCIBLE_MELT from the crucible's hook.
// `pour-ladle` pours over its lip at +z and is held by the bar at -z; its pot turns about LADLE_AXLE. `drop-hammer`: `hammer-head` is a piece of its own
// that runs between the rails; it lies on the block at HEAD_DOWN and is drawn up to HEAD_UP. `sword-rough` lies along x, its tang at -x; `sword-rack` holds ten.
// `tongs-rack` and `dial-board` have their back on the wall. `blower` blows to +x; its belts end in the air at y 1.3, for a shaft of yours.
import { opener, type PropFacts } from './catalogue';
import binUrl from './foundry.bin?url';
import list from './foundry.json';
import pageUrl from './foundry.ktx2?url';

export type FoundryName = keyof typeof list.props;
export const FOUNDRY = list.props as unknown as Readonly<Record<FoundryName, PropFacts>>;
export const openFoundry = opener(FOUNDRY, binUrl, pageUrl);
export const LADLE_MELT = [0, 0.86, 0.37] as const, LADLE_AXLE = [0, 0.84, 0.37] as const, CRUCIBLE_MELT = [0, -0.82, 0] as const;
/** m, the foot of the hammer's head, from the foot of the hammer */
export const HEAD_DOWN = 0.78, HEAD_UP = 2.2;
