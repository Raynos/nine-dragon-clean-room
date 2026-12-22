// Is the attacker in the picture? Measured on one screen; a file each, so they run side by side (filming.ts).
// No limit in seconds (0): the pictures are counted instead.
import { expect, it } from 'vitest';
import { compare, overrun } from './filming';

it('desktop: the attacker shows past the hero far more often than with the plain camera, and the lens is never in a wall', () => compare(2), 0);
it('a fight nobody ends is caught by its pictures, however fast the machine', () => {
  expect(overrun(6 * 19 * 60, 6, 60)).toBeNull();
  expect(overrun(6 * 40 * 60, 6, 60)).toBe('14400 pictures of 6 fights: 40 s each, over 30');
});
