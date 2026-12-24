// What he and the walkers stand on here and what is in their way, for the enemies' ground (tools/zone/ways.mjs).
import type { Solid } from '../../core/place';
import { AT } from './where';
import { solids } from './shapes';

export const floors = (): Solid[] => solids().map((q) => ({ ...q, x: q.x + AT.x, y: q.y + AT.y, z: q.z + AT.z }));
