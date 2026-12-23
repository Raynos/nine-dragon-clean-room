// The lodging hall of Coffin Row where Chow is fought, to the measures of HALL in src/foes/bosses/chow.ts; all our own (tools/look/catalogue/hall.py).
// Nothing shines: it needs lamps. One draw for all that stands still.
//
//   const props = await openHall(), g = new Green();
//   for (const [name, x, y, z, turn] of HALL_PLACES) g.at([x, y, z], turn, () => props.put(g, name, { dirt: 0.2 }));
//   things.push(props.mesh(g));      // in the hall's own metres: its middle at 0, 0, its floor at 0
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - `hall-bunk-a`, `-b`, `-c`: three bunks one over the other, 2 m along the aisle, .9 deep, 2.55 high, open to +z. Two stand back to back in a row 1.8 deep.
//   The top bunk's floor lies at TOP_BUNK and has no curtain: a `top-curtain-blue`, `-red` or `-green` (1.9 x .75 m) hangs before it at TOP_CURTAIN, its
//   origin at its upper edge; hers is a mesh of its own. `post-end` hangs the same way, .5 long: the hacked end of a post.
// - `hall-shell` (13.2 x 13 x 6 m) and `wash-shell` (6.4 x 6 x 6 m) are floors, walls and ceilings seen from within; the door between them is open.
// - `wash-trough` (2 m, 1.75 high) and `wash-pipes` (2 m, .5 to 2.3 high: put them .5 up) have their backs on the wall and are .34 deep at most.
import { opener, type PropFacts } from './catalogue';
import binUrl from './hall.bin?url';
import list from './hall.json';
import pageUrl from './hall.ktx2?url';

export type HallName = keyof typeof list.props;
export const HALL_PROPS = list.props as unknown as Readonly<Record<HallName, PropFacts>>;
export const openHall = opener(HALL_PROPS, binUrl, pageUrl);
export const TOP_BUNK = 1.75, TOP_CURTAIN = [0, 2.53, 0.43] as const;
/** name, x, y, z, turn in degrees: forty stacks in five rows, both shells, and what hangs on the washroom's walls */
export const HALL_PLACES: readonly (readonly [HallName, number, number, number, number])[] = [
  ['hall-shell', 0, 0, 0, 0], ['wash-shell', 1.6, 0, 9.5, 0],
  // a row has its two faces .45 beside its middle; at the side walls there is one face only
  ...([[-5.95, 1], [-3.65, -1], [-2.75, 1], [-0.45, -1], [0.45, 1], [2.75, -1], [3.65, 1], [5.95, -1]] as const).flatMap(([x, to], r) =>
    [-4, -2, 0, 2, 4].map((z, i) => [(['hall-bunk-a', 'hall-bunk-b', 'hall-bunk-c'] as const)[(r * 2 + i) % 3]!, x, 0, z, to * 90] as const)),
  ['wash-trough', 0.4, 0, 12.5, 180], ['wash-trough', 2.8, 0, 12.5, 180], ['wash-pipes', 4.8, 0.5, 9.6, -90], ['wash-pipes', -1.6, 0.5, 9.6, 90],
];
