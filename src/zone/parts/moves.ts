import { bag, strings, type Part } from '../saves';

/** What bosses have taught him, and how he uses it. He takes it with him into anybody's city. What a name means, and whether
 *  this build knows it, src/moves/school.ts says: here an unknown one is kept, for the build that does */
export interface MovesSave {
  /** lessons, second forms and finishers, by name, in the order he learned them */
  learned: string[];
  /** for each lesson he does in its second form: which */
  worn: Record<string, string>;
  /** whose button has been shown to him once. It never is again */
  shown: string[];
}
const part: Part<MovesSave> = {
  id: 'moves', of: 'hero',
  fresh: () => ({ learned: [], worn: {}, shown: [] }),
  read: (raw) => {
    const o = bag(raw), learned = strings(o.learned);
    return { learned, worn: Object.fromEntries(Object.entries(bag(o.worn)).filter((e): e is [string, string] => typeof e[1] === 'string' && learned.includes(e[1]))), shown: strings(o.shown) };
  },
};
export default part;
