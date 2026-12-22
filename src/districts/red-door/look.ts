// How Red Door looks on the city's floors: the terrace with the theatre's front, the kitchens' lane behind the neighbour's house, the way over the stair
// tower's roof and the steps at the south end, all in one block of the street kit, so in one draw each for walls, leaves, cloth and goods.
import type * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { byHand, handSolids, hangByHand } from '../../look/street/by-hand';
import { build, dress, facade } from '../../look/street/dress';
import { streetLook } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import { signsOf, type StreetPrint } from '../../look/street/signs';
import { theatreOf } from '../../look/street/terrace';
import { spot, withLane } from '../../look/street/where';
import { PLAN } from '../../one/m6/terrace';
import type { Looks } from '../../zone/city/district';
import { again } from '../kitchen-line/again';
import bodies from './bodies.json';
import { LANE_PLAN, ROOF_BRIDGE, SOUTH_STEPS } from './plans';
import { headSigns, headSolid, stairhead } from './stairhead';
import { zone } from './zone';

/** mission 6 has it late in the afternoon; here it is evening, and every lamp is lit */
export const TERRACE_PLAN: StreetPlan = { ...PLAN, day: false };
export const MORE: readonly StreetPlan[] = [LANE_PLAN, ROOF_BRIDGE, SOUTH_STEPS].map(withLane);

/** The walls that look into the two gaps beside the theatre and that no street runs along: from left to right as whoever stands before them sees them, metres
 *  along the theatre's wall and out from it; from which height to which over the terrace. As deep as one looks in, and along the passage to the lane as far as it goes */
const GABLES = [[-1.16, -14.4, -1.16, -0.5, 0.7, 50], [23.16, -0.5, 23.16, -6.5, 0.7, 50], [-8.05, -2.44, -5, -16.4, 0, 31], [26.95, -6.5, 26.95, 4.5, 0.6, 56.5]] as const;
const own = (b: Block): void => {
  // (the decks a little lower: the street's own wet paving lies on them)
  again(b, bodies.rows.map((r) => (r[0] === 1 ? r.map((v, i) => (i === 2 ? v - 0.03 : v)) : r)), () => []);
  for (const [i, [s0, q0, s1, q1, lo, hi]] of GABLES.entries()) { const [x0, y, z0] = spot(s0, q0), [x1, , z1] = spot(s1, q1); facade(b, { left: [x0, z0], right: [x1, z1], from: y + lo, top: y + hi, seed: 410 + i }); }
};

/** the rail before the gap at the theatre's south side is drawn by the plan (terrace.ts), and is new: the city has nothing there to hold him */
const rail = (): Solid => { const [x0, y, z0] = spot(23.1, .1), [x1, , z1] = spot(28.4, 4.48), t = Math.atan2(-(z1 - z0), x1 - x0); return { x: (x0 + x1) / 2, y: y + .55, z: (z0 + z1) / 2, hx: Math.hypot(x1 - x0, z1 - z0) / 2, hy: .55, hz: .05, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall' }; };

export const load = async (): Promise<Looks> => {
  let b!: Block; const theatre = theatreOf(TERRACE_PLAN, { leaves: 'new' }), first = streetLook(TERRACE_PLAN, (block) => { b = block; theatre(block); own(block); stairhead(block); }), prints: StreetPrint[] = headSigns(), things: THREE.Object3D[] = [...first.things], solids = [...first.solids];
  for (const plan of MORE) {
    const { pieces, solids: more } = dress(plan); for (const p of pieces) build(p, b, first.look.wet, prints);
    hangByHand(plan.id, b); solids.push(...more.map((q) => ({ ...q, yaw: q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0 })), ...handSolids(plan.id)); if (typeof document !== 'undefined') things.push(byHand(plan.id));
  }
  if (prints.length && typeof document !== 'undefined') things.push(signsOf(prints));
  // (the houses, floors and rails are the city's: only what stands on the ground is added)
  const stands = [TERRACE_PLAN, ...MORE].flatMap((p) => handSolids(p.id)).map((q): Solid => ({ x: q.x, y: q.y, z: q.z, hx: q.hx, hy: q.hy, hz: q.hz, rot: { x: 0, y: Math.sin(q.yaw / 2), z: 0, w: Math.cos(q.yaw / 2) }, tone: 'wall' }));
  return { look: first.look, things, solids, lamps: first.lamps, ground: { solids: [...stands, headSolid(), rail()] }, zone };
};
