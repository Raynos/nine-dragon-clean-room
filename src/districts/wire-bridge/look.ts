// What the wire bridge looks like: shapes.ts, a bench on its balcony, and the bulbs overhead that wait for a fuse (bulbs.ts).
import type { Solid } from '../../core/place';
import { openStation, STATION } from '../../look/catalogue/station';
import { Green } from '../../look/green/green';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { turned } from '../station-road/plan';
import { Bulbs, BULBS } from './bulbs';
import { card } from './card';
import { BENCH } from './plan';
import { PLAN } from './shapes';
import { on, TURN } from './where';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ground, ...drawn }, station] = await Promise.all([shapesOf(card.id, { phone }), openStation()]), g = new Green(), at = on(BENCH.s, BENCH.a), [w, h, d] = STATION['stone-bench'].size;
  g.at(at, TURN, () => station.put(g, 'stone-bench')); const bench: Solid = { x: at[0], y: at[1] + h! / 2, z: at[2], hx: w! / 2 * .92, hy: h! / 2, hz: d! / 2 * .92, rot: turned(TURN), tone: 'wall' };
  const bulbs = (BULBS.is = new Bulbs(phone)); return { ...drawn, things: [...streetThings(PLAN, prints), station.mesh(g), bulbs.mesh], zone, ground: { solids: [...ground.solids, bench] }, draw: () => { bulbs.draw(); }, begin: (game) => bulbs.begin(game), end: () => { bulbs.end(); } };
};
