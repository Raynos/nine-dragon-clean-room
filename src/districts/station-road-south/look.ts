// What the street south of Station Road looks like: its paving goes on, with the same railing at both drops, and the two houses have shops at the street.
import { Shape, type Paint } from '../../look/parts/shape';
import { streetLook } from '../../look/street/look';
import type { Looks } from '../../zone/city/district';
import { pave, yardLamp } from '../station-road/along';
import { drop } from '../station-road/drop';
import { BACK, EAST, EDGE, KERB, LONG, on, PLAN, WEST } from './plan';

const YARD: Paint = { scan: 'concrete-stained', tint: [.62, .6, .57], wet: .9, grime: 1 }, RIM: Paint = { scan: 'paving-granite', tint: [.85, .85, .85], wet: .8, grime: .9 };
/** metres along the street: lamps at the drop, and by the houses */ const LAMPS = [5, 20, 35, 50, 64] as const, INNER = [27.5, 57] as const;
export const west = drop(WEST), east = drop(EAST);
/** from the kerb to the drop in the east, a hand higher than the paving */
function yard(wet: Shape, s: Shape): void {
  const N = Math.ceil(LONG / 4); for (let i = 0; i < N; i++) for (const [m, n] of [[KERB + .02, 10], [10, BACK + .1]] as const) { const [a, b] = [LONG * i / N, LONG * (i + 1) / N], [p, q, r, t] = [on(a, m, .1).at, on(b, m, .1).at, on(b, n, .1).at, on(a, n, .1).at]; wet.quad(p, t, r, q, YARD, { normal: [0, 1, 0], uv: [[p[0], p[2]], [t[0], t[2]], [r[0], r[2]], [q[0], q[2]]] }); }
  s.sweep([[-.11, -.2], [.11, -.2], [.11, .11], [-.09, .11], [-.11, .09]], Array.from({ length: N + 1 }, (_, i) => on(LONG * i / N, KERB).at), RIM);
}
export const load = async (): Promise<Looks> => {
  const rails = await Promise.all([west.railing(), east.railing()]);
  const { look, things, solids, lamps } = streetLook(PLAN, ({ walls }) => {
    west.kerb(walls); east.kerb(walls); for (const [a, across, more] of [...LAMPS.map((q) => [q, -3.62, 180] as const), ...INNER.map((q) => [q, 4.4, 0] as const)]) { const { at, turn } = on(a, across, across > 0 ? .1 : 0); walls.at(at, turn + more, () => yardLamp(walls)); }
  });
  for (const l of lamps) if (l.kind !== 'lamp') l.power *= .38;
  pave(look.wet, { on, LONG }, EDGE, KERB + .1); yard(look.wet, look.shapes[PLAN.id]!);
  return { look, things: [...things, ...rails.flatMap((r) => r.things)], solids, lamps, ground: { solids: [...solids.map((q) => ({ ...q, tone: 'wall' as const })), ...west.solids(), ...east.solids()] }, draw: (_, eye) => { for (const r of rails) r.draw(eye); } };
};
