// The terrace before the Red Door Theatre, as the city has it: the street kit dresses it like any street, and the theatre's own front, the one from
// mission 3's stair, stands where the block has its door, five steps up.
//
//   const plan = withTheatre(plans['15.s90']);  streetLook(plan, theatreOf(plan));
import * as THREE from 'three/webgpu';
import { hall } from '../terrace/hall';
import { sign } from '../terrace/signs';
import { NAME, front } from '../terrace/stair';
import type { Live } from '../../crowd/view';
import type { Block } from '../kit/block';
import type { Steam } from '../parts/steam';
import type { Paint } from '../parts/shape';
import { longOf, turnOf, type Front, type StreetPlan } from './plan';
import { ALONG, TERRACE, spot } from './where';

/** The middle of the door on the ground, in the city's metres: 5.35 m from the middle of the block's front, whose raft is at (172.67, 38.86) and turned 132.8 degrees
 *  (docs/research/v2-for-real/big/tools/under/under.py, `red_front`). How much of the wall the theatre takes to either side; how wide the block's steps are, and how deep */
const DOOR = [171.38, 47.34] as const, HALF = 3.4, WIDEST = 12, STEPS = { half: 1.6, n: 5, first: 1.16, deep: .36 };
/** The railing on the kerbs of the first three decks (d.terrace.kerb1, kerb2.-1 and kerb3.-1 in the city), which the plan leaves out: 13 m of open edge. Each from its left end to its right, seen from the terrace */
const EDGE_RAILS: readonly Front[] = ([[[32, 11.7], [30.9, 11.72]], [[29.7, 11.75], [23.25, 11.72]], [[23.25, 11.72], [23.2, 10.2]], [[23.2, 10.2], [19.55, 9.95]], [[15.3, 10.06], [15.2, 8.3]], [[15.2, 8.3], [12.45, 8.23]]] as const).map(([a, b], i): Front => { const l = spot(a[0]!, a[1]!), r = spot(b[0]!, b[1]!); return { id: `kerb ${i}`, kind: 'rail', left: [l[0], l[2]], right: [r[0], r[2]], foot: [ALONG.foot, ALONG.foot], top: ALONG.foot, deep: 0, doors: [] }; });
const NARROWER = [[170.58, 57.54, 5.8], [166.35, 50.31, 5.5]] as const;
/** the theatre's wall behind the terrace: cool grey plaster, which turns warm only under its lamps (with an ochre one the whole terrace was one yellow) */
const BASE = { scan: 'concrete-cast', tint: [.74, .72, .82] } as const;
/** What the plan leaves open on the inner side: the block's front goes on for 2.5 m past where the plan ends it, and between it and the neighbour the ground falls away */
const INNER = (own: Front, y: number): Front[] => { const end = spot(23, .02), next = spot(28.4, 4.48); return [
  { id: 'the front goes on', left: own.right, right: [end[0], end[2]], foot: [y, y], top: own.top, deep: 2, doors: [], ground: 'blank', base: BASE, tidy: true },
  { id: 'the gap beside it', kind: 'rail', left: [end[0], end[2]], right: [next[0], next[2]], foot: [ALONG.foot, ALONG.foot], top: ALONG.foot, deep: 0, doors: [] }]; };
const isTheatre = (f: Front): boolean => (f.kind ?? 'house') === 'house' && longOf(f) > WIDEST;
/** The widest house of that plan becomes the theatre: a blank ground floor with the red door in it, and nothing of the kit's round that; any other plan stays as it is */
export function withTheatre(plan: StreetPlan): StreetPlan {
  const own = plan.id !== TERRACE ? undefined : plan.fronts.filter(isTheatre).sort((a, b) => longOf(b) - longOf(a))[0]; if (!own) return plan; const t = turnOf(own) * Math.PI / 180, along = (DOOR[0] - own.left[0]) * Math.cos(t) - (DOOR[1] - own.left[1]) * Math.sin(t), mid = along > HALF && along < longOf(own) - HALF ? along : longOf(own) / 2, y = Math.max(...own.foot);
  // (the kerbs stand up to half a metre nearer than the plan's free way says)
  return { ...plan, way: plan.way.map((p) => { const cap = NARROWER.find(([x, z]) => Math.hypot(p.at[0] - x, p.at[2] - z) < .5); return cap ? { ...p, free: Math.min(p.free, cap[2]) } : p; }), fronts: [...EDGE_RAILS, ...INNER(own, y), ...plan.fronts].map((f) => (f === own ? { ...f, foot: [y, y], tidy: true, ground: 'blank', base: BASE, clear: [mid - HALF, mid + HALF], doors: [{ id: 'red door', at: mid, y, wide: 2.3, high: 2.9, open: false, through: true }] } : f)) };
}
/** the second name, twice the size, high on the house: one steers by it from across the gorge */
const HIGH = { up: 8.6, out: .34, times: 2 } as const, WARM_LIGHT = [1, .72, .42] as const;
const STEP: Paint = { scan: 'paving-slabs', tint: [.74, .72, .7], wet: .8, grime: .55 }, DARK: Paint = { scan: 'wood-dark', tint: [.05, .04, .035] }, EDGE: Paint = { scan: 'paving-slabs', tint: [1.25, 1.2, 1.1], wet: .5, grime: .3 }, IRON: Paint = { scan: 'metal-flaking', tint: [.6, .56, .52], wet: .9, grime: .8 }, RED: Paint = { scan: 'wood-planks', tint: [.5, .06, .04], wet: .6, grime: .4 };
/** what stands there besides: hand it to streetLook(). Until mission 3 the door has its old carved leaves, after it the new planks; `open`: they stand open, on a lit hall.
 *  `hall`: the whole hall behind it, and no leaves: whoever asks moves them himself (src/look/terrace/leaves.ts) */
export function theatreOf(plan: StreetPlan, door: { leaves?: 'old' | 'new'; open?: boolean; hall?: true } = {}): (b: Block) => void {
  const f = plan.id !== TERRACE ? undefined : plan.fronts.find((q) => q.doors.some((d) => d.id === 'red door')); if (!f) return () => {}; const d = f.doors[0]!, t = turnOf(f) * Math.PI / 180, low = Math.min(...plan.way.map((p) => p.at[1])), rise = d.y - low, { half, n, first, deep } = STEPS;
  return (b) => b.walls.at([f.left[0] + Math.cos(t) * d.at, d.y, f.left[1] - Math.sin(t) * d.at], turnOf(f), () => {
    const s = b.walls; front(s, door.hall ? {} : { leaves: door.leaves ?? 'old', open: door.open });
    if (door.hall) hall(s); else if (!door.open) s.box([-1.3, 0, -.6], [1.3, 3, -.5], DARK); else {
      // the hall as far as one sees into it: red walls, a dark ceiling, a curtain at its back and a lamp
      const back = -2.6; s.box([-1.7, 0, back - .1], [1.7, 3.1, back], DARK); for (const a of [-1, 1]) s.box([a < 0 ? -1.7 : 1.6, 0, back], [a < 0 ? -1.6 : 1.7, 3.1, -.1], RED); s.box([-1.7, 3, back], [1.7, 3.1, -.1], DARK); s.box([-1.7, -.1, back], [1.7, 0, -.08], { scan: 'wood-planks', tint: [.5, .32, .2], grime: .5 });
      for (let i = 0; i < 12; i++) s.box([-1.56 + i * .26, .02, back + .02], [-1.3 + i * .26, 2.7, back + .1 + .05 * (i % 2)], { scan: 'plain', tint: i % 2 ? [.3, .02, .025] : [.2, .014, .02] }); s.lamp({ at: [0, 2.4, -1.4], colour: WARM_LIGHT, power: 20, reach: 6, kind: 'lamp' });
    }
    // the steps, the uppermost a landing under the canopy
    for (let i = 0; i < n; i++) s.box([-half, -rise - .1, 0], [half, -rise * i / n - .004, first + i * deep], STEP, { skip: 'yz', bevel: .012 });
    // the block's foundation: a ledge along the whole wall, 29 cm deep
    s.box([-d.at, -rise - .1, 0], [longOf(f) - d.at, -.02, .29], STEP, { bevel: .02 });
    // their edges are worn pale, and low walls with a lamp each hold them on both sides
    for (let i = 0; i < n; i++) s.box([-half, -rise * i / n - .03, first + i * deep - .05], [half, -rise * i / n - .001, first + i * deep + .006], EDGE);
    const end = first + (n - 1) * deep + .12; for (const a of [-1, 1]) {
      const x0 = a < 0 ? -half - .3 : half, x1 = x0 + .3, m = (x0 + x1) / 2; s.box([x0, -rise - .1, .02], [x1, .3, end], STEP, { bevel: .015 }); s.box([x0 - .04, .3, .02], [x1 + .04, .37, end + .05], EDGE, { bevel: .015 });
      s.box([m - .11, .37, end - .3], [m + .11, .42, end - .08], IRON); s.box([m - .085, .42, end - .275], [m + .085, .7, end - .105], { scan: 'plain', tint: [1, .7, .34], glow: .8 }); s.box([m - .13, .7, end - .32], [m + .13, .75, end - .06], IRON, { bevel: .01 }); s.lamp({ at: [m, .56, end + .06], colour: WARM_LIGHT, power: 16, reach: 6, kind: 'lamp' });
    }
    // the great name's board, and the two lamps that light it and the wall round it
    const w = 1.6 * HIGH.times + .16, h = .395 * HIGH.times + .12, y = HIGH.up; s.box([-w, y - h, .06], [w, y + h, HIGH.out - .02], RED, { bevel: .02 });
    for (const a of [-1, 1]) { s.tube([[a * w * .6, y - h - .1, 0], [a * w * .6, y - h - .35, .5], [a * w * .6, y - h - .3, 1.3]], .022, IRON, 5); s.box([a * w * .6 - .14, y - h - .3, 1.2], [a * w * .6 + .14, y - h - .16, 1.42], IRON, { bevel: .02 }); s.lamp({ at: [a * w * .6, y - h + .1, 1.4], colour: WARM_LIGHT, power: 60, reach: 13, kind: 'sign' }); }
    for (let i = 0; i <= 26; i++) for (const e of [-1, 1]) s.box([-w + w * 2 * i / 26 - .035, y + e * h - .035, HIGH.out - .02], [-w + w * 2 * i / 26 + .035, y + e * h + .035, HIGH.out + .05], { scan: 'plain', tint: [1, .72, .36], glow: i % 7 === 3 ? .1 : .75 });
  });
}
/** its two painted names: pictures of their own, to be hung into the scene */
export function namesOf(plan: StreetPlan): THREE.Object3D[] {
  const f = plan.id !== TERRACE ? undefined : plan.fronts.find((q) => q.doors.some((d) => d.id === 'red door')); if (!f) return []; const d = f.doors[0]!, t = turnOf(f) * Math.PI / 180, g = new THREE.Group(), high = sign('theatre', [0, HIGH.up, HIGH.out]);
  high.scale.setScalar(HIGH.times); g.add(sign('theatre', NAME), high); g.position.set(f.left[0] + Math.cos(t) * d.at, d.y, f.left[1] - Math.sin(t) * d.at); g.rotation.y = t; return [g];
}
/** over the noodle cart */
export const TERRACE_STEAM: readonly Steam[] = [{ at: spot(10.9, 7.0, 1.05), high: 2.6, wide: .45, thick: .5 }, { at: spot(10.1, 7.0, 1.0), high: 2.2, wide: .35, thick: .35 }];
/** who is about on an evening like this. `s` and `q` as in spot(), `face` in degrees like a prop's turn, `sits`: the height of the stool */
export const TERRACE_FOLK: readonly { s: number; q: number; face: number; who: Live['who']['voice']; pose: Live['pose']; holds?: Live['holds']; sits?: number }[] = [
  { s: 10.4, q: 7.72, face: 135, who: 'bun', pose: null }, { s: 9.9, q: 5.75, face: -45, who: 'porter', pose: 'eat', sits: .45 }, { s: 13.9, q: 3.1, face: 120, who: 'granny', pose: 'umbrella', holds: ['umbrella'] },
  { s: 14.7, q: 5.7, face: 80, who: 'shop', pose: 'umbrella', holds: ['umbrella'] }, { s: 15.5, q: 6.1, face: -95, who: 'tiles', pose: 'umbrella', holds: ['umbrella'] }, { s: 4.6, q: 4.7, face: -10, who: 'skewer', pose: 'umbrella', holds: ['umbrella'] },
];
