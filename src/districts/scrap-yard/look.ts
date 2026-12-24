// What the scrap yard looks like: what stands still out of the worker, and the crane with its claw and the press (claw.ts).
import { lookOf } from '../quarter-look';
import { card } from './card';
import { Claw } from './claw';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { zone } from './zone';

const all = lookOf(card.id, QUARTER, edge, zone);
export const load: typeof all = async (o) => { const l = await all(o); if (typeof document === 'undefined') return l; const claw = new Claw(o?.phone ?? false); return { ...l, things: [...l.things ?? [], claw.group], draw(dt, eye) { l.draw?.(dt, eye); claw.draw(dt); }, end() { l.end?.(); claw.end(); } }; };
