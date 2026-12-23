// The Well's set: what goes up and down on its ropes, the platform one rides up the street, the winch's brake, the lift's folding gate, a sign and a wall;
// all our own (tools/look/catalogue/well.py). No letters. One draw for all of it.
//
//   const props = await openWell(), g = new Green();
//   g.at([0, 3, 0], 0, () => props.put(g, 'well-basket'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z. What hangs has it at its top.
// - `well-basket`, `well-tin`, `well-satchel` hang from their hook, .6 m long: each goes up and down on its own rope.
// - `hoist-cradle` (1.7 x 1.3 m, open at +z): its floor lies CRADLE_FLOOR over its foot, the hook of its slings 2.4 m over the floor.
// - `brake-post` (1 m) and its lever `brake-arm`, a mesh of its own: its foot goes to BRAKE_ARM; it turns round z, .05 over that foot.
// - `lift-gate` (2.4 x 2.3 m), shut. `teal-peel` (2 x 2 m) lies on a wall, its edges are bare plaster.
// - `rope-neon` (.85 x 1.65 m, on a wall) is the dark box, `rope-tubes` the coil and hook in red glass on the same spot; without them it is off.
import { opener, type PropFacts } from './catalogue';
import binUrl from './well.bin?url';
import list from './well.json';
import pageUrl from './well.ktx2?url';

export type WellName = keyof typeof list.props;
export const WELL = list.props as unknown as Readonly<Record<WellName, PropFacts>>;
export const openWell = opener(WELL, binUrl, pageUrl);
export const CRADLE_FLOOR = 0.1, BRAKE_ARM = [0, 0.57, 0.12] as const;
