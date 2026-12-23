// What the street south of Station Road looks like: its paving goes on, with the same railing at both drops, and the two houses have shops at the street.
import { streetLook } from '../../look/street/look';
import type { Looks } from '../../zone/city/district';
import { pave, terrace, yardLamp } from '../station-road/along';
import { drop } from '../station-road/drop';
import { zone } from './zone';
import { BACK, EAST, EDGE, KERB, LONG, on, PLAN, WEST } from './plan';

/** metres along the street: lamps at the drop, and by the houses */ export const LAMPS = [5, 20, 35, 50, 64] as const, INNER = [27.5, 57] as const;
export const west = drop(WEST), east = drop(EAST);
export const load = async (): Promise<Looks> => {
  const rails = await Promise.all([west.railing(), east.railing()]);
  const { look, things, solids, lamps } = streetLook(PLAN, ({ walls }) => {
    west.kerb(walls); east.kerb(walls); for (const [a, across, more] of [...LAMPS.map((q) => [q, -3.62, 180] as const), ...INNER.map((q) => [q, 4.4, 0] as const)]) { const { at, turn } = on(a, across, across > 0 ? .1 : 0); walls.at(at, turn + more, () => yardLamp(walls)); }
  });
  for (const l of lamps) if (l.kind !== 'lamp') l.power *= .38;
  pave(look.wet, { on, LONG }, EDGE, KERB + .1); const floors = terrace(look.wet, look.shapes[PLAN.id]!, { on, LONG }, KERB, BACK + .1);
  return { look, things: [...things, ...rails.flatMap((r) => r.things)], solids, lamps, zone, ground: { solids: [...floors, ...solids.map((q) => ({ ...q, tone: 'wall' as const })), ...west.solids(), ...east.solids()] }, draw: (_, eye) => { for (const r of rails) r.draw(eye); } };
};
