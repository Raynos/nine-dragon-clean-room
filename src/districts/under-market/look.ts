// What the market's underside looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and with it what moves on the ropes (rope.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { moving } from './rope';
import { edge } from './shapes';
import { zone } from './zone';

const still = lookOf(card.id, QUARTER, edge, zone);
export const load = async (asked: Pick<Asked, 'phone'>): Promise<Looks> => { const all = await still(asked), runs = moving(); return { ...all, things: [...all.things ?? [], runs.group], draw(dt, eye) { all.draw?.(dt, eye); runs.draw(dt); }, end() { all.end?.(); runs.end(); } }; };
