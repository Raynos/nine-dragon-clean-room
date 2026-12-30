// A dressed street in the shape in which the mission pages take a place (pages/parts/stage.ts, pages/one/types.ts): shapes, awnings,
// goods, cloth and leaves, the wet floor by itself, and what stands in the way of light. One line for a page:
//
//   const { look, things, solids, lamps, none } = streetLook(plan);
import type * as THREE from 'three/webgpu';
import { Block } from '../kit/block';
import { Shape, type Lamp, type CanopyPanel } from '../parts/shape';
import { BY_HAND, byHand, handSolids, hangByHand } from './by-hand';
import { build, dress, inTheLens, type Hung, type Roof } from './dress';
import type { StreetPlan } from './plan';
import { namesOf } from './terrace';
import { overWay } from './over-way';
import { withLane } from './where';
import type { Turned } from '../light/boxes';
import { TUBES, signsOf, type StreetPrint } from './signs';

export interface Yawed { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; rot?: Turned['rot'] }
export interface StreetLook {
  look: { shapes: Record<string, Shape>; green: Block['leaves']; cloth: Block['washing']; awnings: Block['awnings']; goods: Block['goods']; rock: Block['rock']; wet: Shape; /** as `lens` below, with the look, so that a district hands it on without a word (src/zone/city/dress.ts) */ lens: readonly Yawed[] };
  /** `yaw` in radians about y, and the same turn as the light reads it */ solids: Yawed[];
  /** what only the lens meets: awnings and signs by name (dress.ts), and whatever is drawn over the way (over-way.ts) */ lens: Yawed[];
  /** what the houses are like from above, and all that hangs on them: for whoever lets him up there */ roofs: Roof[]; hung: Hung[];
  lamps: Lamp[]; /** the painted signs and what was put there by hand (by-hand.ts), in materials of their own: empty until their pictures are there, and none without a browser */ things: THREE.Object3D[]; /** parts that found no room beside the free way and were left out */ none: number;
}
/** By day nobody sees a wall lamp's light, and it costs as much as by night. A deep shop still has its own on, and a dark room now and then */
export function byDay(s: Shape): void {
  let shop = 0; s.lamps.splice(0, Infinity, ...s.lamps.filter((l) => l.kind === 'room' && l.power > 25 && shop++ % 2 === 0)); s.panes.forEach((p, i) => { if (p.lit > 0) p.lit = i % 4 ? 0 : p.lit * .5; });
}
const yawed = (q: Turned): Yawed => ({ ...q, yaw: q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0 });
/** what of a street is made of pictures, for the page alone: painted signs, things put there by hand (by-hand.ts), names. None without a browser */
export const streetThings = (given: StreetPlan, prints: readonly StreetPrint[]): THREE.Object3D[] => (typeof document === 'undefined' ? [] : [...(prints.length ? [signsOf(prints)] : []), ...(BY_HAND[given.id] ? [byHand(given.id)] : []), ...namesOf(withLane(given))]);
/** `also` hangs what the place has of its own: stalls, a stair, a sign. */
export function streetLook(given: StreetPlan, also?: (b: Block) => void): StreetLook { const { prints, ...all } = streetShapes(given, also); return { ...all, things: streetThings(given, prints) }; }
/** the same without its pictures, and so for a worker too (src/zone/city/shapes.ts) */
export function streetShapes(given: StreetPlan, also?: (b: Block) => void, panels?: CanopyPanel[]): Omit<StreetLook, 'things'> & { prints: StreetPrint[] } {
  const plan = withLane(given);
  const { pieces, solids } = dress(plan), b = new Block({ ground: plan.way[0]!.at[1] }), wet = new Shape(), prints: StreetPrint[] = []; let none = 0;
  b.walls.panels = panels;
  b.walls.dead = !!plan.dead; for (const p of pieces) none += build(p, b, wet, prints); b.walls.dead = false; if (plan.dead) prints.splice(0, Infinity, ...prints.filter((q) => !TUBES.includes(q.name))); if (plan.day) byDay(b.walls); hangByHand(plan.id, b); also?.(b);
  b.walls.panels = undefined;
  // The surface sampler skips a lamp's narrow shaft. Its own shape
  // records that obstruction even on galleries high above the street.
  const lens = [...inTheLens(plan, pieces).map(yawed), ...overWay([b.walls, b.awnings], solids.map(yawed), plan.way, plan.yard), ...(b.walls.stems ?? [])];
  return { look: { shapes: { [plan.id]: b.walls }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, rock: b.rock, wet, lens }, lamps: b.walls.lamps, prints, none, roofs: pieces.flatMap((p) => p.roofs), hung: pieces.flatMap((p) => p.hung), solids: [...solids.map(yawed), ...handSolids(plan.id)], lens };
}
