// A room's door (src/zone/rooms/kinds.ts) in a front of a street's plan: so many metres from its left end, else in its middle, and the room under the middle of the house behind it.
import { turnOf, type Front } from '../look/street/plan';
import type { Line } from '../zone/rooms/kinds';

export function doorIn(f: Front, y: number, along?: number): Pick<Line, 'door' | 'aside'> {
  const turn = (turnOf(f) * Math.PI) / 180, long = Math.hypot(f.right[0] - f.left[0], f.right[1] - f.left[1]), a = along ?? long / 2;
  return { door: { at: [f.left[0] + Math.cos(turn) * a + Math.sin(turn) * .02, y, f.left[1] - Math.sin(turn) * a + Math.cos(turn) * .02], out: turn }, aside: long / 2 - a };
}
/** a front of a plan, by its name */
export const frontOf = (fronts: readonly Front[], id: string): Front => { const f = fronts.find((x) => x.id === id); if (!f) throw new Error(`no front ${id}`); return f; };
