// How the New Tower's foot looks (src/zone/city/district.ts): fetched when he is within 90 m of it.
import { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { card } from './card';
import { bays, bridge, front, gate, leaves, solids } from './foot';

/** the mission that opens the gate: the card says which */
const OPENS = card.ways?.find((w) => w.until)?.until;
/** The gate is shut from the start of the game, and folded back once that mission is done */
export const load = async ({ done }: Partial<Asked> = {}): Promise<Looks> => {
  const s = new Shape(), wet = new Shape(), shut = !(OPENS && done?.(OPENS)); bridge(s, wet, shut); gate(s, wet); leaves(s, shut); bays(s); front(s);
  // (with an `end` it is built anew at each coming, so the leaves are never the ones of before the mission)
  return { look: { shapes: { 'new-tower': s }, wet }, lamps: s.lamps, solids: [], ground: { solids: solids(shut) }, end: () => {} };
};
