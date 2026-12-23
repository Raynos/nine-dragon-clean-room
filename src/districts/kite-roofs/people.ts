// Who lives on the Kite Roofs: they fly, paste and sell kites, look up at them, or down over the edge. Nobody stands in a rising wind or under an iron,
// and nobody goes by the foot of the stair, where the gang is.
// The street life reads the list (src/zone/open/people.ts). Metres of the city; `street` is so far to the east of the street's middle line.
import type { People } from '../../zone/people';
import { STREET, houseOf, middle } from './where';

const EAST = Math.PI / 2, WEST = -EAST, NORTH = Math.PI, SOUTH = 0, YARD = 395;
const street = (z: number, off: number) => ({ x: middle(z) + off, y: STREET, z }), yard = (x: number, z: number) => ({ x, y: YARD, z });
const roof = (id: string, dx: number, dz: number) => { const h = houseOf(id); return { x: h.x + dx, y: h.top, z: h.z + dz }; };
export const people: People = {
  stands: [
    // on the street, from the engine house to the south
    { id: 'old-one', at: street(-164.6, -2.6), facing: WEST, does: 'over', voice: 'granny' },
    { id: 'looks-up', at: street(-152, -1.2), facing: NORTH - .5, does: 'up', voice: 'porter' },
    { id: 'seller', at: street(-149.6, 2.7), facing: WEST, does: 'sell', role: 'vendor', voice: 'shop' },
    { id: 'flies-one', at: street(-142.4, -2.4), facing: WEST, does: 'kite', voice: 'tiles' },
    { id: 'talks', at: street(-138.4, 1.3), facing: SOUTH, does: 'talk', voice: 'bun' },
    { id: 'listens', at: street(-137.1, 1.4), facing: NORTH, does: 'listen', voice: 'skewer' },
    { id: 'eats', at: street(-109.6, 2.4), facing: WEST, does: 'bowl', role: 'sitter', voice: 'porter', seat: .45, dry: true },
    // on the roofs, where one meets them only from the air or by an iron
    { id: 'pastes', at: roof('w1', 1.6, 1.4), facing: WEST, does: 'fold', voice: 'granny' },
    { id: 'flies-two', at: roof('w2', 1.4, 2.6), facing: WEST, does: 'kite', voice: 'skewer' },
    { id: 'flies-three', at: roof('b3', 2.6, -2.4), facing: NORTH, does: 'kite', voice: 'bun' },
  ],
  rounds: [
    { id: 'porter', along: [street(-168, 2), street(-160, 2.1), street(-150, 1.6), street(-141, 1.9), street(-133.4, 2.4)], carries: 'pole', voice: 'porter', pace: 1.05, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 9 }] },
    { id: 'errand', along: [street(-139.75, 2.6), yard(180, -139.75), yard(185, -139.75), yard(185, -148.6)], carries: 'bag', voice: 'tiles', pace: 1.1, stops: [{ at: 0, secs: 7, does: 'hip' }, { at: 3, secs: 12, does: 'up', facing: EAST }] },
    { id: 'stroller', along: [street(-103, -1.4), street(-107, -1.2), street(-111.5, .4)], voice: 'shop', pace: 1, stops: [{ at: 0, secs: 14, does: 'over', facing: WEST }, { at: 2, secs: 5 }] },
  ],
};
