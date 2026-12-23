// The White Wards' second street: the great air pumps that breathe for the clinic, and the workshop for arms and legs beside them; all our own
// (tools/look/catalogue/pump.py). No lettering, no figures, nothing shines. One draw for all of it.
//
//   const props = await openPump(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'pump-frame', { dirt: 0.3 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - `pump-frame` (1.7 x 3.4 x 1.4 m) is empty: `pump-bellows` stands in it at PUMP_BELLOWS, in a mesh of its own; its foot is its origin, so scale it in
//   height with the breath, .35 to 1.
// - `fan-ring` (1.3 m, .4 deep) hangs on a wall, its axis at FAN_AXIS. `fan-blades` are a mesh of their own: put them FAN_BLADES lower than the axis inside a
//   group that stands on it, and turn the group round z.
// - The workshop: `limb-rack` (1.8 x 1.9 m, on a wall), `limb-bench` (1.6 m). The rest: `pressure-board` (1.2 x 1.5 m, on a wall), `copper-loot` (a hand
//   barrow ready to be carried off, 1.2 m), `air-bottles` (.9 m, its back to -z). Heavy: limb-rack 3,500 triangles, pump-frame 2,900.
import { opener, type PropFacts } from './catalogue';
import binUrl from './pump.bin?url';
import list from './pump.json';
import pageUrl from './pump.ktx2?url';

export type PumpName = keyof typeof list.props;
export const PUMP = list.props as unknown as Readonly<Record<PumpName, PropFacts>>;
export const openPump = opener(PUMP, binUrl, pageUrl);
/** where the bellows stand in the frame; the fan's axis over its ring's foot; the blades' middle over their foot */
export const PUMP_BELLOWS = [0, 0.4, 0] as const, FAN_AXIS = [0, 0.65, 0.2] as const, FAN_BLADES = 0.526;
