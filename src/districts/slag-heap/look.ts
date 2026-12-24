// What the slag heap looks like: what stands still out of the worker, and the ladle, what it pours, the sparks and the smoke (pour.ts).
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { Pour } from './pour';
import { edge } from './shapes';
import { zone } from './zone';

const all = lookOf(card.id, QUARTER, edge, zone);
export const load: typeof all = async (o) => {
  const l = await all(o); if (typeof document === 'undefined') return l; const pour = new Pour(o?.phone ?? false);
  return { ...l, things: [...l.things ?? [], pour.group], draw(dt, eye) { l.draw?.(dt, eye); pour.draw(dt); }, burns(tint) { const k = 260 * pour.light; tint(0, k, k * .42, k * .13); }, end() { l.end?.(); pour.end(); } };
};
