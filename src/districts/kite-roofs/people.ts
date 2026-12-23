// Who lives on the Kite Roofs: they fly, paste and sell kites, look up at them, or down over the edge. Nobody stands in a rising wind or under an iron,
// and nobody goes by the foot of the stair, where the gang is.
// The street life reads the list (src/zone/open/people.ts). Metres of the city; `street` is so far to the east of the street's middle line.
import type { People } from '../../zone/people';
import { ENGINE, STREET, houseOf, middle } from './where';

const EAST = Math.PI / 2, WEST = -EAST, NORTH = Math.PI, SOUTH = 0, YARD = 395;
const street = (z: number, off: number) => ({ x: middle(z) + off, y: STREET, z }), yard = (x: number, z: number) => ({ x, y: YARD, z });
const roof = (id: string, dx: number, dz: number) => { const h = houseOf(id); return { x: h.x + dx, y: h.top, z: h.z + dz }; };
/** Three whom one meets again and again, each with a day: one entry for each part of it, and the hours join up. They change places where he doesn't see it */
const MAKER = { voice: 'granny', name: 'Kite maker' } as const, WATCHER = { voice: 'porter', name: 'Wind watcher' } as const, BOY = { voice: 'bun', child: true, name: 'Kite boy' } as const;
const DAYS: People['stands'] = [
  // she pastes on her roof in the morning, has her bowl by the tea house, looks at the evening's kites from the lip, and works on by the tailor's light
  { id: 'maker-morning', ...MAKER, hours: [5, 12], at: roof('w1', 1.6, 1.4), facing: WEST, does: 'fold' },
  { id: 'maker-noon', ...MAKER, hours: [12, 14], at: street(-133.4, 2.7), facing: WEST, does: 'bowl', role: 'sitter', seat: .45, dry: true },
  { id: 'maker-evening', ...MAKER, hours: [14, 20], at: street(-149, -2.7), facing: WEST, does: 'up' },
  { id: 'maker-night', ...MAKER, hours: [20, 5], at: street(-158.9, 3), facing: WEST, does: 'fold', role: 'sitter', seat: .45, dry: true },
  // he reads the gauge up on the wind engine, tells the street what it says, watches the kites until dark, and looks down for the last ones
  { id: 'watcher-morning', ...WATCHER, hours: [5, 11], at: { x: ENGINE.x - 1, y: ENGINE.deck, z: ENGINE.z - 1.3 }, facing: WEST - .4, does: 'hip' },
  { id: 'watcher-noon', ...WATCHER, hours: [11, 15], at: street(-147.4, 1.2), facing: SOUTH + .6, does: 'talk' },
  { id: 'watcher-evening', ...WATCHER, hours: [15, 21], at: street(-152, -1.2), facing: NORTH - .5, does: 'up' },
  { id: 'watcher-night', ...WATCHER, hours: [21, 5], at: street(-146.4, -2.6), facing: WEST, does: 'over' },
  // he brings back kites that got away: at noon he eats on the kerb, and at night he lies in wait on the second house for whatever still flies
  { id: 'boy-noon', ...BOY, hours: [12, 14], at: street(-141.4, -2.5), facing: EAST, does: 'bowl', role: 'sitter', seat: .4, dry: true },
  { id: 'boy-night', ...BOY, hours: [20, 7], at: roof('w2', -1.6, -3), facing: WEST, does: 'up' },
];
export const people: People = {
  stands: [
    ...DAYS,
    // on the street, from the engine house to the south
    { id: 'old-one', at: street(-164.6, -2.6), facing: WEST, does: 'over', voice: 'granny' },
    { id: 'seller', at: street(-149.6, 2.7), facing: WEST, does: 'sell', role: 'vendor', voice: 'shop' },
    { id: 'flies-one', at: street(-142.4, -2.4), facing: WEST, does: 'kite', voice: 'tiles' },
    { id: 'talks', at: street(-138.4, 1.3), facing: SOUTH, does: 'talk', voice: 'bun' },
    { id: 'listens', at: street(-137.1, 1.4), facing: NORTH, does: 'listen', voice: 'skewer' },
    { id: 'eats', at: street(-109.6, 2.4), facing: WEST, does: 'bowl', role: 'sitter', voice: 'porter', seat: .45, dry: true },
    // on the roofs, where one meets them only from the air or by an iron
    { id: 'flies-two', at: roof('w2', 1.4, 2.6), facing: WEST, does: 'kite', voice: 'skewer' },
    { id: 'flies-three', at: roof('b3', 2.6, -2.4), facing: NORTH, does: 'kite', voice: 'bun' },
  ],
  rounds: [
    { id: 'boy-morning', ...BOY, hours: [7, 12], along: [yard(184.9, -140.4), yard(184.8, -149.2), yard(194.6, -149.6)], pace: 1.3, stops: [{ at: 0, secs: 6, does: 'up' }, { at: 2, secs: 9, does: 'up', facing: NORTH }] },
    { id: 'boy-evening', ...BOY, hours: [14, 20], along: [street(-145.8, -1.4), street(-153, .1), street(-160.4, .3)], pace: 1.35, stops: [{ at: 0, secs: 8, does: 'up', facing: WEST }, { at: 2, secs: 7, does: 'up', facing: WEST }] },
    { id: 'porter', along: [yard(179.4, -164.6), street(-162.4, 2.6), street(-150, 1.6), street(-141, 1.9), street(-133.4, 2.4)], carries: 'pole', voice: 'porter', pace: 1.05, stops: [{ at: 0, secs: 8 }, { at: 4, secs: 9 }] },
    { id: 'errand', along: [street(-139.75, 2.6), yard(180, -139.75), yard(185, -139.75), yard(185, -148.6)], carries: 'bag', voice: 'tiles', pace: 1.1, stops: [{ at: 0, secs: 7, does: 'hip' }, { at: 3, secs: 12, does: 'up', facing: EAST }] },
    { id: 'stroller', along: [street(-103, -1.4), street(-107, -1.2), street(-111.5, .4)], voice: 'shop', pace: 1, stops: [{ at: 0, secs: 14, does: 'over', facing: WEST }, { at: 2, secs: 5 }] },
  ],
};
