// The moving pieces of Mrs Yiu's lift in the Well, for her fight (src/foes/bosses/yiu.ts); all our own (tools/look/catalogue/lift.py). Nothing shines.
//
//   const props = await openLift(), g = new Green(); props.put(g, 'counterweight', { dirt: 0.1 }); const weight = props.mesh(g);   // each a mesh of its own
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - `lever-stand` (.54 x .34 m, .85 high) stands on the floor; the lever's axis goes through it at STAND_AXIS, its brass arc lies behind the lever.
// - `lever-handle` turns about z, .5 rad to either side: put it at minus HANDLE_AXIS inside a group that stands at the axis, and turn the group. The middle of
//   its grip is .55 over the axis: 1.05 over the floor.
// - `counterweight` (.62 x 2.1 x 1.7 m): its middle lies 1.05 over its foot; the cables hold it at WEIGHT_EYES. `weight-cable` is 4 m of one; the next stands on it.
import { opener, type PropFacts } from './catalogue';
import binUrl from './lift.bin?url';
import list from './lift.json';
import pageUrl from './lift.ktx2?url';

export type LiftName = keyof typeof list.props;
export const LIFT = list.props as unknown as Readonly<Record<LiftName, PropFacts>>;
export const openLift = opener(LIFT, binUrl, pageUrl);
/** the axis seen from the stand's foot, and from the handle's own origin; the counterweight's two eyes from its foot */
export const STAND_AXIS = [0, 0.5, 0] as const, HANDLE_AXIS = [-0.012, 0.1, 0] as const, WEIGHT_EYES = [[0, 2.05, -0.45], [0, 2.05, 0.45]] as const;
