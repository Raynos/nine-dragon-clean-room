// What the high bridge looks like: what is drawn of it is in shapes.ts; here stand the things out of the catalogues, the clinic's in the west and the garden's in the east.
import type { Solid } from '../../core/place';
import { GARDEN, openGarden } from '../../look/catalogue/garden';
import { openWhiteWards, WHITE_WARDS } from '../../look/catalogue/white-wards';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { on, TURN } from './plan';
import { zone } from './zone';

/** s, a, and the way it looks (degrees; 0 to the south) */
const CLINIC = [['wheelchair', 30.7, -4.25, 180], ['drip-stand', 31.4, -4.5, 180], ['wheelchair', 58, 4.35, 0], ['laundry-bin', 9.2, 2.35, 90], ['folded-sheets', 57.7, -4.4, 0]] as const;
const HOUSE = [['bird-stand', 65.8, -4.35, 200], ['tea-table', 61.7, 4.35, 0], ['twig-broom', 91.6, 2.5, 0], ['peony-pot', 70.2, 2.4, 0], ['peony-pot', 70.2, -2.4, 0], ['clippings-basket', 85.2, 2.35, 30]] as const;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints: _, ground, ...drawn }, clinic, house] = await Promise.all([shapesOf(card.id, { phone }), openWhiteWards(), openGarden()]), a = new Green(), b = new Green(), stood: Solid[] = [];
  const stands = (size: readonly number[], s: number, x: number, turn: number): void => { const [px, py, pz] = on(s, x), t = (TURN + turn) * Math.PI / 360; stood.push({ tone: 'wall', x: px, y: py + size[1]! / 2, z: pz, hx: size[0]! * .42, hy: size[1]! / 2, hz: size[2]! * .42, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }); };
  for (const [name, s, x, turn] of CLINIC) { a.at(on(s, x), TURN + turn, () => clinic.put(a, name)); stands(WHITE_WARDS[name].size, s, x, turn); }
  for (const [name, s, x, turn] of HOUSE) { b.at(on(s, x), TURN + turn, () => house.put(b, name)); stands(GARDEN[name].size, s, x, turn); }
  return { ...drawn, things: [clinic.mesh(a), house.mesh(b)], zone, ground: { solids: [...ground.solids, ...stood] } };
};
