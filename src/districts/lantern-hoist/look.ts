// What the bridge and the hoist look like: what stands still out of the worker, the cage that goes (ride.ts), and the lanterns that rise when he has lit the first (sky-lanterns.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { lift } from './ride';
import { edge } from './shapes';
import { SKY, SkyLanterns } from './sky-lanterns';
import { zone } from './zone';

const stands = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> { const made = await stands(o), { movers, begin } = lift(), sky = (SKY.is = new SkyLanterns(o.phone)); return {
  ...made, look: { ...made.look!, movers }, things: [...(made.things ?? []), sky.mesh], draw: (dt, eye) => { made.draw?.(dt, eye); sky.draw(); }, end: () => { made.end?.(); sky.end(); },
  begin: (game) => { const cage = begin(game), air = sky.begin(game); return { ...cage, tick: (dt) => { cage.tick?.(dt); air.tick?.(dt); }, stop: () => { cage.stop?.(); air.stop?.(); } }; },
}; }
