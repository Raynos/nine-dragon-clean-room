// The shapes of the corner and the bridge at the south end of Station Road, for a worker (src/zone/city/shapes.ts): paving, kerb, lamps and the bridge's sides.
import type { Paint, Shape } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { pave, terrace, yardLamp } from '../station-road/along';
import { card as letters } from '../letter-walk/card';
import { BACK, bridge, corner, DECK, EDGE, EDGES, HALF, KERB, LAMPS, PLAN, Y } from './plan';

const STONE: Paint = { scan: 'paving-granite', tint: [.8, .8, .8], wet: .8, grime: .9 }, SIDE: Paint = { scan: 'concrete-stained', tint: [.7, .7, .7], wet: .9, grime: 1 };
const BRONZE: Paint = { scan: 'plain', tint: [.27, .19, .11], metal: .85, wet: .45, grime: .3 };
/** the step of granite where the street comes down to the bridge, and the bridge's sides over the drop with a rib every 4 m */
function joins(s: Shape): void {
  const [a, , b] = corner.on(4, EDGE).at, [c, , d] = corner.on(11.6, EDGE).at; s.at([a, 0, b], Math.atan2(-(d - b), c - a) * 180 / Math.PI, () => s.box([-.4, DECK - .2, -.16], [Math.hypot(c - a, d - b) + .4, Y + .012, .2], STONE, { bevel: .015 }));
  for (const [z, e] of [[132.25, -1], [140.25, 1]] as const) for (let x = 168; x < 194; x += 4) s.box([x - .16, DECK - 4.9, Math.min(z, z + e * .34)], [x + .16, DECK - .5, Math.max(z, z + e * .34)], SIDE, { skip: e > 0 ? 'z' : 'Z', bevel: .02 });
}
export const shapes: Shapes = () => {
  const edges = Object.values(EDGES);
  const { look, solids, lamps, prints } = streetShapes(PLAN, ({ walls }) => {
    for (const e of edges) e.kerb(walls); joins(walls); for (const a of LAMPS) { const { at, turn } = bridge.on(a, -3.62); walls.at(at, turn + 180, () => yardLamp(walls)); }
    // the same board as on the tower's west bridge, on the railing before the gate, for whoever comes along the bridge
    // (gone once the letter walk is open: it begins beside it. The worker that draws this knows the cards of his save)
    if (!letters.open) walls.at([171.4, DECK, 132.62], 0, () => { walls.box([-1.7, .26, 0], [1.7, 1.2, .06], BRONZE, { bevel: .012 }); walls.board({ id: 'no-way', at: [-1.6, .33, .07], wide: 3.2, tall: .8, glow: 0 }); });
    const { at, turn } = corner.on(2.5, 4.4, .1); walls.at(at, turn, () => yardLamp(walls));
  });
  pave(look.wet, bridge, -HALF, HALF); pave(look.wet, corner, EDGE, KERB + .1); const floors = terrace(look.wet, look.shapes[PLAN.id]!, corner, KERB, BACK);
  return { look, prints, solids, lamps, ground: { solids: [...floors, ...edges.flatMap((e) => e.solids())] } };
};
