// The ground of the carousel yard and what stands on it, for the enemies' floors, which are felt ahead of time (src/zone/city/bake.ts). The deck counts as floor: it turns, but there is always a plate.
import type { Solid } from '../../core/place';
import { ground } from './shapes';
import { HALF, ROUND, Y } from './where';

const deck = (): Solid[] => Array.from({ length: ROUND.plates }, (_, i): Solid => { const a = i * Math.PI * 2 / ROUND.plates, r = (ROUND.from + ROUND.to) / 2; return { tone: 'floor', x: ROUND.x + Math.sin(a) * r, y: Y + ROUND.deck / 2, z: ROUND.z + Math.cos(a) * r, hx: HALF, hy: ROUND.deck / 2, hz: (ROUND.to - ROUND.from) / 2, rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }; });
export const floors = (): Solid[] => [...ground().filter((q) => !q.edge), ...deck()];
