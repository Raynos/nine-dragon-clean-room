// What the boat builders' bank looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and what burns in the yard (fire.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { Fire } from './fire';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { zone } from './zone';

const yards = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const made = await yards(o), fire = new Fire(), flares = fire.lamps(), first = made.lamps?.length ?? 0;
  return { ...made, lamps: [...made.lamps ?? [], ...flares.map(({ live: _, ...l }) => l)], things: [...made.things ?? [], ...fire.meshes], draw: (dt, eye) => { made.draw?.(dt, eye); fire.draw(dt); },
    burns: (tint) => { flares.forEach(({ colour: [r, g, b], power, live }, i) => { const k = power * live(); tint(first + i, r * k, g * k, b * k); }); }, end: () => { made.end?.(); fire.end(); } };
}
