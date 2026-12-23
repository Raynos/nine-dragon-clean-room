// What the corner and the bridge at the south end of Station Road look like: the street's railing goes on, and benches look out to sea. What is drawn of the
// street itself is in shapes.ts.
import type { Solid } from '../../core/place';
import { openStation, STATION } from '../../look/catalogue/station';
import { Green } from '../../look/green/green';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { bridge, EDGES, PLAN, STANDS } from './plan';
import { zone } from './zone';

const turned = (deg: number): Solid['rot'] => { const t = deg * Math.PI / 360; return { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }; };
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ground, ...drawn }, rails, station] = await Promise.all([shapesOf(card.id, { phone }), Promise.all(Object.values(EDGES).map((e) => e.railing())), openStation()]), g = new Green(), stood: Solid[] = [];
  // (+ is the south: `turn` looks to the north, so all of it is turned round, to the sea)
  for (const q of STANDS) { const { at, turn } = bridge.on(q.along, q.across), [w, h, d] = STATION[q.name].size; g.at(at, turn + 180, () => station.put(g, q.name)); stood.push({ x: at[0], y: at[1] + h! / 2, z: at[2], hx: w! / 2 * .92, hy: h! / 2, hz: d! / 2 * .92, rot: turned(turn + 180), tone: 'wall' }); }
  return { ...drawn, things: [...streetThings(PLAN, prints), ...rails.flatMap((r) => r.things), station.mesh(g)], zone, ground: { solids: [...ground.solids, ...stood] }, draw: (_, eye) => { for (const r of rails) r.draw(eye); } };
};
