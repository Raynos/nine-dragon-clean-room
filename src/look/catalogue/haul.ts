// Sparrow Town's own set: what a strip crew cuts off the high steel and carts away, and what everybody up there is clipped on with. All our own
// (tools/look/catalogue/haul.py). No words, no numbers on any of it. One draw for all of it.
//
//   const props = await openHaul(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'beam-cart'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot; front to +z.
// - `beam-cart` 1.75 long, .84 wide, .94 high, its handle to +x. `railing-pile` 1.4 x 1.1, .5 high. `cutting-torch` .76 x .7, 1.17 high, leaning back to -z.
// - `belt-peg` (.33 wide, .87 high) hangs on a wall at -z: belt, short rope and hook, on a peg of its own.
// - `belt-clipped` hangs, .93 long: its origin is its top, and the rail it is clipped to runs along x, its middle .052 below the origin (a rail of 5 cm).
// - `beam-sling` hangs from the ring at its top, its origin; three beams along x, 1.6 long, 1.08 from ring to foot. Turn it round its origin to let it swing.
// - `carry-frame` .46 x .48, 1.1 high, set down; its straps at -z.
import { opener, type PropFacts } from './catalogue';
import binUrl from './haul.bin?url';
import list from './haul.json';
import pageUrl from './haul.ktx2?url';

export type HaulName = keyof typeof list.props;
export const HAUL = list.props as unknown as Readonly<Record<HaulName, PropFacts>>;
export const openHaul = opener(HAUL, binUrl, pageUrl);
