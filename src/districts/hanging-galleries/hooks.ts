// The irons over the top storey: up to the crane's platform, and from that to the lookout. Data only, the city's metres.
import type { Hook } from '../../zone/hooks';
import { CRANE, NEST, on, type Deck } from './plan';

/** over the open edge of a platform, `out` before it; he is carried on over the edge */
const iron = (id: string, d: Deck, into: number): Hook => ({ id, at: on(d, 0, d.hz + .45, 1.35), turn: 180 + d.turn, floor: d.y, in: into });
export const hooks: readonly Hook[] = [iron('crane', CRANE, 1.3), iron('nest', NEST, 1.3)];
