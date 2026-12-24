// What people have at home: desk with its lamp, cane chair, folding screen, rug, vases, kettle, gas stove, wardrobe, bedside table, clock, cups, rice
// cooker, curtain, sink, shelf; a festival drum, a bird cage; and two house doors with a caged lamp to go over them. The lamp is our own
// (tools/look/catalogue/things.py), the rest is out of the art catalogue.
//
//   const props = await openHome(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'desk'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot, front to +z; vase-shelf, wall-shelf, curtain, both doors and door-lamp go on a wall: the middle of their back, at the lowest point.
// The doors are shut, their windows lit from behind; they and `door-lamp` glow but throw no light, `desk-lamp` does neither. Put the rug with { near: 0 }: 22 triangles, and it looks the same.
import { opener, type PropFacts } from './catalogue';
import binUrl from './home.bin?url';
import list from './home.json';
import pageUrl from './home.ktx2?url';

export type HomeName = keyof typeof list.props;
export const HOME = list.props as unknown as Readonly<Record<HomeName, PropFacts>>;
export const openHome = opener(HOME, binUrl, pageUrl, 'home');
