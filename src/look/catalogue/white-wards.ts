// The White Wards' set, and mission 14's: what a poor, clean clinic has. The first sixteen are our own (tools/look/catalogue/ward.py); the dentist's
// chair, exam lamp, instrument trolley, steriliser, bench, curtain and scale are out of the art catalogue. No lettering and no cross on any of it.
//
//   const props = await openWhiteWards(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'ward-bed'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z. `ward-bed` and `ward-trolley` lie along x, the bed's head at -x, its mattress' top at y .68, the
// trolley's pad at .83; both are empty. `breath-machine` has a plate with four rods: `breath-bellows` stands there, at BELLOWS, in a mesh of its own;
// its foot is its origin, so scale it in height with the breath, .35 to 1. Glass can't be seen through in this material: the bellows stand open, and
// the doors of `bottle-cabinet` have no panes. `battery-rack` is empty: `ward-battery` (.28 by .19) stands on its boards at SHELVES, three a board.
// `wheelchair` looks to +z. `queue-rail`: its ticket box is at +x, the ticket blank. `bay-curtain` hangs from a rail along z, 2.76 long.
// `exam-lamp`: the lamp's face glows a little and gives no light.
import { opener, type PropFacts } from './catalogue';
import binUrl from './white-wards.bin?url';
import list from './white-wards.json';
import pageUrl from './white-wards.ktx2?url';

export type WhiteWardsName = keyof typeof list.props;
export const WHITE_WARDS = list.props as unknown as Readonly<Record<WhiteWardsName, PropFacts>>;
export const openWhiteWards = opener(WHITE_WARDS, binUrl, pageUrl);
/** where the bellows' foot stands, from the origin of the machine */
export const BELLOWS = [-0.1, 0.82, -0.02] as const;
/** the heights of the rack's boards */
export const SHELVES = [0.1, 0.6, 1.1, 1.6] as const;
