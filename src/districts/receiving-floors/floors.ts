// bake.setIn samples only streets that are open in a new save. The
// existing gate keeps this route from the graph until it opens. Use the
// same physical bodies as the streamed building once that happens.
import type { Solid } from '../../core/place';
import { StreetFrame } from '../../zone/rooms/street/build';
import { houses } from './homes';
import { skeleton } from './walk';

export function floors(): Solid[] {
  const frame = new StreetFrame(true);
  skeleton(frame);
  return [...frame.bodies, ...houses().flatMap(q => q.solids)].filter(b => !b.edge);
}
