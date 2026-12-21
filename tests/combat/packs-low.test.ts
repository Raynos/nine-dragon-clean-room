import { it } from 'vitest';
import { atLevel, PACKS } from './packs';

it('an ordinary player wins most packs of their level, hurt, in 12 to 22 seconds', () => atLevel(PACKS.slice(0, 3)), 120_000);
