// Whoever lives where he climbs through has something to say about it: a district with a heard.ts gives it (src/districts/<id>/heard.ts, `heard`), asked once a tick with where he
// is. Captions only, and never in a fight.
import type { Vec } from '../../core/hook';
import type { Part } from '../open';

/** `day`: the city's, so that not every evening begins with the same words. Gives a line the moment it is said */
export type Heard = (day: number) => (at: Vec, dt: number) => string | null;
const files = import.meta.glob<Heard>('../../districts/*/heard.ts', { import: 'heard' });
export default {
  id: 'over-beds',
  async begin({ place, game, mmo, clock }) {
    const get = files[`../../districts/${place}/heard.ts`]; if (!get) return; const says = (await get())(clock.day());
    return { tick(dt) { const text = says(game.hero.pos, dt); if (text && !game.fight.fighting) mmo.note({ type: 'say', text: `“${text}”` }); } };
  },
} satisfies Part;
