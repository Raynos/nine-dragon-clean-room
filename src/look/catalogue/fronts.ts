// Six shop fronts to stand before any wall that is at least as wide: tailor, chemist, tea house, repairs, pawnshop, hairdresser. Our own work: drawn by
// tools/look/catalogue/fronts.py, the walls behind their openings and their surfaces painted with an image model for this game.
//
//   const props = await openFronts(), g = new Green();
//   g.at([x, floor, z], turn, () => props.put(g, 'tailor-front'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the back, on the ground; the street is at +z. On the ground they stick out .34 m at most and have no step; awning, eaves and
// hanging signs reach out to .83 m and hang over 1.9 m, the signs over 2.6 m. The shop behind the opening, the small panes, boards, lanterns and lamps glow by
// themselves, but throw no light on the street: put a lamp there if it has to. The door is shut and only painted on: nobody goes in.
import { opener, type PropFacts } from './catalogue';
import binUrl from './fronts.bin?url';
import list from './fronts.json';
import pageUrl from './fronts.ktx2?url';

export type FrontsName = keyof typeof list.props;
export const FRONTS = list.props as unknown as Readonly<Record<FrontsName, PropFacts>>;
export const openFronts = opener(FRONTS, binUrl, pageUrl, 'fronts');
