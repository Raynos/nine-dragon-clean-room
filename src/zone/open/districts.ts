// The name of the district he stands in, for the round map, the big one and the large name on entering. A district is the box on its card
// (zone/city/district.ts), height included, so two above each other are told apart. On the ways between them the city's own name stands.
import type { Vec } from '../../core/hook';
import { away, CARDS, type Box, type Card } from '../city/district';
import type { Part } from '../open';

/** m he may be out of a box and still be there, so that no name flickers at an edge; and s between two looks */
const KEEPS = 3, EVERY = 0.3;
const size = ({ min, max }: Box): number => (max.x - min.x) * (max.y - min.y) * (max.z - min.z);
/** the district at that spot: the smallest box he is in, else the one he was in a moment ago while he is still beside it */
export function districtAt(p: Vec, was: Card | null, cards: readonly Card[] = CARDS): Card | null {
  const here = cards.filter((c) => away(p, c.box) === 0).sort((a, b) => size(a.box) - size(b.box))[0] ?? null;
  return here ?? (was && away(p, was.box) <= KEEPS ? was : null);
}

export default {
  id: 'districts', places: ['city'],
  begin({ game, mmo }) {
    let is: Card | null = null, wait = 0;
    const looks = (): void => {
      const now = districtAt(game.hero.pos, is); if (now === is) return;
      const whole = now?.partOf ?? now?.id, was = is?.partOf ?? is?.id; is = now; if (whole === was) return;
      mmo.area = now ? { id: now.partOf ?? now.id, name: now.name, found: [] } : null;
    };
    looks(); // (at once: the first name he reads is that of the district he comes up in, not the city's)
    return {
      tick(dt) { if ((wait -= dt) > 0) return; wait = EVERY; looks(); },
      end() { mmo.area = null; },
    };
  },
} satisfies Part;
