import type { Fit } from '../../game/items';
import { bag, strings, type Part } from '../saves';

export const MAGAZINE = 4;
export const FITS: readonly Fit[] = ['arc', 'guard', 'runner'];
/** What the smith showed, what he sold and which fitting is fastened.
 * The same four sockets go with the hero, even when he changes district. */
export interface Harness {
  lesson: boolean;
  owned: Fit[];
  active?: Fit;
  trim?: Fit;
  rounds: number;
}
const part: Part<Harness> = {
  id: 'bow', of: 'hero',
  fresh: () => ({ lesson: false, owned: [], rounds: MAGAZINE }),
  read(raw) {
    const o = bag(raw), lesson = o.lesson === true;
    const names = strings(o.owned), owned = FITS.filter(id => names.includes(id) && (id !== 'arc' || lesson));
    const active = owned.find(id => id === o.active), trim = owned.find(id => id === o.trim);
    const rounds = typeof o.rounds === 'number' && Number.isInteger(o.rounds) ? Math.min(MAGAZINE, Math.max(0, o.rounds)) : MAGAZINE;
    return { lesson, owned, ...(active && { active }), ...(trim && { trim }), rounds };
  },
};
export default part;
