// What the street of shut stalls looks like: what is drawn of it is in shapes.ts; here stand the railing and the things out of the catalogues.
import { LANE_PROPS, openLane } from '../../look/catalogue/lane';
import { openWestMarket } from '../../look/catalogue/west-market';
import { Green } from '../../look/green/green';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { BENCHES, LANES, PLAN, Y } from './plan';
import { edge } from './shapes';
import { stood } from './things';
import { Wheel, rings } from './wheel';
import { each } from '../../core/breath';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ground, ...drawn }, rail, lane, market] = await Promise.all([shapesOf(card.id, { phone }), edge.railing(), openLane(), openWestMarket()]), a = new Green(), b = new Green(); const wheel = await Wheel.making();
  await each(LANES, ([name, x, z, turn]) => { a.at([x, Y + .012, z], turn, () => lane.put(a, name as keyof typeof LANE_PROPS)); }); for (const [x, z, turn] of BENCHES) b.at([x, Y + .012, z], turn, () => market.put(b, 'market-bench'));
  return { ...drawn, look: { ...drawn.look, movers: wheel.movers }, begin: (game) => rings(game, wheel), things: [...streetThings(PLAN, prints), ...rail.things, lane.mesh(a), market.mesh(b)], zone, ground: { solids: [...ground.solids, ...stood()] }, draw: (dt, eye) => { rail.draw(eye); wheel.puts(dt); } };
};
