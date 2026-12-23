// What the corner and the bridge at the south end of Station Road look like: the street's paving, kerb, lamps and railing go on, and benches look out to sea.
import { openStation, STATION } from '../../look/catalogue/station';
import { Green } from '../../look/green/green';
import type { Solid } from '../../core/place';
import type { Paint, Shape } from '../../look/parts/shape';
import { streetLook } from '../../look/street/look';
import type { Looks } from '../../zone/city/district';
import { pave, terrace, yardLamp } from '../station-road/along';
import { zone } from './zone';
import { BACK, bridge, corner, DECK, EDGE, EDGES, HALF, KERB, LAMPS, PLAN, STANDS, Y } from './plan';

const STONE: Paint = { scan: 'paving-granite', tint: [.8, .8, .8], wet: .8, grime: .9 }, SIDE: Paint = { scan: 'concrete-stained', tint: [.7, .7, .7], wet: .9, grime: 1 };
const BRONZE: Paint = { scan: 'plain', tint: [.27, .19, .11], metal: .85, wet: .45, grime: .3 };
/** the step of granite where the street comes down to the bridge, and the bridge's sides over the drop with a rib every 4 m */
function joins(s: Shape): void {
  const [a, , b] = corner.on(4, EDGE).at, [c, , d] = corner.on(11.6, EDGE).at; s.at([a, 0, b], Math.atan2(-(d - b), c - a) * 180 / Math.PI, () => s.box([-.4, DECK - .2, -.16], [Math.hypot(c - a, d - b) + .4, Y + .012, .2], STONE, { bevel: .015 }));
  for (const [z, e] of [[132.25, -1], [140.25, 1]] as const) for (let x = 168; x < 194; x += 4) s.box([x - .16, DECK - 4.9, Math.min(z, z + e * .34)], [x + .16, DECK - .5, Math.max(z, z + e * .34)], SIDE, { skip: e > 0 ? 'z' : 'Z', bevel: .02 });
}
const turned = (deg: number): Solid['rot'] => { const t = deg * Math.PI / 360; return { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }; };
export const load = async (): Promise<Looks> => {
  const edges = Object.values(EDGES), [rails, station] = await Promise.all([Promise.all(edges.map((e) => e.railing())), openStation()]), g = new Green(), stood: Solid[] = [];
  // (+ is the south: `turn` looks to the north, so all of it is turned round, to the sea)
  for (const q of STANDS) { const { at, turn } = bridge.on(q.along, q.across), [w, h, d] = STATION[q.name].size; g.at(at, turn + 180, () => station.put(g, q.name)); stood.push({ x: at[0], y: at[1] + h! / 2, z: at[2], hx: w! / 2 * .92, hy: h! / 2, hz: d! / 2 * .92, rot: turned(turn + 180), tone: 'wall' }); }
  const { look, things, solids, lamps } = streetLook(PLAN, ({ walls }) => {
    for (const e of edges) e.kerb(walls); joins(walls); for (const a of LAMPS) { const { at, turn } = bridge.on(a, -3.62); walls.at(at, turn + 180, () => yardLamp(walls)); }
    // the same board as on the tower's west bridge, on the railing before the gate, for whoever comes along the bridge
    walls.at([171.4, DECK, 132.62], 0, () => { walls.box([-1.7, .26, 0], [1.7, 1.2, .06], BRONZE, { bevel: .012 }); walls.board({ id: 'no-way', at: [-1.6, .33, .07], wide: 3.2, tall: .8, glow: 0 }); });
    const { at, turn } = corner.on(2.5, 4.4, .1); walls.at(at, turn, () => yardLamp(walls));
  });
  pave(look.wet, bridge, -HALF, HALF); pave(look.wet, corner, EDGE, KERB + .1); const floors = terrace(look.wet, look.shapes[PLAN.id]!, corner, KERB, BACK);
  return { look, things: [...things, ...rails.flatMap((r) => r.things), station.mesh(g)], solids, lamps, zone, ground: { solids: [...floors, ...stood, ...edges.flatMap((e) => e.solids())] }, draw: (_, eye) => { for (const r of rails) r.draw(eye); } };
};
