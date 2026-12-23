// What the way down to Hum Street looks like: the railing over the drop goes on from the street before it, two benches, and the homes beside the stair. Road and stair are in shapes.ts.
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
import { BENCHES, EDGES, on, PLAN } from './plan';
import towers from './towers.bin?url';
import list from './towers.json';
import { zone } from './zone';

/** the city's hour (src/zone/city/open.ts) */ const CLOCK = 18.64;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ground, ...drawn }, rail, station, homes] = await Promise.all([shapesOf(card.id, { phone }), EDGES.railing(), openStation(), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]), g = new Green(), stood: Solid[] = [];
  for (const { along, across } of BENCHES) { const { at, turn } = on(along, across, HAND), [w, h, d] = STATION['stone-bench'].size; g.at(at, turn, () => station.put(g, 'stone-bench')); stood.push({ x: at[0], y: at[1] + h! / 2, z: at[2], hx: w! / 2 * .92, hy: h! / 2, hz: d! / 2 * .92, rot: turned(turn), tone: 'wall' }); }
  return { ...drawn, things: [...streetThings(PLAN, prints), ...rail.things, station.mesh(g), ...homes], zone, ground: { solids: [...ground.solids, ...stood] }, draw: (_, eye) => rail.draw(eye) };
};
