// Things one finds, opens or stops at: chests closed and open, boxes, parcels, a telescope, a street shrine with its offerings, lanterns on posts. The two iron
// chests and the cash box are our own (tools/look/catalogue/things.py), the rest is out of the art catalogue.
//
//   const props = await openFinds(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'iron-chest'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot, front to +z; `family-shelf` goes on a wall. `iron-chest-open` is the same chest: put it in the other's place; its body
// stays where it was, its lid leans back over .17 m more, so the origin lies .085 further back. The paper of the lanterns glows.
import { opener, type PropFacts } from './catalogue';
import binUrl from './finds.bin?url';
import list from './finds.json';
import pageUrl from './finds.ktx2?url';

export type FindsName = keyof typeof list.props;
export const FINDS = list.props as unknown as Readonly<Record<FindsName, PropFacts>>;
export const openFinds = opener(FINDS, binUrl, pageUrl);
