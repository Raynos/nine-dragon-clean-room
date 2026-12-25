// The name of the district he stands in, for the round map, the big one and the large name on entering. A district is the box on its card
// (zone/city/district.ts), height included, so two above each other are told apart; between its dressed streets the ground that is its own
// (zone/city/territory.ts), and in the open air that of the nearest ground.
import type { Vec } from '../../core/hook';
import { CARDS, type Card } from '../city/district';
import { named } from '../city/territory';
import type { Part } from '../open';
import { toldAt } from '../stories/inside';

/** s between two looks */
const EVERY = 0.3;
/** the district at that spot, by the one rule there is for it */
export const districtAt = (p: Vec, was: Card | null, cards: readonly Card[] = CARDS): Card | null => named(p, was?.id ?? null, cards);

export default {
  id: 'districts', places: ['city'],
  begin({ game, mmo }) {
    let is: Card | null = null, next: Card | null = null, wait = 0, last: typeof mmo.area = null;
    const looks = (): void => {
      const now = districtAt(toldAt() ?? game.hero.pos, is) ?? is; if (now === is) { next = null; return; }
      /* (whoever only cuts a corner of the neighbour's keeps the name: it has to hold for two looks) */ if (is && now !== next) { next = now; return; } next = null;
      const whole = now?.partOf ?? now?.id, was = is?.partOf ?? is?.id; is = now; if (whole === was) return;
      // (his finds are counted there already when that district had something near him before he crossed over: explore.ts says it once, and an empty list over it stayed for good. A part that has finds of its own, as the Letter Walk, comes before the whole)
      mmo.area = now ? mmo.areas.find((a) => a.id === now.id) ?? mmo.areas.find((a) => a.id === whole) ?? { id: whole!, name: now.name, found: [] } : null; last = mmo.area;
    };
    looks(); // (at once: the first name he reads is that of the district he comes up in, not the city's)
    /** (a neighbour that counts its finds in the moment when nothing stands there puts its own name on the map, and it stayed) */ const own = (id: string): boolean => { const whole = is?.partOf ?? is?.id; return id === whole || (CARDS.find((c) => c.id === id)?.partOf ?? id) === whole; };
    const stays = (): void => { if (mmo.area && own(mmo.area.id)) last = mmo.area; else if (last && is) mmo.area = last; };
    return {
      // (the district's own parts end with it and take the name along: on the way between two it stays)
      tick(dt) { stays(); if ((wait -= dt) > 0) return; wait = EVERY; looks(); },
      /* (and before the picture: a part that ended after this one's tick left the round map without a name for one picture) */ draw: stays,
      end() { mmo.area = null; },
    };
  },
} satisfies Part;
