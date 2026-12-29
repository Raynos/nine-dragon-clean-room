// What the lunch line looks like: what stands still out of the worker, and the rope with its tins, the wheel and its water (moving.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { onTheLine } from '../kitchen-line/empty-stop-clock';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { movers } from './moving';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { LINE } from './where';
import { zone } from './zone';

const stands = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const made = await stands(o);
  let pull: (() => number) | undefined;
  return {
    ...made,
    look: { ...made.look!, movers: [...made.look?.movers ?? [], ...movers(() => pull?.() ?? 0)] },
    begin({hero}) {
      const wind = pull = () => onTheLine(hero, LINE.x);
      return { stop() { if (pull === wind) pull = undefined; } };
    },
  };
}
