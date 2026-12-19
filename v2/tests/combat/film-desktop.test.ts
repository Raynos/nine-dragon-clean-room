// Is the attacker in the picture? Measured on one screen; a file each, so they run side by side (filming.ts).
import { it } from 'vitest';
import { compare } from './filming';

it('desktop: the attacker shows past the hero far more often than with the plain camera, and the lens is never in a wall', () => compare(2), 180_000);
