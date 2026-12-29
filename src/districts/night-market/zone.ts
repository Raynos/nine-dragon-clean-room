// What there is to do in the market as it lies in the city: what the free place has too (src/night/ground.ts), its table moved to where the hall lies, and
// the work that hangs at the bills on the southern pillar. Its contracts are errands of a market, and three gangs once they are there (camps.ts).
import { GROUND } from '../../night/ground';
import { LIES } from '../../kit/wreck-hall';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { CAMPS, come, JOBS, people } from './camps';
import { card } from './card';

const by = (name: string) => card.spots[name]!.at;
const errands = each<Job>('night-market', 'contract', {
  // from under the great ice sign through the crowd and the lane between the shops
  'night-market.ice': (id) => workOf(id, 'Before it melts', 'Fetch ice from under the ice sign', { kind: 'bring', take: { at: by('ice'), word: 'Take the ice' }, give: { at: by('goldfish'), word: 'Tip it in' }, to: 'Bring it to the goldfish before it melts', secs: 20 }),
  'night-market.scale': (id) => workOf(id, 'A light pound', 'Find the stall with the false scale', { kind: 'find', at: ['scale-fish', 'scale-fruit', 'scale-greens', 'scale-east'].map(by), word: 'Check the scale', no: 'This one weighs true' }),
});
const peace: Ground = {
  ...GROUND, spots: card.spots, jobs: errands, board: by('bills'),
  // The rail on the deck still reveals the six things in the hall.
  finds: { ...GROUND.finds!, views: GROUND.finds!.views.map(v => v.id === 'rail' ? { ...v, showsFrom: { x: 8.7, y: 226.05, z: 83.7 } } : v) },
  tables: GROUND.tables!.map((t) => ({ ...t, spot: { ...t.spot, at: { x: t.spot.at.x + LIES.x, y: t.spot.at.y + LIES.y, z: t.spot.at.z + LIES.z } } })),
};
/** as it is for whoever comes now */
export const zoneNow = (): Ground => (come() ? { ...peace, camps: CAMPS, jobs: [...errands, ...JOBS], people } : peace);
