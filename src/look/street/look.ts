// A dressed street in the shape in which the mission pages take a place (pages/parts/stage.ts, pages/one/types.ts): shapes, awnings,
// goods, cloth and leaves, the wet floor by itself, and what stands in the way of light. One line for a page:
//
//   const { look, solids, lamps, none } = streetLook(plan);
import { Block } from '../kit/block';
import { Shape, type Lamp } from '../parts/shape';
import { build, dress } from './dress';
import type { StreetPlan } from './plan';

export interface StreetLook {
  look: { shapes: Record<string, Shape>; green: Block['leaves']; cloth: Block['washing']; awnings: Block['awnings']; goods: Block['goods']; wet: Shape };
  /** `yaw` in radians about y */ solids: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[];
  lamps: Lamp[]; /** parts that found no room beside the free way and were left out */ none: number;
}
/** `also` hangs what the place has of its own: stalls, a stair, a sign. */
export function streetLook(plan: StreetPlan, also?: (b: Block) => void): StreetLook {
  const { pieces, solids } = dress(plan), b = new Block({ ground: plan.way[0]!.at[1] }), wet = new Shape(); let none = 0;
  for (const p of pieces) none += build(p, b, wet); also?.(b);
  return { look: { shapes: { [plan.id]: b.walls }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, wet }, lamps: b.walls.lamps, none, solids: solids.map(({ rot, ...q }) => ({ ...q, yaw: rot ? 2 * Math.atan2(rot.y, rot.w) : 0 })) };
}
