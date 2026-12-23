// What the street north of Station Road looks like: the railing goes on, benches on the terrace, and the houses over it. Street and stair are in shapes.ts.
import type { Solid } from '../../core/place';
import { openStation, STATION } from '../../look/catalogue/station';
import { Green } from '../../look/green/green';
import { streetThings } from '../../look/street/look';
import { behind } from '../../look/towers/behind';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { HAND } from '../station-road/along';
import { turned } from '../station-road/plan';
import { card } from './card';
import { BENCHES, BIN, EDGES, PLAN, Y } from './plan';
import towers from './towers.bin?url';
import list from './towers.json';
import { zone } from './zone';

/** the city's hour (src/zone/city/open.ts) */ const CLOCK = 18.64, UP = Y + HAND;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ground, ...drawn }, rail, station, homes] = await Promise.all([shapesOf(card.id, { phone }), EDGES.railing(), openStation(), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]), g = new Green(), stood: Solid[] = [];
  for (const [name, x, z, turn] of [...BENCHES.map(([x, z, t]) => ['stone-bench', x, z, t] as const), ['litter-bin', ...BIN] as const]) { const [w, h, d] = STATION[name].size; g.at([x, UP, z], turn, () => station.put(g, name)); stood.push({ x, y: UP + h! / 2, z, hx: w! / 2 * .92, hy: h! / 2, hz: d! / 2 * .92, rot: turned(turn), tone: 'wall' }); }
  return { ...drawn, things: [...streetThings(PLAN, prints), ...rail.things, station.mesh(g), ...homes], zone, ground: { solids: [...ground.solids, ...stood] }, draw: (_, eye) => rail.draw(eye) };
};
