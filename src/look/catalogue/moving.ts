// The New Tower's letter walk: furniture wrapped for moving house and never carried up, the post trolley, and the letter writer's place. All our own
// (tools/look/catalogue/moving.py). No writing and no names on any of it. One draw for all of it.
//
//   const props = await openMoving(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'wrapped-bed'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot; front to +z.
// - `wrapped-bed` 2.07 x 1.1, 1.42 high at its head, which is at -x. `sheeted-wardrobe` 1.93 x 1.06, 2.1 high. `mattresses` 1.98 x 1.05, .72 high.
// - `post-trolley` 1.17 x .56, 1.1 high, its handle to +x: bundles of letters on two shelves, one sack.
// - `letter-table` 1.2 x .6, its top at .75, the brushes at +x; one writes from -z. `letter-stool` .38 x .28, .45 high.
import { opener, type PropFacts } from './catalogue';
import binUrl from './moving.bin?url';
import list from './moving.json';
import pageUrl from './moving.ktx2?url';

export type MovingName = keyof typeof list.props;
export const MOVING = list.props as unknown as Readonly<Record<MovingName, PropFacts>>;
export const openMoving = opener(MOVING, binUrl, pageUrl);
