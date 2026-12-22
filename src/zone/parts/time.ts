import { bag, num, type Part } from '../saves';

/** seconds since this city began. It only goes forward, and every hero in it has the same */
export interface Time { t: number; /** which rare is where, on which day */ seed: number }
const part: Part<Time> = {
  id: 'time', of: 'city',
  fresh: () => ({ t: 0, seed: Math.floor(Math.random() * 2 ** 31) }),
  read: (raw) => { const o = bag(raw); return { t: num(o.t, 0, 1e10, 0), seed: Math.floor(num(o.seed, 0, 2 ** 31, 1)) }; },
  // (b is what lies there already, so its dice are the city's)
  merge: (a, b) => ({ t: Math.max(a.t, b.t), seed: b.seed }),
};
export default part;
