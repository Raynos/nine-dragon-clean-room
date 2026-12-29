// Red Door's shapes on the city's floors: the terrace with the theatre's front, the kitchens' lane behind the neighbour's house, the way over the stair
// tower's roof and the steps at the south end, all in one block of the street kit, so in one draw each for walls, leaves, cloth and goods. No pictures and
// no three.js things, so that a worker can draw it while he is still elsewhere (src/zone/city/shapes.ts); those are in look.ts.
import type { Solid } from '../../core/place';
import { rockface, rockLens, type Face } from '../../look/green/face';
import type { Block, PartName } from '../../look/kit/block';
import { rail as handrail } from '../../look/parts/parts';
import type { Lamp, Paint, V3 } from '../../look/parts/shape';
import { BY_HAND, handSolids, hangByHand, type Placed } from '../../look/street/by-hand';
import { build, dress, facade } from '../../look/street/dress';
import { streetShapes } from '../../look/street/look';
import { joinRails, type Front, type StreetPlan } from '../../look/street/plan';
import { theatreOf } from '../../look/street/terrace';
import { inLane, ALONG, LANE_TURN, spot, withLane } from '../../look/street/where';
import { PLAN } from '../../look/terrace/terrace';
import { settledBy } from '../../zone/city/district';
import type { Shapes } from '../../zone/city/shapes';
import { again } from '../kitchen-line/again';
import bodies from './bodies.json';
import { card } from './card';
import { crackSolids, drawCrack } from './crack';
import { threshold, through } from './pass';
import { strewn } from './strewn';
import { fallen } from './fallen';
import lit from './lit.json';
import { LANE_PLAN, ROOF_BRIDGE, SOUTH_STEPS } from './plans';
import { beams, lowRoof, roofSolids } from './roofs';
import { ROOF_PLAN, roofHomes, roofHomeSolids, roofThings } from './roof-homes';
import { headSigns, headSolid, stairhead } from './stairhead';
import { CARTS, cartThings, rack, TAILOR, tailorThings, trade } from './trade';

/** mission 6 has it late in the afternoon; here it is evening, and every lamp is lit */
/** (the rock has a ledge at just this height: paving laid level with it let its moss show through, in patches that moved with the lens) */
const LIFT = 0.025, lifted = (p: StreetPlan): StreetPlan => ({ ...p, way: p.way.map((w) => ({ ...w, at: [w.at[0], w.at[1] + LIFT, w.at[2]] as const })) });
export const TERRACE_PLAN: StreetPlan = lifted({ ...PLAN, day: false });
export const MORE: readonly StreetPlan[] = [LANE_PLAN, ROOF_BRIDGE, SOUTH_STEPS].map((p) => lifted(withLane(p)));

for (const [id, all] of [[ROOF_PLAN, roofThings()], [TAILOR, tailorThings()], [CARTS, cartThings()]] as const) (BY_HAND as Record<string, readonly Placed[]>)[id] = all;
/** the lists that belong to no street's plan, as the terrace is now */
export const setsNow = (down: boolean): readonly string[] => [ROOF_PLAN, TAILOR, down ? CARTS : 'red-door-side'];
/** the same without the theatre: whoever has finished mission 6 finds the heap there (fallen.ts). An id of its own, so that nothing set by hand before the theatre comes with it */
const BARE = new Set(['15.299', 'the front goes on', 'the gap beside it']), FALLEN_PLAN: StreetPlan = { ...TERRACE_PLAN, id: '15.s90-fallen', fronts: TERRACE_PLAN.fronts.filter((f) => !BARE.has(f.id!)).map((f) => (f.id === 'kerb 1' ? /* what stands by a rail goes by its name (edges.ts): a heap of fruit by the old one, a pot by this */ { ...f, id: 'kerb 1, now' } : f)) };
/** the stool of the old woman who waits there (people.ts) */
(BY_HAND as Record<string, readonly Placed[]>)[FALLEN_PLAN.id] = [{ name: 'red-stool', at: spot(29.1, 6.39), turn: 20, small: true },
  // and what is left of the theatre, on the heap: x and z in its own frame, how high, turned and leaned
  ...([['fallen-curtain', 11, 3.74, 11.6, 6, 41, -14], ['broken-seats', 15.3, 1.24, 13.4, 14, 34, -12], ['broken-seats', 10.4, 7.74, 4.2, -30, 26, -1], ['crushed-lantern', 11.9, 1.85, 13.6, 25, 41, 2], ['lost-mask', 15.1, 3.9, 9.6, -14, 29, -32], ['split-mask', 11.8, 7.92, 3.4, 20, 26, -21],
    ['costume-chest', 11.2, 6.72, 7.2, 25, 12, 16], ['drum', 15.2, 5.36, 5.4, 40, 34, -20], ['red-stool', 15.4, 1.62, 11.6, -50, -98, 0], ['spotlight', 6.4, 3.8, 11.4, 30, -52, 24], ['pipa', 5.6, 9.36, -1.4, -30, -62, 20]] as const).map(([name, x, up, z, turn, fore, side]): Placed => ({ name, at: spot(x + 11, z - 7.01, up), turn: ALONG.turn + turn, lean: [fore, side], small: true }))];

/** The walls that look into the two gaps beside the theatre and that no street runs along: from left to right as whoever stands before them sees them, metres
 *  along the theatre's wall and out from it; from which height to which over the terrace. As deep as one looks in, and along the passage to the lane as far as it goes */
/** (the first two are the theatre's own; the tall house's stands behind it, and is short where fallen.ts shows its torn rooms) */
const GABLES = [[-1.16, -14.4, -1.16, -0.5, 0.7, 50], [23.16, -0.5, 23.16, -6.5, 0.7, 50], [-8.05, -2.44, -5, -16.4, 0, 31], [26.95, -6.5, 26.95, 4.5, 0.6, 56.5], /* the small house on the stair tower: its two bare sides */ [-14.73, .69, -18.03, .11, 0, 5.9], [-16.06, 8.1, -15.36, 4.16, 0, 5.9], /* before the plain city's walls: left of the slit's shutter, across the drop behind the lane's rail, and the lane's last house */ /* (its north end stands forward: the city's own land came through it, black) */ [-6.4, -20.87, 1.78, -18.2, 0, 31], [-33.2, -29.64, -17.6, -24.28, -4, 31], [-22.78, -20.32, -34.2, -22.72, 0, 30], /* the stair tower's side under the paving, which one sees over the rail from the travel stop */ [-15.16, 9.7, -13.96, 2.95, -16.8, -.5]] as const;
/** where no street of the kit runs and one walks all the same: the passage to the lane, the foot of the theatre's wall and the gap at its other side. From, to, near, far */
const FLOORS = [[-14.6, -9, -4.6, 5.6], [-9, 0, -19, 1.6], [0, 3.6, -19.5, -14.2], [0, 23, 0, 1.6], [23, 29.5, -7, 5.2]] as const, /** a strip under the lane's paving, up to the wall opposite the passage */ STRIP = [-6.4, 1.8, -21, -18] as const, SLABS: Paint = { scan: 'paving-slabs', tint: [.62, .6, .6], wet: .8, grime: .55 };
/** the two houses' foundations stand out from under their walls, plain: a skirt of stained concrete round each. From, to, near, far, how high */
const SKIRTS = [[-1.35, 14.4, -14.3, .335, .71], [18.3, 23.36, -14.3, .335, .71], [26.62, 43.4, -7.9, 4.88, .62]] as const, SKIRT: Paint = { scan: 'concrete-stained', tint: [.5, .47, .43], wet: .5, grime: .95 };
/** bulbs under an enamel shade on the walls beside the passage and the way north, which had not one lamp: metres along, out, and which way the wall looks */
const DEEP = new Set<PartName>(['balcony', 'cage', 'washing', 'roof']);
/** two lamps on the hoarding over the roof by the stair tower */
const WORK = [[-26.3, 12.62], [-20.4, 13.45]] as const, /** one where the way turns behind the small house */ TURN = [-19.36, -3.3] as const, /** and one outside, over the gorge: from the terrace the hoarding stood there like black boards */ OUTER = [-16.5, 10.6] as const;
/** s0, s1, q0, q1, height: before the wall's stone base, to its top */
const STOOP = [.533, .355, .178].map((high, i) => [20.35, 22.05, .3, .635 + i * .3, high] as const), STONE: Paint = { scan: 'concrete-stained', tint: [.78, .72, .64], wet: .5, grime: .7 };
/** Where the terrace's paving and that of the south steps leave a metre of the city's bare ground between them, before the tailor's table. From, to, near, far */
const BETWEEN = [31.4, 33.7, 4.86, 8.12] as const;
/** Boards over the slot between the terrace's end and the coping behind its rail, up to 1.4 m deep: who leapt over the rail came down in there, out of everybody's reach. From, to, near, far */
const BOARDS = [[31.7, 32.5, 8.1, 12.3], [32.5, 34.3, 7.9, 8.9]] as const, BOARD: Paint = { scan: 'wood-planks', tint: [.62, .52, .42], grime: .85, wet: .5 }, LOW = .012;
const BULBS = [[-1.16, -4, -1], [-1.16, -10.5, -1], [-8.05, -4.4, 1], [23.16, -3, 1]] as const;
const IRON: Paint = { scan: 'metal-flaking', tint: [.3, .28, .26], wet: .4 }, SHADE: Paint = { scan: 'metal-green', tint: [.9, 1, .9], grime: .6, wet: .5 };
/** where the city's terrace ends 4.5 m before the stair tower, over a drop, he crosses on a floor of its own: from, to, near, far, how high. Then its kerb */
const LINK = [[-15.4, -9.4, -2.4, 5.55, -.3, .005], [-15.2, -9.4, 5.02, 5.52, 0, 1]] as const;
/** the tall house's front, where the plain city's tiles stood between the kit's houses: metres along */
const PIERS = [[26.92, 28.44], [29.46, 30.04], [31.96, 32.54]] as const, PIER: Paint = { scan: 'concrete-stained', tint: [.6, .52, .45], wet: .4, grime: .9 };
const SHEETS: readonly Paint[] = [{ scan: 'roof-tin', tint: [.75, .4, .3], grime: .8, wet: .4 }, { scan: 'wood-planks', tint: [.75, .6, .45], grime: .8, wet: .4 }, { scan: 'metal-sheet', tint: [.5, .62, .6], grime: .9, wet: .4 }, { scan: 'roof-tin', tint: [.6, .62, .6], grime: .9, wet: .4 }, { scan: 'wood-planks', tint: [.55, .5, .45], grime: .9, wet: .4 }];
const GLOWS = [[1, .5, .18], [1, .62, .3], [.55, .8, 1], [1, .38, .14]] as const, DIM: Paint = { scan: 'plain', tint: [.03, .034, .04], wet: .6 };
/** the mask painter's awning at the theatre's bare wall: its middle, how high its upper edge; and his one lamp under it */
const PAINTER = { s: 7.1, high: 2.85, lamp: [7.05, 2.12, .62] } as const;
const stall = (b: Block): void => {
  b.draw('awning', spot(PAINTER.s, .06, PAINTER.high), ALONG.turn, { seed: 12, wide: 3.6, reach: 1.45, cloth: 'teal' }); const [s, up, q] = PAINTER.lamp, w = b.walls;
  w.at(spot(0, 0), ALONG.turn, () => { w.tube([[s, up + .5, .04], [s, up + .56, q * .6], [s, up + .3, q], [s, up + .14, q]], .014, IRON, 5); w.tube([[s, up, q], [s, up + .14, q]], .15, SHADE, 10, true); w.tube([[s, up - .06, q], [s, up + .02, q]], .045, { scan: 'plain', tint: [1, .76, .46], glow: .9 }, 8, true); w.lamp({ at: [s, up - .14, q + .05], colour: [1, .74, .46], power: 17, reach: 4, kind: 'lamp' }); });
};
/** From the last post of the south steps' rail along the floor's edge, behind whoever stands at the tailor's table, and across the terrace's south end to the rail on its kerb: there was none, and he stepped down on to a
 *  ledge from which no way leads back. Not in the plan: the terrace's free way ends at this very corner, and a front would stand in it */
const END: readonly V3[] = [[177.9, 192, 65.89], [177, 192, 66.15], [176.5, 192, 65], spot(31.64, 8.12), /* (the noodle cook has his back to it after mission 6) */ spot(31.64, 11.7)];
const own = (b: Block, down: boolean): void => {
  handrail(b.walls, END, { every: 1.6, paint: IRON });
  const w = b.walls, on = (s: number, q: number, up: number): V3 => { const [x, y, z] = spot(s, q, up); return [x, y, z]; };
  for (const [k, [s0, s1, q0, q1]] of [...FLOORS, STRIP].entries()) { const up = k < FLOORS.length ? .02 : .008; w.quad(on(s0, q1, up), on(s1, q1, up), on(s1, q0, up), on(s0, q0, up), SLABS, { uv: [[s0, -q1], [s1, -q1], [s1, -q0], [s0, -q0]] }); }
  drawCrack(w); { const [s0, s1, q0, q1] = BETWEEN; w.quad(on(s0, q1, .012), on(s1, q1, .012), on(s1, q0, .012), on(s0, q0, .012), SLABS, { uv: [[s0, -q1], [s1, -q1], [s1, -q0], [s0, -q0]] }); }
  w.at(on(0, 0, 0), ALONG.turn, () => {
    for (const [s0, s1, q0, q1, high] of down ? SKIRTS.slice(2) : SKIRTS) w.box([s0, -.1, q0], [s1, high, q1], SKIRT, { bevel: .02 });
    if (!down) for (const [s0, s1, q0, q1, high] of STOOP) w.box([s0, -.1, q0], [s1, high, q1], STONE, { bevel: .02 });
    for (const [s0, s1, q0, q1, y0, y1] of LINK) w.box([s0, y0, q0], [s1, y1, q1], SKIRT, { bevel: .03 });
    for (const [s0, s1, q0, q1] of BOARDS) { const along = q1 - q0 > s1 - s0, n = Math.round((along ? s1 - s0 : q1 - q0) / .2), wide = (along ? s1 - s0 : q1 - q0) / n; for (let i = 0; i < n; i++) { const a = i * wide + .004, b1 = (i + 1) * wide - .004, sag = ((i * 5) % 3) * .004; w.box(along ? [s0 + a, -.06, q0] : [s0, -.06, q0 + a], along ? [s0 + b1, -LOW - sag, q1] : [s1, -LOW - sag, q0 + b1], BOARD, { shift: i }); } }
    for (const [s0, s1] of PIERS) w.box([s0, .6, 4.3], [s1, 56, 4.57], PIER);
    // the hoarding: posts, and between them whatever was at hand
    for (const [k, [s0, q0, s1, q1]] of HOARDING.entries()) { const long = Math.hypot(s1 - s0, q1 - q0), n = Math.max(1, Math.round(long / 1.08)), wide = long / n; w.at([s0, 0, q0], Math.atan2(-(q1 - q0), s1 - s0) * 180 / Math.PI, () => {
      if (k === 0) { through(w, long, IRON, SHEETS); return; }
      for (let i = 0; i < n; i++) { const r = ((i * 37 + k * 53 + 11) % 97) / 97, high = 3.25 + r * .5; w.box([i * wide + .01, .03, -.025], [(i + 1) * wide - .01, high, .025], SHEETS[(i * 3 + k) % SHEETS.length]!, { shift: i + k * 7 }); }
      for (let i = 0; i <= n; i += 2) for (const z of [-.08, .08]) w.tube([[i * wide, 0, z], [i * wide, 3.55, z]], .035, IRON, 6);
      for (const y1 of [.5, 1.75, 3]) for (const z of [-.08, .08]) w.tube([[0, y1, z], [long, y1, z]], .025, IRON, 6);
    }); }
    // on the widest one a window to each floor, its sill, here and there a cooler, and two pipes from the roof down
    for (let i = 0; i < 17; i++) { const y = 4.7 + i * 3.02, on = (i * 7) % 5 < 2; w.box([27.3, y - .06, 4.57], [28.12, y + 1.26, 4.61], IRON); w.box([27.36, y, 4.6], [28.06, y + 1.2, 4.625], on ? { scan: 'plain', tint: [...GLOWS[i % 4]!], glow: .55 } : DIM); w.box([27.68, y, 4.61], [27.74, y + 1.2, 4.64], IRON); w.box([27.24, y - .14, 4.57], [28.18, y - .05, 4.74], PIER, { bevel: .01 }); if (i % 3 === 1) w.box([27.42, y - .66, 4.6], [28, y - .2, 4.95], { scan: 'metal-sheet', tint: [.7, .7, .66], grime: .8, wet: .4 }, { bevel: .02 }); }
    for (const x of [27.04, 27.16]) w.tube([[x, .6, 4.63], [x, 55, 4.63]], .045, IRON, 6);
    { const [s, q] = TURN; w.tube([[s, 3.2, q], [s + .4, 3.32, q], [s + .55, 3.1, q]], .018, IRON, 5); w.tube([[s + .55, 3.1, q], [s + .55, 2.96, q]], .17, SHADE, 10, true); w.tube([[s + .55, 2.89, q], [s + .55, 2.97, q]], .05, { scan: 'plain', tint: [1, .76, .44], glow: .9 }, 7, true); w.lamp({ at: [s + .7, 2.75, q], colour: [1, .7, .4], power: 38, reach: 9, kind: 'lamp' }); }
    { const [s, q] = OUTER; w.tube([[s, 3.3, q], [s + .5, 3.44, q], [s + .75, 3.2, q]], .018, IRON, 5); w.tube([[s + .75, 3.2, q], [s + .75, 3.05, q]], .17, SHADE, 10, true); w.tube([[s + .75, 2.98, q], [s + .75, 3.06, q]], .05, { scan: 'plain', tint: [1, .76, .44], glow: .9 }, 7, true); w.lamp({ at: [s + 1.1, 2.8, q], colour: [1, .7, .4], power: 44, reach: 12, kind: 'lamp' }); }
    for (const [s, q] of WORK) { w.tube([[s, 3.4, q], [s, 3.52, q - .45], [s, 3.3, q - .6]], .018, IRON, 5); w.tube([[s, 3.3, q - .6], [s, 3.16, q - .6]], .17, SHADE, 10, true); w.tube([[s, 3.09, q - .6], [s, 3.17, q - .6]], .05, { scan: 'plain', tint: [1, .76, .44], glow: .9 }, 7, true); w.lamp({ at: [s, 2.95, q - .75], colour: [1, .7, .4], power: 38, reach: 10, kind: 'lamp' }); }
    for (const [s, q, side] of down ? BULBS.slice(2, 3) : BULBS) { const x = s + side * .55; w.tube([[s, 3.5, q], [x, 3.62, q], [x, 3.4, q]], .016, IRON, 5); w.tube([[x, 3.4, q], [x, 3.26, q]], .17, SHADE, 10, true); w.tube([[x, 3.19, q], [x, 3.27, q]], .05, { scan: 'plain', tint: [1, .76, .44], glow: .9 }, 7, true); w.lamp({ at: [x + side * .15, 3.05, q], colour: [1, .7, .4], power: 34, reach: 9, kind: 'lamp' }); }
  });
  // washing across the lane, over its last shutter: behind that stands the plain city (in the city's metres, so outside the frame of the wall: in it the wire and the pegs went to twice their place, 24 m outside the cube)
  for (const [i, [off, up]] of ([[1.1, 4.5], [1.7, 5.7], [2.4, 6.9], [3.2, 8.1]] as const).entries()) { const from = spot(-33 + off * .98, -22.4 + off * .2, up), to = spot(-31.7 + off * .98, -29.4 + off * .2, up + .15); b.draw('line', from, 0, { seed: 31 + i * 7, to: [to[0] - from[0], .15, to[2] - from[2]] }); }
  for (const [x, y, z, turn, i] of lit) w.at([x!, y!, z!], turn!, () => { w.box([-.6, -.75, 0], [.6, .75, .03], IRON); w.box([-.52, -.67, .03], [.52, .67, .05], { scan: 'plain', tint: [...GLOWS[i!]!], glow: .22 }); });
  // (the decks a little lower: the street's own wet paving lies on them)
  again(b, bodies.rows.map((r) => (r[0] === 1 ? r.map((v, i) => (i === 2 ? v - 0.03 : v)) : r)), () => []);
  for (const [i, [s0, from0, s1, q1, lo, hi]] of GABLES.entries()) {
    if (down && i < 2) continue; const q0 = down && i === 3 ? -.38 : from0; const [x0, y, z0] = spot(s0, q0), [x1, , z1] = spot(s1, q1);
    // (where one walks along it, nothing stands out into the way at a man's height: he would go through it)
    const by = lo === 0 ? { walls: b.walls, hang: (...a: Parameters<Block['hang']>) => { if (a[1][1] > y + 2.4 || !DEEP.has(a[0])) b.hang(...a); } } as Block : b; facade(by, { left: [x0, z0], right: [x1, z1], from: y + lo, top: y + hi, seed: 410 + i, /* (on the small house's roof he walks, roofs.ts, and on the neighbour's, roof-homes.ts: no tank or aerial of the kit's stands there) */ bare: i === 2 || i > 3 });
    // (the plain city's wall stands 2 cm behind it and would look through its windows: dark glass before that)
    w.at([x0, y, z0], Math.atan2(-(z1 - z0), x1 - x0) * 180 / Math.PI, () => { w.box([.02, lo + .05, -.016], [Math.hypot(x1 - x0, z1 - z0) - .02, hi - 1.5, -.008], DIM); });
  }
};

/** the rail before the gap at the theatre's south side is drawn by the plan (terrace.ts), and is new: the city has nothing there to hold him */
const rail = (): Solid => { const [x0, y, z0] = spot(23.1, .1), [x1, , z1] = spot(28.4, 4.48), t = Math.atan2(-(z1 - z0), x1 - x0); return { x: (x0 + x1) / 2, y: y + .55, z: (z0 + z1) / 2, hx: Math.hypot(x1 - x0, z1 - z0) / 2, hy: .55, hz: .05, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall' }; };

/** The stair tower's well, 2.8 m deep and bare, and behind it the plain city: a hoarding of tin and boards along it, and across the yard behind the tower. From s, q to s, q */
const HOARDING = [[-21.48, 8.7, -19.2, -4.2], [-21.45, 8.66, -24.93, 7.62], [-19.25, -4.2, -18.85, -5.3], /* before the pale parapet at the north end, and round to the small house */ [-29.3, 12.05, -16.95, 13.95], [-16.95, 13.95, -16.2, 8.15]] as const;
/** (as high as its sheets are: nothing unseen goes on above them) */ const TALL = 3.5;
const well = (): Solid[] => HOARDING.flatMap(([s0, q0, s1, q1], i): Solid[] => { const [x0, y, z0] = spot(s0, q0), [x1, , z1] = spot(s1, q1), t = Math.atan2(-(z1 - z0), x1 - x0); const panel: Solid = { x: (x0 + x1) / 2, y: y + TALL / 2 - 1, z: (z0 + z1) / 2, hx: Math.hypot(x1 - x0, z1 - z0) / 2, hy: TALL / 2 + 1, hz: .1, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall' }; return i === 0 ? threshold(panel) : [panel]; });
/** The rails that the kit draws and the city has not: the kerbs by hand, and what leads one rail on to the next. As high as the city's own: he can climb over
 *  one, and back, but nobody walks through it on to the ledge outside. (`the gap beside it` is `rail` above) */
export const kerbs = (): Solid[] => [TERRACE_PLAN, ...MORE].flatMap((p) => [...p.fronts.filter((f) => f.kind === 'rail' && (f.id!.startsWith('kerb') || f.id === '15.340' || /* (nor has it those of the south steps) */ p.id === SOUTH_STEPS.id)), ...joinRails(p)]).concat(END.slice(1).map((q, i): Front => ({ id: `end ${i}`, kind: 'rail', left: [END[i]![0], END[i]![2]], right: [q[0], q[2]], foot: [END[i]![1], q[1]], top: q[1], deep: 0, doors: [] }))).map(({ left: [x0, z0], right: [x1, z1], foot }): Solid => { const t = Math.atan2(-(z1 - z0), x1 - x0); return { x: (x0 + x1) / 2, y: (foot[0] + foot[1]) / 2 + .56, z: (z0 + z1) / 2, hx: Math.hypot(x1 - x0, z1 - z0) / 2 + .03, hy: .56, hz: .07, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall' }; });
/** Over each rail with the gorge behind it an unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`): one jump took him over. Rope and
 *  umbrella pass. (`the gap beside it` drops nowhere, and something is hidden behind it) */
export const guards = (plan: StreetPlan): Solid[] => [plan, LANE_PLAN, SOUTH_STEPS].flatMap((p) => [...p.fronts.filter((f) => f.kind === 'rail' && f.id !== 'the gap beside it'), ...joinRails(p)]).map(({ left: [x0, z0], right: [x1, z1], foot }): Solid => {
  const t = Math.atan2(-(z1 - z0), x1 - x0), low = Math.min(...foot) + 1.1, high = Math.max(...foot) + 8; return { x: (x0 + x1) / 2, y: (low + high) / 2, z: (z0 + z1) / 2, hx: Math.hypot(x1 - x0, z1 - z0) / 2 + .06, hy: (high - low) / 2, hz: .06, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, tone: 'wall', edge: -1 };
});
/** the floor over the gap before the stair tower, and its kerb */
/** the three steps up to the side door */
const stoop = (): Solid[] => STOOP.map(([s0, s1, q0, q1, high]): Solid => { const [x, y, z] = spot((s0 + s1) / 2, (q0 + q1) / 2, high / 2), t = ALONG.turn * Math.PI / 360; return { x, y, z, hx: (s1 - s0) / 2, hy: high / 2, hz: (q1 - q0) / 2, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, tone: 'floor' }; });
/** Paving that is drawn and that neither city nor hill holds (tools/zone/rails.mjs --floors): beside the small house, over the stair inside the tower; before the
 *  hoarding there; the end of the south steps. The last runs under the rock along the lane, where nobody gets. From, to, near, far, how high; the last in the lane's frame */
const HELD = [[-22.9, -20.6, -2, 4, .02], [-25, -22.8, 6.4, 7.6, .02], [39.7, 40.7, 9.9, 12.5, .27]] as const, UNDER_ROCK = [-8.4, 20, 3.2, 7.1] as const;
const held = (): Solid[] => {
  const slab = ([x, y, z]: V3, degrees: number, long: number, deep: number): Solid => { const t = degrees * Math.PI / 360; return { x, y: y - .08, z, hx: long / 2, hy: .08, hz: deep / 2, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, tone: 'floor' }; };
  const [s0, s1, q0, q1] = UNDER_ROCK; return [...[...HELD, ...BOARDS.map(([a, b, c, d]) => [a, b, c, d, -LOW] as const)].map(([a, b, c, d, up]) => slab(spot((a + b) / 2, (c + d) / 2, up), ALONG.turn, b - a, d - c)), slab(inLane((s0 + s1) / 2, (q0 + q1) / 2, 0), LANE_TURN, s1 - s0, q1 - q0)];
};
const link = (): Solid[] => LINK.map(([s0, s1, q0, q1, y0, y1], i): Solid => { const [x, y, z] = spot((s0 + s1) / 2, (q0 + q1) / 2, (y0 + y1) / 2), t = ALONG.turn * Math.PI / 360; return { x, y, z, hx: (s1 - s0) / 2, hy: (y1 - y0) / 2, hz: (q1 - q0) / 2, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, tone: i ? 'wall' : 'floor' }; });

/** The hill behind the theatre, bare once it is gone (measured in city 54ab8281, half a metre over the paving). Over the lane, which has rock of its own, it begins higher up */
const HILL: Face = {
  line: ([[26, -9], [22, -10.7], [18, -12.4], [14, -14.05], [10, -15.5], [6, -17], [2, -18.3], [-2, -19.7], [-6, -20.9], [-10, -22.1], [-14, -23.2]] as const).map(([s, q]) => { const [x, , z] = spot(s, q); return [x, z] as const; }),
  foot: 192.5, lean: [-ALONG.out[0] * .059, -ALONG.out[1] * .059], low: 192, high: 250, seed: 61, open: ([x, , z], top) => top < 205 && spot(1, 0)[0] * ALONG.u[0] + spot(1, 0)[2] * ALONG.u[1] > x * ALONG.u[0] + z * ALONG.u[1],
};

/** The rock beside the kitchens' lane, from the wall opposite the passage to the first house across the drop. The kit puts its rock behind its line, and there the city's own
 *  land stands before it, which no lamp lights: a black hole 12 m long. Measured like the hill; both ends run in behind their walls */
const LANE_ROCK: Face = {
  line: ([[1.4, 5.2], [2.6, 4.85], [4, 4.75], [6, 4.95], [8, 5], [10, 5.15], [12, 5.3], [13.2, 5.45], [14.2, 5.9], [15.2, 6.4]] as const).map(([s, q]) => { const [x, , z] = inLane(s, q); return [x, z] as const; }),
  foot: 192, lean: [.8588 * .057, -.5123 * .057], low: 192, high: 218, seed: 23,
};

/** The kit's two strong lamps over the middle of the way washed the theatre's wall in one flat orange. Here they are weaker and paler, and the small ones on the
 *  wall itself short: a warm pool under each, and dark plaster between them. (At 34 and 5 m, with the two of the great sign at 60, the pools ran into one white wall) */
const pools = (lamps: readonly Lamp[]): Lamp[] => lamps.map((l): Lamp => {
  if (l.power > 100) return { ...l, power: 20, colour: [1, .8, .6] }; if (l.kind === 'sign' && l.power === 60) return { ...l, power: 26 };
  const dx = l.at[0] - ALONG.at[0], dz = l.at[2] - ALONG.at[1], q = dx * ALONG.out[0] + dz * ALONG.out[1]; return l.power === 20 && l.reach === 7 && q < .8 ? { ...l, power: 17, reach: 3.8, colour: [1, .66, .36] } : l;
});

/** does the theatre lie there? The worker is told what is finished, as the page is */
export const lies = (): boolean => settledBy().includes(card.after!.mission);
export const planNow = (): StreetPlan => (lies() ? FALLEN_PLAN : TERRACE_PLAN);
export const shapes: Shapes = () => {
  const down = lies() ? fallen() : null, plan = planNow(); let b!: Block;
  const theatre = down ? null : theatreOf(plan, { hall: true }), { look, lamps, prints, solids } = streetShapes(plan, (block) => { b = block; theatre?.(block); own(block, !!down); lowRoof(block); roofHomes(block); trade(block, !!down); if (!down) beams(block); if (down) { down.draw(block); strewn(block.walls); } else { stairhead(block); stall(block); } });
  for (const [f, rows] of down ? [[HILL, 7], [LANE_ROCK, 3]] as const : [[LANE_ROCK, 3]] as const) { rockface(look.rock, f); look.lens = [...(look.lens ?? []), ...rockLens(f, rows).map((q) => ({ ...q, yaw: 2 * Math.atan2(q.rot.y, q.rot.w) }))]; }
  if (!down) prints.push(...headSigns());
  for (const more of MORE) {
    const { pieces, solids: walls } = dress(more); for (const p of pieces) build(p, b, look.wet, prints);
    hangByHand(more.id, b); solids.push(...walls.map((q) => ({ ...q, yaw: q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0 })), ...handSolids(more.id));
  }
  // (the houses, floors and rails are the city's: only what stands on the ground is added)
  const stands = [...[plan, ...MORE].map((p) => p.id), ...setsNow(!!down)].flatMap(handSolids).map((q): Solid => ({ x: q.x, y: q.y, z: q.z, hx: q.hx, hy: q.hy, hz: q.hz, rot: { x: 0, y: Math.sin(q.yaw / 2), z: 0, w: Math.cos(q.yaw / 2) }, tone: 'wall' }));
  return { look, lamps: down ? lamps : pools(lamps), prints, solids, ground: { solids: [...stands, ...rack(), ...roofSolids(), ...roofHomeSolids(), ...link(), ...held(), ...crackSolids(), ...well(), ...kerbs(), ...guards(plan), ...(down ? down.solids : [headSolid(), rail(), ...stoop()])] } };
};
