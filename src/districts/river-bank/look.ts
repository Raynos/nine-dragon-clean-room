// What the river's bank looks like: what is drawn of it is in shapes.ts; here stand the things out of the catalogues.
import type { Solid } from '../../core/place';
import { LANE_PROPS, openLane } from '../../look/catalogue/lane';
import { openQuay, QUAY } from '../../look/catalogue/quay';
import { openRiverside, RIVERSIDE } from '../../look/catalogue/riverside';
import { DROWNED_MARKET, openDrownedMarket } from '../../look/catalogue/drowned-market';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { fall } from './fall';
import { LANES, QUAYS, RIVERS, SEATS, Y } from './plan';
import { Rafts, fishers } from './rafts';
import { FIRES, ashore, toWater } from '../riverside/fishers';
import { DEG, MARKET, TABLE } from './landing';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints: _, ground, ...drawn }, river, lane, quay, market] = await Promise.all([shapesOf(card.id, { phone }), openRiverside(), openLane(), openQuay(), openDrownedMarket()]), a = new Green(), b = new Green(), c = new Green(), d = new Green(), stood: Solid[] = [];
  const stands = (size: readonly number[], x: number, z: number, turn: number): void => { const t = turn * Math.PI / 360; stood.push({ tone: 'wall', x, y: Y + size[1]! / 2, z, hx: size[0]! * .45, hy: size[1]! / 2, hz: size[2]! * .45, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }); };
  for (const [name, x, z, turn] of RIVERS) { a.at([x, Y + .012, z], turn, () => river.put(a, name)); stands(RIVERSIDE[name].size, x, z, turn); }
  for (const [name, x, z, turn] of [...LANES, ...SEATS.slice(0, 2).map(([sx, sz], i) => ['freight-crate', sx, sz, 20 + i * 50] as const)]) { b.at([x, Y + .012, z], turn, () => lane.put(b, name)); stands(LANE_PROPS[name].size, x, z, turn); }
  for (const [name, x, z, turn] of QUAYS) { c.at([x, Y + .012, z], turn, () => quay.put(c, name)); stands(QUAY[name].size, x, z, turn); }
  for (const [name, z, inland, turn] of MARKET) { const p = ashore(z, inland), t = toWater(z) * DEG + turn; d.at([p.x, Y + .05, p.z], t, () => market.put(d, name)); stands(DROWNED_MARKET[name].size, p.x, p.z, t); }
  { const p = ashore(...TABLE); d.at([p.x, Y + .9, p.z], toWater(TABLE[0]) * DEG, () => market.put(d, 'ice-fish')); }
  // the night fishers on the water before it, with a fire each
  const rafts = new Rafts(), first = drawn.lamps?.length ?? 0;
  return { ...drawn, look: { ...drawn.look, movers: rafts.movers }, lamps: [...drawn.lamps ?? [], ...FIRES.map((f) => ({ ...f, at: [f.at[0], f.at[1], f.at[2]] as const, kind: 'lamp' as const }))], carries(hands) { rafts.carries(hands, first); }, draw(dt) { rafts.puts(dt); }, end() { rafts.gone(); },
    things: [river.mesh(a), lane.mesh(b), quay.mesh(c), market.mesh(d), ...rafts.meshes], zone, ground: { solids: [...ground.solids, ...stood] }, begin(game) { const a1 = fall(game), a2 = fishers(game, rafts); return { draw(dt) { a1.draw?.(dt); a2.draw?.(dt); }, stop() { a1.stop?.(); a2.stop?.(); } }; } };
};
