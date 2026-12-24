// What Rope Street looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and beside it the stair's homes, what people have on its terraces, and the loads on the ropes.
import type { Solid } from '../../core/place';
import { LANDING, openLanding } from '../../look/catalogue/landing';
import { openWestMarket } from '../../look/catalogue/west-market';
import { Green } from '../../look/green/green';
import { behind } from '../../look/towers/behind';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { block, LEFT, LOADS, QUARTER } from './plan';
import { edge } from './shapes';
import towers from './towers.bin?url';
import list from './towers.json';
import { LEVELS, on } from './where';
import { zone } from './zone';

/** the city's hour (src/zone/city/open.ts) */ const CLOCK = 18.64, street = lookOf(card.id, QUARTER, edge, zone);
export const load = async (asked: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [q, landing, market, homes] = await Promise.all([street(asked), openLanding(), openWestMarket(), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]), g = new Green(), loads = new Green(), stood: Solid[] = [];
  for (const [name, level, a, b, turn] of LEFT) { const [x, z] = on(a, b); g.at([x, LEVELS[level] + .01, z], turn, () => landing.put(g, name)); stood.push(block(LANDING[name].size, level, a, b, turn)); }
  for (const [name, x, y, z, turn] of LOADS) loads.at([x, y, z], turn, () => market.put(loads, name));
  return { ...q, things: [...q.things ?? [], landing.mesh(g), market.mesh(loads), ...homes], ground: { solids: [...q.ground!.solids!, ...stood] } };
};
