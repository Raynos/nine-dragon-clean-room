// The high steel workers' things for Sparrow Town: how a rivet is heated, thrown, caught and driven, and how they eat and rest; all our own
// (tools/look/catalogue/rivet.py).
//
//   const props = await openRivet(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'rivet-forge'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - The heater: `rivet-forge` (1.4 m; its coals glow, but give no light; its pipe comes in at -x, .42 m up) and `foot-bellows` (its pipe to +x: stand it to
//   the forge's left).
// - Lying along x: `tongs-flat`, `tongs-bent`, `sledge` (.86 m), `tap-hammer` (.39 m); `catcher-cone` stands mouth up.
// - `rivet-keg` is open, its lid leaning at +z; `rivet-keg-shut`; `tool-bag`; `plate-stack` (1.8 m).
// - `hoist` hangs from its origin, 1.55 m long, 3,700 triangles close by: one or two in sight.
// - `dinner-tins`, `dinner-open` (.38 m wide); `beam-hammock`: its hooks are 3.09 m apart and .76 m over its foot; `work-lamp` (2.16 m), its glass glows
//   cold, the light itself is yours to set at 1.97 m.
import { opener, type PropFacts } from './catalogue';
import binUrl from './rivet.bin?url';
import list from './rivet.json';
import pageUrl from './rivet.ktx2?url';

export type RivetName = keyof typeof list.props;
export const RIVET = list.props as unknown as Readonly<Record<RivetName, PropFacts>>;
export const openRivet = opener(RIVET, binUrl, pageUrl);
