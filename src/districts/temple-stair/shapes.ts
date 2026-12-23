// The shapes of the western stair and of the stepped bridge to it, for a worker (src/zone/city/shapes.ts): worn concrete, tiles and iron with a lamp over every landing, ribbed plate on two
// girders for the bridge, and granite over the bare rock at 180.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import { painted } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { far, FLIGHTS, HALF, LANDINGS, LOW, N, near, on, PAVED, POSTS, S0, S1, solids, STREET, TOP, treads, TURN, WEST } from './plan';

export const PLAN: StreetPlan = { id: 'temple-stair', seed: 24212, bare: true, way: [{ at: [-103.3, TOP, -34.9], free: 4 }, { at: [WEST.at[0], TOP, WEST.at[2]], free: 4 }], fronts: [] };
const PLATE: Paint = { scan: 'metal-sheet', tint: [.9, .92, .88], metal: .25, wet: .55, grime: .7 }, FRAME = painted([.24, .07, .04], { wet: .7, grime: .9 }), NOSE = painted([.42, .27, .03], { wet: .5 }), STONE: Paint = { scan: 'paving-granite', tint: [.66, .64, .62], wet: .8, grime: .8 };
const PIPE = painted([.2, .17, .14], { wet: .6, grime: 1 }), BLIND = painted([.16, .24, .22], { wet: .5, grime: 1 }), DOOR = painted([.3, .09, .05], { wet: .5, grime: .8 }), BOX = painted([.34, .35, .32], { wet: .5, grime: 1 }), TILE: Paint = { scan: 'tile-worn', tint: [.62, .74, .68], wet: .7, grime: 1 }, CLOTH = painted([.5, .16, .06], { wet: .3, grime: .7 });
/** Two walls of the homes one walks close by, which the city leaves bare. In their own measure: x along the wall, z out of it; `turn` lays z on its outward side */
const WALLS = { turn: 60.9, shop: [-101.97, STREET, -37.36] as V3, home: [-102.77, TOP, -38.97] as V3 } as const;
/** a rain pipe with its clamps, and a meter with its wire */
const pipe = (s: Shape, x: number, high: number): void => { s.tube([[x, 0, .1], [x, high, .1]], .055, PIPE, 7); for (let h = .5; h < high; h += 1.6) s.box([x - .09, h, 0], [x + .09, h + .05, .17], PIPE); };
const meter = (s: Shape, x: number, h: number): void => { s.box([x - .15, h, 0], [x + .15, h + .4, .2], BOX, { bevel: .015 }); s.tube([[x, h + .4, .05], [x + .03, 3.1, .04]], .014, FRAME, 4); };
function fronts(s: Shape): void {
  // a workshop, shut for the night: tiles to the hip, two blinds under one box, an awning
  s.at(WALLS.shop, WALLS.turn, () => {
    s.box([-2.78, 0, 0], [2.78, 1.05, .035], TILE); s.box([-2.78, 1.05, 0], [2.78, 1.1, .06], FRAME); for (const x of [-2.66, 2.66]) pipe(s, x, 3.9); meter(s, 0, 1.4); meter(s, 0, 1.9);
    for (const [a, b] of [[-2.3, -.35], [.35, 2.3]] as const) {
      s.box([a - .1, 0, 0], [a, 2.62, .13], FRAME); s.box([b, 0, 0], [b + .1, 2.62, .13], FRAME); s.box([a - .1, 2.4, 0], [b + .1, 2.72, .36], BLIND, { bevel: .03 });
      for (let k = 0; k < 20; k++) s.box([a, .02 + k * .12, 0], [b, .02 + (k + 1) * .12, .065 + (k % 2) * .018], BLIND, { skip: 'z' }); s.box([(a + b) / 2 - .12, .3, .06], [(a + b) / 2 + .12, .36, .13], FRAME);
    }
    s.tube([[-2.7, 3.12, .06], [0, 3.04, .07], [2.7, 3.12, .06]], .02, FRAME, 5);
  });
  // somebody's front door on the roof: a step, a folding grille before the door, a cloth roof over it, a cooler on its brackets
  s.at(WALLS.home, WALLS.turn, () => {
    s.box([-1.78, 0, 0], [1.78, .5, .03], TILE); pipe(s, 1.68, 5.6); meter(s, -1.35, 1.5);
    s.box([-.95, 0, 0], [.35, .12, .5], STONE, { bevel: .02 }); s.box([-.85, .12, 0], [-.75, 2.3, .12], FRAME); s.box([.15, .12, 0], [.25, 2.3, .12], FRAME); s.box([-.85, 2.22, 0], [.25, 2.32, .12], FRAME); s.box([-.75, .12, 0], [.15, 2.22, .05], DOOR);
    for (let k = 0; k <= 8; k++) s.tube([[-.75 + k * .1125, .14, .1], [-.75 + k * .1125, 2.2, .1]], .011, FRAME, 4); for (const h of [.6, 1.2, 1.8]) s.box([-.75, h, .085], [.15, h + .03, .115], FRAME);
    s.quad([-1.05, 2.42, .85], [.45, 2.42, .85], [.45, 2.78, .02], [-1.05, 2.78, .02], CLOTH); s.quad([-1.05, 2.4, .85], [-1.05, 2.76, .02], [.45, 2.76, .02], [.45, 2.4, .85], CLOTH); for (const x of [-1.05, .45]) s.tube([[x, 2.4, .85], [x, 2.1, .02]], .016, FRAME, 4);
    s.box([.75, 3.2, .12], [1.5, 3.75, .48], BOX, { bevel: .03 }); for (const x of [.85, 1.4]) s.tube([[x, 3.18, .46], [x, 3.18, 0], [x, 2.9, 0]], .018, FRAME, 4);
  });
}
const FAR = Math.max(far(HALF), far(-HALF)), rise = (s: number): number => LOW + (Math.min(S1, Math.max(S0, s)) - S0) / (S1 - S0) * (STREET - LOW);
/** ribbed treads between two girders, with struts to the stair's northern pier and a tie across at every eighth step */
function bridge(s: Shape): void {
  const slab = (a: (q: number) => [number, number], y: number, deep: number): void => { const n = 10; for (let i = 0; i < n; i++) { const a0 = -HALF + 2 * HALF * i / n, a1 = a0 + 2 * HALF / n, [p0, p1] = a(a0), [q0, q1] = a(a1), c = [on(p0, a0, y), on(p1, a0, y), on(q1, a1, y), on(q0, a1, y)] as const, d = c.map(([x, , z]): V3 => [x, y - deep, z]); s.quad(c[0], c[3], c[2], c[1], PLATE); s.quad(d[0]!, d[1]!, d[2]!, d[3]!, FRAME); s.quad(c[1], c[2], d[2]!, d[1]!, FRAME); s.quad(c[3], c[0], d[0]!, d[3]!, FRAME); } };
  slab((a) => [near(a), S0], LOW, .06); slab((a) => [S1, far(a)], STREET, .06);
  s.at(on(0, 0), TURN, () => {
    for (const q of treads()) { s.box([q.s0 - .02, q.y - .045, -HALF + .1], [q.s1, q.y, HALF - .1], PLATE); s.box([q.s0 - .02, q.y, -HALF + .1], [q.s0 + .015, q.y + .004, HALF - .1], NOSE, { skip: 'y' }); }
  });
  for (const a of [-HALF, HALF]) {
    const line = (up: number): V3[] => [near(a) + .05, S0, S1, far(a) - .05].map((q) => on(q, a, rise(q) + up)); for (const up of [-.42, -.02]) s.tube(line(up), .055, FRAME, 6);
    for (let q = near(a) + .3, i = 0; q < far(a) - .5; q += .62, i++) s.tube([on(q, a, rise(q) + (i % 2 ? -.42 : -.02)), on(q + .62, a, rise(q + .62) + (i % 2 ? -.02 : -.42))], .022, FRAME, 4);
  }
  for (let i = 1; i < 5; i++) { const q = FAR * i / 5 - .6; s.tube([on(q, -HALF, rise(q) - .42), on(q, HALF, rise(q) - .42)], .04, FRAME, 5); }
  // two struts down to the pier's end, and hangers of wire up to the ledge over it
  for (const a of [-.9, .9]) s.tube([on(5.4, a, rise(5.4) - .42), [-100.35, 157.2, -40.35]], .06, FRAME, 6); s.box([-100.75, 156.9, -40.75], [-99.95, 157.5, -39.95], FRAME, { bevel: .03 });
}
export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); bridge(climb); fronts(climb); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z], top);
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, ({ walls: s }) => { for (const [x, y, z, turn] of POSTS) s.at([x, y, z], turn, () => yardLamp(s)); });
  // (counted round so that it faces up: src/districts/station-road/along.ts lays its paving the same way)
  for (const q of PAVED) { const turns = q.reduce((n, [x, z], i) => { const [u, v] = q[(i + 1) % q.length]!; return n + x * v - u * z; }, 0), [a, b, c, d] = (turns > 0 ? [...q].reverse() : q).map(([x, z]): V3 => [x, TOP + .02, z]) as [V3, V3, V3, V3]; look.wet.quad(a, b, c, d, STONE, { normal: [0, 1, 0], uv: [a, b, c, d].map(([x, , z]) => [x, -z] as const) as never }); }
  look.shapes['the western stair'] = climb;
  return { look, prints, solids: more, lamps: [...lamps, ...climb.lamps], ground: { solids: [...more.map((q) => ({ ...q, tone: 'wall' as const })), ...solids()] } };
};
export const STEPS = N;
