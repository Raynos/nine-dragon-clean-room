// How the New Tower's foot looks (src/zone/city/district.ts): fetched when he is within 90 m of it.
import { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { bays, bridge, front, gate, leaves, solids } from './foot';

/** The gate is shut from the start of the game, and folded back once mission 18 is done (card.ts, `until`) */
export const load = async ({ done }: Partial<Asked> = {}): Promise<Looks> => {
  const s = new Shape(), wet = new Shape(), shut = !done?.('m18'); bridge(s, wet); gate(s, wet); leaves(s, shut); bays(s); front(s);
  // (with an `end` it is built anew at each coming, so the leaves are never the ones of before the mission)
  return { look: { shapes: { 'new-tower': s }, wet }, lamps: s.lamps, solids: [], ground: { solids: solids(shut) }, end: () => {} };
};
