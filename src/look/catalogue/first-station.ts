// The First Station's set: the coats of those who eat there, what is left of the power house on its high walls, and what stands about the tables. All our own
// (tools/look/catalogue/station.py), one material, one sheet.
//
//   const props = await openFirstStation(), g = new Green();
//   g.at([0, 1.9, 0], 0, () => props.put(g, 'coat-rail-a'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, front to +z. What hangs has its origin at its top and its back on the wall (`crane-hook` hangs free); everything else for a
// wall stands on its foot with its back on the wall.
// - At eye height, hanging: `coat-rail-a`, `coat-rail-b` (2.6 m, .19 deep, eight hooks each), `coat-hook`, `pot-rail` (2.4 m).
//   Standing: `key-board`, `bowl-shelf` (1.8 m), `wall-clock`, `locker-row` (1.8 m, on the floor, .51 deep with its open door).
// - On a pier 3.6 m wide: `dado` (to 2.46 m, on the floor), `iron-band` (3.72 m, four go round), `pipe-up` and `pipe-valve` (4 m, one on top of the other),
//   `bracket-lamp` (1.18 m out; its glass glows but gives no light).
// - High up: `high-dial` (2.1 m across) with `dial-hand` before it, turned about HAND_AXLE at DIAL_AXLE; `cable-tray` (4 m, they join), `insulators`,
//   `long-banner` (5 m, no word on it), `crane-hook` (3.5 m).
// - On the floor: `soup-trolley`, `stool-stack`, `sacks-baskets`, `generator-cover`.
import { opener, type PropFacts } from './catalogue';
import binUrl from './first-station.bin?url';
import list from './first-station.json';
import pageUrl from './first-station.ktx2?url';

export type FirstStationName = keyof typeof list.props;
export const FIRST_STATION = list.props as unknown as Readonly<Record<FirstStationName, PropFacts>>;
export const openFirstStation = opener(FIRST_STATION, binUrl, pageUrl);
/** m, the hand's axle from the foot of `high-dial`, and from the top of `dial-hand` */
export const DIAL_AXLE = [0, 1.05, 0.11] as const, HAND_AXLE = [0, -0.075, 0] as const;
