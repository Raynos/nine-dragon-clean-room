// The irons of the drying tower: from the top terrace on to its first floor, and from that up under the cloth. Data only, the city's metres.
import type { Hook } from '../../zone/hooks';
import { LOFT, NEST, on, type Deck } from './plan';

/** over the open edge of a floor, `out` before it; he is carried on over the edge */
const iron = (id: string, d: Deck, into: number): Hook => ({ id, at: on(d, 0, d.hz + .45, 1.35), turn: 180 + d.turn, floor: d.y, in: into });
export const hooks: readonly Hook[] = [iron('loft', LOFT, 1.4), iron('nest', NEST, 1.05)];
