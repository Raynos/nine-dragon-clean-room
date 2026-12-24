// What bears him on the lamp bridge and what is in his way, for the enemies' ground (tools/zone/ways.mjs).
import type { Solid } from '../../core/place';
import { AT } from '../ring-foot/where';
import { solids } from './shapes';

export const floors = (): Solid[] => solids().map((q) => ({ ...q, x: q.x + AT.x, y: q.y + AT.y, z: q.z + AT.z }));
