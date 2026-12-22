// Is the attacker in the picture? Measured on one screen; a file each, so they run side by side (filming.ts).
// No limit in seconds (0): the pictures are counted instead.
import { it } from 'vitest';
import { compare } from './filming';

it('tall: the attacker shows past the hero far more often than with the plain camera, and the lens is never in a wall', () => compare(0), 0);
