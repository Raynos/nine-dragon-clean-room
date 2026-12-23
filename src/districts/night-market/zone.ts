// What there is to do in the market as it lies in the city: what the free place has too (src/night/ground.ts), its table moved to where the hall lies, and
// the work that hangs at the bills on the southern pillar. Nobody fights here: its contracts are errands of a market.
import { GROUND } from '../../night/ground';
import { LIES } from '../../kit/wreck-hall';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';

const by = (name: string) => card.spots[name]!.at;
const jobs = each<Job>('night-market', 'contract', {
  // from under the great ice sign through the crowd and the lane between the shops
  'night-market.ice': (id) => workOf(id, 'Before it melts', 'Fetch ice from under the ice sign', { kind: 'bring', take: { at: by('ice'), word: 'Take the ice' }, give: { at: by('goldfish'), word: 'Tip it in' }, to: 'Bring it to the goldfish before it melts', secs: 20 }),
  'night-market.scale': (id) => workOf(id, 'A light pound', 'Find the stall with the false scale', { kind: 'find', at: ['scale-fish', 'scale-fruit', 'scale-greens', 'scale-east'].map(by), word: 'Check the scale', no: 'This one weighs true' }),
});
export const zone: Ground = {
  ...GROUND, spots: card.spots, jobs, board: by('bills'),
  tables: GROUND.tables!.map((t) => ({ ...t, spot: { ...t.spot, at: { x: t.spot.at.x + LIES.x, y: t.spot.at.y + LIES.y, z: t.spot.at.z + LIES.z } } })),
};
