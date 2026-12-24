// The irons on the first wind mill: from the market up to the ledge, and from that to the lookout round its legs. Data only, the city's metres.
import type { Hook } from '../../zone/hooks';
import { LEDGE, NEST, on, type Deck } from './plan';

/** over the open edge of a deck, `out` before it; he is carried on over the edge, to where there is floor between the legs */
const iron = (id: string, d: Deck, into: number): Hook => ({ id, at: on(d, 0, d.hz + .45, 1.35), turn: 180 + d.turn, floor: d.y, in: into });
export const hooks: readonly Hook[] = [iron('ledge', LEDGE, 1.3), iron('nest', NEST, 1.35)];
