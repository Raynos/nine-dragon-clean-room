// What the bank at the wall stair looks like: what is drawn of it is in shapes.ts; here stand the things out of the catalogues, and the backs of the houses behind the corner.
import type { Solid } from '../../core/place';
import { BACKS as BACK_PROPS, openBacks } from '../../look/catalogue/backs';
import { DROWNED_MARKET, openDrownedMarket } from '../../look/catalogue/drowned-market';
import { LANE_PROPS, openLane } from '../../look/catalogue/lane';
import { openQuay, QUAY } from '../../look/catalogue/quay';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { BACKS, GOODS, HOUSE, NETS, NOOK, Y } from './plan';
import { zone } from './zone';

/** along the wall, three storeys of them: which, by storey and place */
const ROWS = [['back-brick', 'back-sheets'], ['back-windows', 'back-brick'], ['back-concrete', 'back-windows']] as const;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints: _, ground, ...drawn }, market, lane, quay, backs] = await Promise.all([shapesOf(card.id, { phone }), openDrownedMarket(), openLane(), openQuay(), openBacks()]), a = new Green(), b = new Green(), c = new Green(), d = new Green(), stood: Solid[] = [];
  const stands = (size: readonly number[], x: number, z: number, turn: number, up = 0): void => { const t = turn * Math.PI / 360; stood.push({ tone: 'wall', x, y: Y + up + size[1]! / 2, z, hx: size[0]! * .45, hy: size[1]! / 2, hz: size[2]! * .45, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }); };
  for (const [name, x, z, turn, up = 0] of GOODS) { a.at([x, Y + .012 + up, z], turn, () => market.put(a, name)); stands(DROWNED_MARKET[name].size, x, z, turn, up); }
  for (const [name, x, z, turn] of [...HOUSE, ...NOOK]) { b.at([x, Y + .012, z], turn, () => lane.put(b, name)); stands(LANE_PROPS[name].size, x, z, turn); }
  for (const [name, x, z, turn] of NETS) { c.at([x, Y + .012, z], turn, () => quay.put(c, name)); stands(QUAY[name].size, x, z, turn); }
  ROWS.forEach((row, i) => row.forEach((name, k) => d.at([BACKS.x0 + 2.05 + k * 4.05, Y + i * BACK_PROPS[name].size[1]!, BACKS.z + .3], 180, () => backs.put(d, name))));
  return { ...drawn, things: [market.mesh(a), lane.mesh(b), quay.mesh(c), backs.mesh(d)], zone, ground: { solids: [...ground.solids, ...stood] } };
};
