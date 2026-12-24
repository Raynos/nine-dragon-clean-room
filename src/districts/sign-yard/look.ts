// What the sign menders' yard looks like: out of its plan (../quarter.ts, ../quarter-look.ts), what burns there out of neon.ts, and the phoenix's light, which can leave its glass (phoenix-light.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { LIGHT, PhoenixLight } from './phoenix-light';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { zone } from './zone';

const stands = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> { const made = await stands(o), light = (LIGHT.is = new PhoenixLight()); return {
  ...made, things: [...(made.things ?? []), light.mesh], draw: (dt, eye) => { made.draw?.(dt, eye); light.draw(); }, end: () => { made.end?.(); light.end(); }, begin: (game) => light.begin(game),
}; }
