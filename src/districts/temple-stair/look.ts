// What the western stair and its bridge look like: shapes.ts, two benches, and the homes beside the flights.
import type { Solid } from '../../core/place';
import { openStation, STATION } from '../../look/catalogue/station';
import { Green } from '../../look/green/green';
import { streetThings } from '../../look/street/look';
import { behind } from '../../look/towers/behind';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { turned } from '../station-road/plan';
import { card } from './card';
import { BENCHES } from './plan';
import { PLAN } from './shapes';
import towers from './towers.bin?url';
import list from './towers.json';
import { zone } from './zone';

/** the city's hour (src/zone/city/open.ts) */ const CLOCK = 18.64;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ground, ...drawn }, station, homes] = await Promise.all([shapesOf(card.id, { phone }), openStation(), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]), g = new Green(), stood: Solid[] = [];
  for (const [x, y, z, turn] of BENCHES) { const [w, h, d] = STATION['stone-bench'].size; g.at([x, y, z], turn, () => station.put(g, 'stone-bench')); stood.push({ x, y: y + h! / 2, z, hx: w! / 2 * .92, hy: h! / 2, hz: d! / 2 * .92, rot: turned(turn), tone: 'wall' }); }
  return { ...drawn, things: [...streetThings(PLAN, prints), station.mesh(g), ...homes], zone, ground: { solids: [...ground.solids, ...stood] } };
};
