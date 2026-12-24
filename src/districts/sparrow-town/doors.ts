// A door of a street's own plan, for a room behind it (src/zone/rooms/kinds.ts). For all streets of Sparrow Town: its first one, the bird market and the swallow walk.
import type { StreetPlan } from '../../look/street/plan';
import type { Line } from '../../zone/rooms/kinds';

/** left and right are a front's as one sees it from the street, so the way out stands square on that line */
export function doorOf(plan: StreetPlan, id: string): Line['door'] {
  for (const f of plan.fronts) { const d = f.doors.find((q) => q.id === id); if (!d) continue; const [ax, az] = f.left, x = f.right[0] - ax, z = f.right[1] - az, long = Math.hypot(x, z), k = d.at / long, out = Math.atan2(-z, x); return { at: [ax + x * k + Math.sin(out) * .02, d.y, az + z * k + Math.cos(out) * .02], out }; }
  throw new Error(`${plan.id} has no door ${id}`);
}
