import { bag, latest, times, type Part } from '../saves';

/** when each camp was last beaten, and each rare last taken, by the city's clock */
export interface Camps { beaten: Record<string, number>; rares: Record<string, number> }
const part: Part<Camps> = {
  id: 'camps', of: 'city',
  fresh: () => ({ beaten: {}, rares: {} }),
  read: (raw) => { const o = bag(raw); return { beaten: times(o.beaten), rares: times(o.rares) }; },
  merge: (a, b) => ({ beaten: latest(a.beaten, b.beaten), rares: latest(a.rares, b.rares) }),
};
export default part;
