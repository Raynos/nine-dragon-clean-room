// The terrace before the Red Door Theatre, as the city has it: the street kit dresses it like any street, and the theatre's own front, the one from
// mission 3's stair, stands where the block has its door, five steps up.
//
//   const plan = withTheatre(plans['15.s90']);  streetLook(plan, theatreOf(plan));
import { front } from '../../one/m3/stair';
import type { Block } from '../kit/block';
import type { Paint } from '../parts/shape';
import { longOf, turnOf, type Front, type StreetPlan } from './plan';

/** The middle of the door on the ground, in the city's metres: 5.35 m from the middle of the block's front, whose raft is at (172.67, 38.86) and turned 132.8 degrees
 *  (docs/research/v2-for-real/big/tools/under/under.py, `red_front`). How much of the wall the theatre takes to either side; how wide the block's steps are, and how deep */
const DOOR = [171.38, 47.34] as const, HALF = 3.4, WIDEST = 12, STEPS = { half: 1.6, n: 5, first: 1.16, deep: .36 };
/** the plan of the terrace in the city (join helper's list of streets) */
export const TERRACE = '15.s90';
const isTheatre = (f: Front): boolean => (f.kind ?? 'house') === 'house' && longOf(f) > WIDEST;
/** The widest house of that plan becomes the theatre: a blank ground floor with the red door in it, and nothing of the kit's round that; any other plan stays as it is */
export function withTheatre(plan: StreetPlan): StreetPlan {
  const own = plan.id !== TERRACE ? undefined : plan.fronts.filter(isTheatre).sort((a, b) => longOf(b) - longOf(a))[0]; if (!own) return plan; const t = turnOf(own) * Math.PI / 180, along = (DOOR[0] - own.left[0]) * Math.cos(t) - (DOOR[1] - own.left[1]) * Math.sin(t), mid = along > HALF && along < longOf(own) - HALF ? along : longOf(own) / 2, y = Math.max(...own.foot);
  return { ...plan, fronts: plan.fronts.map((f) => (f === own ? { ...f, foot: [y, y], ground: 'blank', clear: [mid - HALF, mid + HALF], doors: [{ id: 'red door', at: mid, y, wide: 2.3, high: 2.9, open: false, through: true }] } : f)) };
}
const STEP: Paint = { scan: 'paving-slabs', tint: [.74, .72, .7], wet: .8, grime: .55 }, DARK: Paint = { scan: 'wood-dark', tint: [.05, .04, .035] };
/** what stands there besides: hand it to streetLook() */
export function theatreOf(plan: StreetPlan): (b: Block) => void {
  const f = plan.id !== TERRACE ? undefined : plan.fronts.find((q) => q.doors.some((d) => d.id === 'red door')); if (!f) return () => {}; const d = f.doors[0]!, t = turnOf(f) * Math.PI / 180, low = Math.min(...plan.way.map((p) => p.at[1])), rise = d.y - low, { half, n, first, deep } = STEPS;
  return (b) => b.walls.at([f.left[0] + Math.cos(t) * d.at, d.y, f.left[1] - Math.sin(t) * d.at], turnOf(f), () => {
    const s = b.walls; front(s, { leaves: 'old' }); s.box([-1.3, 0, -.6], [1.3, 3, -.5], DARK);
    // the steps, the uppermost a landing under the canopy
    for (let i = 0; i < n; i++) s.box([-half, -rise - .1, 0], [half, -rise * i / n - .004, first + i * deep], STEP, { skip: 'yz', bevel: .012 });
  });
}
