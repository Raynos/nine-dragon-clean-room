// All of Hum Street that draws and reckons, without a picture: a worker makes it while he is still somewhere else (src/zone/city/shapes.ts).
import type { Solid } from '../../core/place';
import { Block } from '../../look/kit/block';
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { STOPS, street } from './dressing';
import { BAYS, EDGE, HALVES, IN, LINK, ORIGIN, TURN, boxAt } from './where';

/** what they take of the way */
const TAKES: typeof STOPS = [[14.55, 15.41, 2.12, 3.08, 3.56], [37.98, 38.82, 2.12, 3.08, 3.56], [31.26, 32.14, 1.05, 3.1, 3.58], [13.3, 14.5, .68, 2.75, 3.5], [23.8, 24.4, .56, 2.4, 3.3], [29, 29.8, .56, 2.2, 3], [39.2, 40.6, 1.33, 2.65, 3.6], [2.65, 3.15, 2.4, 3.05, 3.55]];

/** what one bumps into or stands on: the things in the street, and the two gratings, under which there is nothing of the city */
export const solidsOf = (): Solid[] => [...[...STOPS, ...TAKES].map(([x0, x1, high, z0, z1]) => boxAt(x0, x1, 0, high, z0, z1)), ...[LINK, IN].map((g) => boxAt(g.from - .1, g.to + .1, -.3, 0, g.near, g.far))].map((b) => ({ tone: 'wall', ...b }));

export const shapes: Shapes = () => {
  const b = new Block({ ground: 0 }), wet = new Shape(), at: [number, number, number] = [...ORIGIN]; wet.at(at, TURN, () => b.at(at, TURN, () => street(b, wet)));
  const solids = [
    // for the light: decks, the rib above, the back of the workshops, the walls between them and the homes on top
    ...HALVES.flatMap((h) => [boxAt(h.from, h.to, -.6, 0, -4.2, EDGE), boxAt(h.from, h.to, h.over, h.over + .6, -4.2, 3.3), boxAt(h.from, h.to, 0, h.over, -4.2, -3.3), boxAt(h.from, h.to, 3.25, h.over, -3.3, -.1)]), ...BAYS.map((q) => boxAt(q.from - .05, q.from + .05, 0, 3.25, -3.3, -.05)),
  ];
  /** The lens stays out of the bay behind the gap, between two workshops: from in there their walls stand between it and him */
  const lens = [boxAt(LINK.from, LINK.to, 0, 7, -4.2, .05)];
  return { look: { shapes: { 'hum-street': b.walls }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, wet, lens }, lamps: b.walls.lamps, prints: [], solids, ground: { solids: solidsOf() } };
};
