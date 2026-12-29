// Each household keeps its own chalk scores. Leaving in mid-round costs
// nothing. Neither a partner nor a fight in progress belongs in the save.
import { bag, type Part } from '../saves';

export interface Scores {
  wins: number;
  losses: number;
  /** Best winning times, in tenths of a second, separately for each set of rules. */
  best?: number;
  clean?: number;
}
export interface Sparring { rooms: Record<string, Scores> }
const natural = (v: unknown): number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0 ? v : 0;

const part: Part<Sparring> = {
  id: 'sparring', of: 'mine', fresh: () => ({ rooms: {} }),
  read(raw) {
    const rooms: Sparring['rooms'] = {};
    for (const [id, row] of Object.entries(bag(bag(raw).rooms))) {
      if (!/^[a-z][a-z0-9-]*-[a-z0-9-]+$/.test(id)) continue;
      const data = bag(row), wins = natural(data.wins), losses = natural(data.losses);
      if (!wins && !losses) continue;
      const best = natural(data.best), clean = natural(data.clean);
      rooms[id] = { wins, losses, ...(wins && best ? { best } : {}), ...(wins && clean ? { clean } : {}) };
    }
    return { rooms };
  },
};
export default part;
