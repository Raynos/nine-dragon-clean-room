// The Black Streets' set: what people left behind in one night a year ago, and what thieves have pulled out of the walls since; all our own
// (tools/look/catalogue/black.py). Nothing in it shines or hangs as a lamp. One draw for all of it.
//
//   const props = await openBlack(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'laundry-spill', { dirt: 0.7 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - On the floor: `laundry-spill` (.92 m, the clothes at +x), `broken-bowls` (.6 m), `lamp-oil` (can and funnel), `pipe-heap` (2.2 m of sawn pipes).
// - `left-cart` (1.6 m): one wheel off, it lies at +x. `slack-mattress` (1.3 x 1.8 m) leans to -z: stand it against a wall. `cold-altar` (.5 m) goes on a
//   shelf or the floor. `paper-windmill` (.45 m) faces +z: put its stick into a door's grille.
// - On a wall: `torn-wall` (1.6 x 1.6 m, a kitchen's tiles with the pipes torn out) and `dead-meters` (1.4 x 1.1 m, its doors stand .4 m out).
import { opener, type PropFacts } from './catalogue';
import binUrl from './black.bin?url';
import list from './black.json';
import pageUrl from './black.ktx2?url';

export type BlackName = keyof typeof list.props;
export const BLACK = list.props as unknown as Readonly<Record<BlackName, PropFacts>>;
export const openBlack = opener(BLACK, binUrl, pageUrl);
