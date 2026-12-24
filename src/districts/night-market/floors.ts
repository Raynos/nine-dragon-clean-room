// The great floor and the open square north of it, for the floors that are felt ahead of time (src/zone/city/bake.ts): the city's own floor ends before the square.
import type { Solid } from '../../core/place';
import { LIES } from '../../kit/wreck-hall';
import { shapes } from './shapes';

/** (the hall is told in metres of its own) */
export const floors = (): Solid[] => shapes({ phone: false }).ground!.solids.map((s) => ({ ...s, x: s.x + LIES.x, y: s.y + LIES.y, z: s.z + LIES.z }));
