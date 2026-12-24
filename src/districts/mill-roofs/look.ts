// The Mill Roofs as the city calls them when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts; here are the benches, the film and the hoist.
import { openWestMarket } from '../../look/catalogue/west-market';
import { Green } from '../../look/green/green';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { film } from './film';
import { hoist } from './hoist';
import { BENCHES, SEATS, benchAt } from './plan';
import { PLAN } from './shapes';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ...drawn }, market] = await Promise.all([shapesOf(card.id, { phone }), openWestMarket()]), g = new Green(), runs = typeof document === 'undefined' ? null : film(), lift = hoist();
  for (const [x, z] of BENCHES) g.at(benchAt([x, z], .012), SEATS.turn + 180, () => market.put(g, 'market-bench'));
  return { ...drawn, things: [...streetThings(PLAN, prints), market.mesh(g), ...(runs ? [runs.mesh] : [])], zone, shows: (name) => lift.shows(name), begin: (game) => lift.begin(game), draw: (dt) => { runs?.draw(dt); } };
};
