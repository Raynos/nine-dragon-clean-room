// One elite, one hero, forty players: a file each, so they run side by side (packs.ts).
import { it } from 'vitest';
import { tries } from './packs';

it('lost sometimes on the first try, learned when its moves are known', () => tries('red_pole', 2), 120_000);
