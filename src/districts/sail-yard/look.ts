// What the sailmakers' yard looks like: out of its plan (../quarter.ts, ../quarter-look.ts), the sails on their masts, and the one that goes up when he turns the winch (make.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { Hoist, sails } from './make';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { zone } from './zone';

const yard = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const made = await yard(o), hoist = new Hoist();
  return {
    ...made, ...(made.look && { look: { ...made.look, movers: [...made.look.movers ?? [], ...sails(() => hoist.seen)] } }),
    shows(name, how) { if (name !== 'sail-yard.winch') return false; hoist.to = how === 'on' ? 1 : 0; return true; },
    begin: () => ({ draw(dt: number) { hoist.tick(dt); }, stop() { hoist.to = hoist.up = 0; } }),
  };
}
