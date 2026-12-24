// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs): the court's floor, its nine steps, the benches and the walls. Without it the court was a trough
// with no way out for the arrow and for whoever follows a path, though the steps were there.
import type { Solid } from '../../core/place';
import { solids } from './plan';

export const floors = (): Solid[] => solids().filter((b) => !b.edge);
