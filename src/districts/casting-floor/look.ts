// What the casting floor looks like: what stands still out of the worker, and the iron that runs (flow.ts).
import { lookOf } from '../quarter-look';
import { card } from './card';
import { Flow } from './flow';
import { QUARTER } from './plan';
import { LIGHT } from './sand';
import { edge } from './shapes';
import { zone } from './zone';

const all = lookOf(card.id, QUARTER, edge, zone);
export const load: typeof all = async (o) => {
  const l = await all(o); if (typeof document === 'undefined') return l; const flow = new Flow(o?.phone ?? false);
  // (the first two lamps of the list lie over the bed and over the wheel)
  return { ...l, things: [...l.things ?? [], flow.group], draw(dt, eye) { l.draw?.(dt, eye); flow.draw(dt); }, burns(tint) { for (const i of [0, 1] as const) { const k = LIGHT * flow.light[i]; tint(i, k, k * .4, k * .12); } }, end() { l.end?.(); flow.end(); } };
};
