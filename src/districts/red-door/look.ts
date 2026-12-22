// How Red Door looks on the city's floors: the terrace with the theatre's front, the kitchens' lane behind the neighbour's house, the way over the stair
// tower's roof and the steps at the south end, all in one block of the street kit, so in one draw each for walls, leaves, cloth and goods.
import type * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { byHand, handSolids, hangByHand } from '../../look/street/by-hand';
import { build, dress, facade } from '../../look/street/dress';
import { streetLook } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import { signsOf, type StreetPrint } from '../../look/street/signs';
import { theatreOf } from '../../look/street/terrace';
import { ALONG, spot, withLane } from '../../look/street/where';
import { PLAN } from '../../one/m6/terrace';
import type { Asked, Looks } from '../../zone/city/district';
import { again } from '../kitchen-line/again';
import bodies from './bodies.json';
import { LANE_PLAN, ROOF_BRIDGE, SOUTH_STEPS } from './plans';
import { headSigns, headSolid, stairhead } from './stairhead';
import { card } from './card';
import { fallen } from './fallen';
import lit from './lit.json';
import { zoneNow } from './zone';

/** mission 6 has it late in the afternoon; here it is evening, and every lamp is lit */
/** (the rock has a ledge at just this height: paving laid level with it let its moss show through, in patches that moved with the lens) */
const LIFT = 0.025, lifted = (p: StreetPlan): StreetPlan => ({ ...p, way: p.way.map((w) => ({ ...w, at: [w.at[0], w.at[1] + LIFT, w.at[2]] as const })) });
export const TERRACE_PLAN: StreetPlan = lifted({ ...PLAN, day: false });
export const MORE: readonly StreetPlan[] = [LANE_PLAN, ROOF_BRIDGE, SOUTH_STEPS].map((p) => lifted(withLane(p)));

/** the same without the theatre: whoever has finished mission 6 finds the heap there (fallen.ts). An id of its own, so that nothing set by hand before the theatre comes with it */
const BARE = new Set(['15.299', 'the front goes on', 'the gap beside it']), FALLEN_PLAN: StreetPlan = { ...TERRACE_PLAN, id: '15.s90-fallen', fronts: TERRACE_PLAN.fronts.filter((f) => !BARE.has(f.id!)) };

/** The walls that look into the two gaps beside the theatre and that no street runs along: from left to right as whoever stands before them sees them, metres
 *  along the theatre's wall and out from it; from which height to which over the terrace. As deep as one looks in, and along the passage to the lane as far as it goes */
/** (the first two are the theatre's own; the tall house's stands behind it, and is short where fallen.ts shows its torn rooms) */
const GABLES = [[-1.16, -14.4, -1.16, -0.5, 0.7, 50], [23.16, -0.5, 23.16, -6.5, 0.7, 50], [-8.05, -2.44, -5, -16.4, 0, 31], [26.95, -6.5, 26.95, 4.5, 0.6, 56.5], /* the small house on the stair tower: its two bare sides */ [-14.73, .69, -18.03, .11, 0, 5.9], [-16.06, 8.1, -15.36, 4.16, 0, 5.9]] as const;
/** where no street of the kit runs and one walks all the same: the passage to the lane, the foot of the theatre's wall and the gap at its other side. From, to, near, far */
const FLOORS = [[-14.6, -9, -4.6, 5.6], [-9, 0, -19, 1.6], [0, 3.6, -19.5, -14.2], [0, 23, 0, 1.6], [23, 29.5, -7, 5.2]] as const, SLABS: Paint = { scan: 'paving-slabs', tint: [.62, .6, .6], wet: .8, grime: .55 };
/** the two houses' foundations stand out from under their walls, plain: a skirt of stained concrete round each. From, to, near, far, how high */
const SKIRTS = [[-1.35, 14.4, -14.3, .335, .71], [18.3, 23.36, -14.3, .335, .71], [26.62, 43.4, -7.9, 4.88, .62]] as const, SKIRT: Paint = { scan: 'concrete-stained', tint: [.5, .47, .43], wet: .5, grime: .95 };
/** bulbs under an enamel shade on the walls beside the passage and the way north, which had not one lamp: metres along, out, and which way the wall looks */
const BULBS = [[-1.16, -4, -1], [-1.16, -10.5, -1], [-8.05, -4.4, 1], [23.16, -3, 1]] as const;
const IRON: Paint = { scan: 'metal-flaking', tint: [.3, .28, .26], wet: .4 }, SHADE: Paint = { scan: 'metal-green', tint: [.9, 1, .9], grime: .6, wet: .5 };
/** where the city's terrace ends 4.5 m before the stair tower, over a drop, he crosses on a floor of its own: from, to, near, far, how high. Then its kerb */
const LINK = [[-15.4, -9.4, -2.4, 5.55, -.3, .005], [-15.2, -9.4, 5.02, 5.52, 0, 1]] as const;
/** the tall house's front, where the plain city's tiles stood between the kit's houses: metres along */
const PIERS = [[26.92, 28.44], [29.46, 30.04], [31.96, 32.54]] as const, PIER: Paint = { scan: 'concrete-stained', tint: [.6, .52, .45], wet: .4, grime: .9 };
const GLOWS = [[1, .5, .18], [1, .62, .3], [.55, .8, 1], [1, .38, .14]] as const, DIM: Paint = { scan: 'plain', tint: [.03, .034, .04], wet: .6 };
const own = (b: Block, down: boolean): void => {
  const w = b.walls, on = (s: number, q: number, up: number): V3 => { const [x, y, z] = spot(s, q, up); return [x, y, z]; };
  for (const [s0, s1, q0, q1] of FLOORS) w.quad(on(s0, q1, .02), on(s1, q1, .02), on(s1, q0, .02), on(s0, q0, .02), SLABS, { uv: [[s0, -q1], [s1, -q1], [s1, -q0], [s0, -q0]] });
  w.at(on(0, 0, 0), ALONG.turn, () => {
    for (const [s0, s1, q0, q1, high] of down ? SKIRTS.slice(2) : SKIRTS) w.box([s0, -.1, q0], [s1, high, q1], SKIRT, { bevel: .02 });
    for (const [s0, s1, q0, q1, y0, y1] of LINK) w.box([s0, y0, q0], [s1, y1, q1], SKIRT, { bevel: .03 });
    for (const [s0, s1] of PIERS) w.box([s0, .6, 4.3], [s1, 56, 4.57], PIER);
    // the rail along the tower's well, where the city has none
    { const [s0, q0, s1, q1] = [-20.95, 3.1, -19.75, -3.95]; for (const y of [.38, .74, 1.1]) w.tube([[s0, y, q0], [s1, y, q1]], y > 1 ? .035 : .022, IRON, 6); for (let i = 0; i <= 5; i++) { const s = s0 + (s1 - s0) * i / 5, q = q0 + (q1 - q0) * i / 5; w.tube([[s, 0, q], [s, 1.1, q]], .03, IRON, 6); } }
    // on the widest one a window to each floor, its sill, here and there a cooler, and two pipes from the roof down
    for (let i = 0; i < 17; i++) { const y = 4.7 + i * 3.02, on = (i * 7) % 5 < 2; w.box([27.3, y - .06, 4.57], [28.12, y + 1.26, 4.61], IRON); w.box([27.36, y, 4.6], [28.06, y + 1.2, 4.625], on ? { scan: 'plain', tint: [...GLOWS[i % 4]!], glow: .55 } : DIM); w.box([27.68, y, 4.61], [27.74, y + 1.2, 4.64], IRON); w.box([27.24, y - .14, 4.57], [28.18, y - .05, 4.74], PIER, { bevel: .01 }); if (i % 3 === 1) w.box([27.42, y - .66, 4.6], [28, y - .2, 4.95], { scan: 'metal-sheet', tint: [.7, .7, .66], grime: .8, wet: .4 }, { bevel: .02 }); }
    for (const x of [27.04, 27.16]) w.tube([[x, .6, 4.63], [x, 55, 4.63]], .045, IRON, 6);
    for (const [s, q, side] of down ? BULBS.slice(2, 3) : BULBS) { const x = s + side * .55; w.tube([[s, 3.5, q], [x, 3.62, q], [x, 3.4, q]], .016, IRON, 5); w.tube([[x, 3.4, q], [x, 3.26, q]], .17, SHADE, 10, true); w.tube([[x, 3.19, q], [x, 3.27, q]], .05, { scan: 'plain', tint: [1, .76, .44], glow: .9 }, 7, true); w.lamp({ at: [x + side * .15, 3.05, q], colour: [1, .7, .4], power: 34, reach: 9, kind: 'lamp' }); }
  });
  for (const [x, y, z, turn, i] of lit) w.at([x!, y!, z!], turn!, () => { w.box([-.6, -.75, 0], [.6, .75, .03], IRON); w.box([-.52, -.67, .03], [.52, .67, .05], { scan: 'plain', tint: [...GLOWS[i!]!], glow: .22 }); });
  // (the decks a little lower: the street's own wet paving lies on them)
  again(b, bodies.rows.map((r) => (r[0] === 1 ? r.map((v, i) => (i === 2 ? v - 0.03 : v)) : r)), () => []);
  for (const [i, [s0, from0, s1, q1, lo, hi]] of GABLES.entries()) {
    if (down && i < 2) continue; const q0 = down && i === 3 ? -.38 : from0; const [x0, y, z0] = spot(s0, q0), [x1, , z1] = spot(s1, q1); facade(b, { left: [x0, z0], right: [x1, z1], from: y + lo, top: y + hi, seed: 410 + i });
    // (the plain city's wall stands 2 cm behind it and would look through its windows: dark glass before that)
    w.at([x0, y, z0], Math.atan2(-(z1 - z0), x1 - x0) * 180 / Math.PI, () => { w.box([.02, lo + .05, -.016], [Math.hypot(x1 - x0, z1 - z0) - .02, hi - 1.5, -.008], DIM); });
  }
};

/** the rail before the gap at the theatre's south side is drawn by the plan (terrace.ts), and is new: the city has nothing there to hold him */
const rail = (): Solid => { const [x0, y, z0] = spot(23.1, .1), [x1, , z1] = spot(28.4, 4.48), t = Math.atan2(-(z1 - z0), x1 - x0); return { x: (x0 + x1) / 2, y: y + .55, z: (z0 + z1) / 2, hx: Math.hypot(x1 - x0, z1 - z0) / 2, hy: .55, hz: .05, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall' }; };

/** The stair tower's well, 2.8 m deep and without a rail to the roof he walks on: unseen walls along it, as high as he can climb with two jumps and his hands and more, from s, q to s, q */
const WELL = [[-22.1, 8.6, -19.8, -4.3], [-22.1, 8, -25.2, 7.45]] as const;
const well = (): Solid[] => WELL.map(([s0, q0, s1, q1]): Solid => { const [x0, y, z0] = spot(s0, q0), [x1, , z1] = spot(s1, q1), t = Math.atan2(-(z1 - z0), x1 - x0); return { x: (x0 + x1) / 2, y: y + 5, z: (z0 + z1) / 2, hx: Math.hypot(x1 - x0, z1 - z0) / 2, hy: 7, hz: .15, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall' }; });
/** the floor over the gap before the stair tower, and its kerb */
const link = (): Solid[] => LINK.map(([s0, s1, q0, q1, y0, y1], i): Solid => { const [x, y, z] = spot((s0 + s1) / 2, (q0 + q1) / 2, (y0 + y1) / 2), t = ALONG.turn * Math.PI / 360; return { x, y, z, hx: (s1 - s0) / 2, hy: (y1 - y0) / 2, hz: (q1 - q0) / 2, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, tone: i ? 'wall' : 'floor' }; });

export const load = async (o?: Asked): Promise<Looks> => {
  const down = o?.done?.(card.after!.mission) ? fallen() : null, plan = down ? FALLEN_PLAN : TERRACE_PLAN; let b!: Block;
  const theatre = down ? null : theatreOf(plan, { leaves: 'new' }), first = streetLook(plan, (block) => { b = block; theatre?.(block); own(block, !!down); if (down) down.draw(block); else stairhead(block); });
  const prints: StreetPrint[] = down ? [] : headSigns(), things: THREE.Object3D[] = [...first.things], solids = [...first.solids];
  for (const more of MORE) {
    const { pieces, solids: walls } = dress(more); for (const p of pieces) build(p, b, first.look.wet, prints);
    hangByHand(more.id, b); solids.push(...walls.map((q) => ({ ...q, yaw: q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0 })), ...handSolids(more.id)); if (typeof document !== 'undefined') things.push(byHand(more.id));
  }
  if (prints.length && typeof document !== 'undefined') things.push(signsOf(prints));
  // (the houses, floors and rails are the city's: only what stands on the ground is added)
  const stands = [plan, ...MORE].flatMap((p) => handSolids(p.id)).map((q): Solid => ({ x: q.x, y: q.y, z: q.z, hx: q.hx, hy: q.hy, hz: q.hz, rot: { x: 0, y: Math.sin(q.yaw / 2), z: 0, w: Math.cos(q.yaw / 2) }, tone: 'wall' }));
  // (`end`, so that it is made anew for whoever comes back from mission 6)
  return { look: first.look, things, solids, lamps: first.lamps, ground: { solids: [...stands, ...link(), ...well(), ...(down ? down.solids : [headSolid(), rail()])] }, zone: zoneNow(), ...(down && { begin: (game) => down.begin(game) }), end() {} };
};
