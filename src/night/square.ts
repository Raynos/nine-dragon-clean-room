// The market's square in the north, before the great floor (floor.ts) and over the gorge. It isn't built yet: here the floor still ends at a railing.
import type { Solid } from '../core/place';
import type { Block } from '../look/kit/block';
import type { Shape } from '../look/parts/shape';
import { EDGE, edge } from './parts';

/** Draws it into `b`, its damp paving into `wet`; gives back what stops him */
export function openSquare(b: Block, _wet: Shape): Solid[] {
  const { west, east, north } = EDGE; return [edge(b.walls, west, north - 0.3, -8.4, north - 0.3), edge(b.walls, 21, north - 0.3, east, north - 0.3)];
}
