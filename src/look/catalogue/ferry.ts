// Riverside's second set: the old brick ferry house for the far bank, its neon fish, and what stands on the quay; all our own
// (tools/look/catalogue/ferry.py).
//
//   const props = await openFerry(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'ferry-house', { near: 2 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - `ferry-house`, 9.9 m wide, only its front and sides are drawn. The foot is that of its piles: its floor lies FERRY_FLOOR higher, the ridge 8 m over
//   that. Its front wall stands at z FERRY_FRONT; before it come balcony, landing and steps. Eight windows glow, but give no light. 1,100 triangles: keep it
//   at `near: 2` always, its flat form is coarse.
// - The fish on it, three things on one and the same spot, .96 wide, 2.6 m high, on a wall: `fish-bracket` (iron), `fish-glass` (outline, glows pink, before a dark pink body),
//   `fish-scales` (eyes and scales, glow cream). Leave out the last two and it is off.
// - The quay: `rope-coil`, `rope-thrown`, `fish-cart` (1.9 m, its handle at -x), `fish-rack` (2.1 m), `tea-corner` (table, two stools, stove: 1.35 m),
//   `water-jars` (1.5 m, with yoke and buckets), `river-shrine` (1.5 m high, no writing).
import { opener, type PropFacts } from './catalogue';
import binUrl from './ferry.bin?url';
import list from './ferry.json';
import pageUrl from './ferry.ktx2?url';

export type FerryName = keyof typeof list.props;
export const FERRY = list.props as unknown as Readonly<Record<FerryName, PropFacts>>;
export const openFerry = opener(FERRY, binUrl, pageUrl);
export const FERRY_FLOOR = 3, FERRY_FRONT = 1.27;
