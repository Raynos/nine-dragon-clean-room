// The name of the district he stands in, for the round map, the big one and the large name on entering. A district is the box on its card
// (zone/city/district.ts), height included, so two above each other are told apart. On the way between two the last name stands until the next begins.
import type { Vec } from '../../core/hook';
import { CARDS, whose, type Card } from '../city/district';
import type { Part } from '../open';

/** s between two looks */
const EVERY = 0.3;
/** all the names this part gives */
const NAMES = new Set(CARDS.map((c) => c.partOf ?? c.id));
/** the district at that spot, by the one rule there is for it */
export const districtAt = (p: Vec, was: Card | null, cards: readonly Card[] = CARDS): Card | null => whose(p, was?.id ?? null, cards);

export default {
  id: 'districts', places: ['city'],
  begin({ game, mmo }) {
    let is: Card | null = null, wait = 0, last: typeof mmo.area = null;
    const looks = (): void => {
      const now = districtAt(game.hero.pos, is) ?? is, whole = now?.partOf ?? now?.id, was = is?.partOf ?? is?.id, told = mmo.area?.id; is = now;
      // (a neighbour whose parts begin just when no name stands, as after a journey, writes its own there: at the Letter Walk's stop the map said The New Tower for good)
      if (whole === was && (told === whole || !told || !NAMES.has(told))) return;
      // (his finds are counted there already when that district had something near him before he crossed over: explore.ts says it once, and an empty list over it stayed for good)
      mmo.area = now ? mmo.areas.find((a) => a.id === whole) ?? { id: whole!, name: now.name, found: [] } : null;
    };
    looks(); // (at once: the first name he reads is that of the district he comes up in, not the city's)
    return {
      // (the district's own parts end with it and take the name along: on the way between two it stays)
      tick(dt) { if (mmo.area && mmo.area.id !== 'city') last = mmo.area; else if (last && is) mmo.area = last; if ((wait -= dt) > 0) return; wait = EVERY; looks(); },
      end() { mmo.area = null; },
    };
  },
} satisfies Part;
