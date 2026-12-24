// The New Tower's set: doors, and the men who hang them. A frame and its leaf, wedges, tools, doors in paper, lift doors, a desk, a turnstile, a bunk.
// Its doors, bench, wedges, tools, bottle, bunk and table are our own (tools/look/catalogue/things.py), the rest is out of the art catalogue.
//
//   const props = await openNewTower(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'door-frame'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot, front to +z; `wedge-string` and `lift-doors` go on a wall. `door-frame` stands round an opening of .9 by 2.1. `door-leaf`
// (.89 by 2.09) has its origin in its own middle: its hinge is at x = -.445, so turn it round there and put it .445 further along x. Its pane glows warm
// on both sides. `wedge` has its thin end at +x. `stacked-doors` lean on a wall at their back. `bunk` lies along x, its pillow at -x.
import { opener, type PropFacts } from './catalogue';
import binUrl from './new-tower.bin?url';
import list from './new-tower.json';
import pageUrl from './new-tower.ktx2?url';

export type NewTowerName = keyof typeof list.props;
export const NEW_TOWER = list.props as unknown as Readonly<Record<NewTowerName, PropFacts>>;
export const openNewTower = opener(NEW_TOWER, binUrl, pageUrl, 'new-tower');
