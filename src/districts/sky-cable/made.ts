// The sky cable's own shapes: the cabin with its red rails, gold edges, paper lamps and a roof like a boat turned over; its gates; at both ends the boards, the frame and the wheel; and the cable.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { painted, plain } from '../../look/things/make';
import { over } from '../engine-row/edge';
import { ROAD, gap } from '../engine-row/where';
import { block, on, type Deck } from '../mill-roofs/plan';
import { CABIN, LINE, ROW, TEA, TURN } from './where';

const RED = painted([.42, .035, .02], { wet: .5 }), GOLD = plain([.78, .55, .2], { metal: 1, wet: .8 }), IRON: Paint = { scan: 'metal-green', tint: [.3, .42, .38], wet: .7, grime: .7 }, ROPE = plain([.16, .16, .17], { metal: .8, wet: .6 }), BOARDS: Paint = { scan: 'wood-planks', tint: [1.5, 1.08, .74], wet: .3, grime: .35 };
const ROOF: Paint = { scan: 'metal-green', tint: [.36, .74, .62], wet: .5, grime: .45 }, UNDER: Paint = { scan: 'wood-planks', tint: [1.9, .5, .3], wet: .3, grime: .3 }, PAPER = plain([1, .62, .28], { glow: .42 }), CLOTH = plain([.62, .12, .08], { grime: .2 });
const { hx, hz, high, rail, gate: G, cable, sill } = CABIN, WARM = [1, .66, .34] as const, WIDE = 1.25;

/** a paper lamp that hangs from there */
function lamp(s: Shape, [x, y, z]: V3, r = .15): void {
  const top = y - .21, foot = top - r * 2.3, k = r * .62; s.tube([[x, y, z], [x, y - .16, z]], .008, IRON, 4); s.box([x - k, top, z - k], [x + k, y - .16, z + k], GOLD, { bevel: .01 }); s.box([x - r, foot, z - r], [x + r, top, z + r], PAPER, { bevel: r * .55 });
  s.box([x - k, foot - .05, z - k], [x + k, foot, z + k], GOLD, { bevel: .01 }); s.tube([[x, foot - .05, z], [x, foot - .29, z]], .018, RED, 5);
}
/** a rail from there to there, as high as one's waist: gold where the hand lies, red bars one sees the city through */
function rails(s: Shape, a: V3, b: V3, top: number = rail): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / .19)), p = (k: number, up: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + up, a[2] + (b[2] - a[2]) * k];
  s.tube([p(0, top), p(1, top)], .038, GOLD, 8, true); for (const y of [.08, top - .17]) s.tube([p(0, y), p(1, y)], .022, RED, 6, true);
  for (let i = 0; i <= n; i++) s.tube([p(i / n, .06), p(i / n, i % 3 ? top - .17 : top)], i % 3 ? .011 : .02, RED, 5);
}
export function cabin(): Shape {
  const s = new Shape();
  s.box([-hx - .05, -.09, -hz - .02], [hx + .05, 0, hz + .02], BOARDS, { bevel: .015 }); for (const x of [-1.15, 0, 1.15]) s.box([x - .07, -.24, -hz], [x + .07, -.09, hz], IRON); for (const z of [-hz + .1, 0, hz - .1]) s.box([-hx, -.32, z - .06], [hx, -.2, z + .06], IRON);
  for (const e of [-1, 1]) s.box([e * (hx + .045) - .025, -.13, -hz - .04], [e * (hx + .045) + .025, .05, hz + .04], GOLD, { bevel: .01 });
  for (const x of [-hx, hx]) {
    rails(s, [x, 0, -hz], [x, 0, hz]); const g = Math.sign(x) * G;
    for (const z of [-hz, hz]) { s.tube([[x, -.1, z], [x, rail + .02, z]], .055, RED, 8, true); s.box([x - .08, .02, z - .08], [x + .08, .16, z + .08], GOLD, { bevel: .015 }); rails(s, [g, 0, z], [x, 0, z]); s.tube([[g, 0, z], [g, rail + .06, z]], .032, GOLD, 7, true); }
  }
  // the seats, with a cloth over them
  for (const [x, a, b] of [[1.4, -2.1, .3], [-1.4, -.3, 2.1]] as const) { s.box([x - .25, .37, a], [x + .25, .43, b], BOARDS, { bevel: .015 }); s.box([x - .235, .43, a + .1], [x + .235, .455, b - .1], CLOTH, { bevel: .01 }); for (const z of [a + .12, b - .12]) s.box([x - .21, 0, z - .03], [x + .21, .37, z + .03], RED); }
  return s;
}
/** Its posts above the rail, its roof, tin that bends over with red boards under it and eaves that turn up at the corners, the lamps, and what it hangs on: a shape of its own, for it goes while the lens is up there (ride.ts) */
export function lid(): Shape {
  const s = new Shape(), w = hx + .32, l = hz + .42, E = high + .02;
  for (const x of [-hx, hx]) for (const z of [-hz, hz]) { s.tube([[x, rail, z], [x, E, z]], .055, RED, 8, true); s.box([x - .08, E - .22, z - .08], [x + .08, E - .08, z + .08], GOLD, { bevel: .015 }); }
  const N = 8, M = 6, over = (u: number, v: number): V3 => [u * w, E + .46 * (1 - u * u) * (1 - .35 * v * v) + Math.abs(u) ** 3 * Math.abs(v) ** 4 * .2, v * l], k = (i: number, n: number): number => -1 + 2 * i / n;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = [over(k(i, N), k(j + 1, M)), over(k(i + 1, N), k(j + 1, M)), over(k(i + 1, N), k(j, M)), over(k(i, N), k(j, M))] as const, low = q.map(([x, y, z]): V3 => [x, y - .05, z]); s.quad(q[0], q[1], q[2], q[3], ROOF); s.quad(low[1]!, low[0]!, low[3]!, low[2]!, UNDER); }
  for (const e of [-1, 1]) {
    s.tube(Array.from({ length: 13 }, (_, i) => over(-1 + i / 6, e)), .045, GOLD, 6, true); s.tube(Array.from({ length: 13 }, (_, i) => over(e, -1 + i / 6)), .045, GOLD, 6, true);
    s.tube([[e * hx, E - .06, -hz], [e * hx, E - .06, hz]], .04, RED, 6, true); s.tube([[-hx, E - .06, e * hz], [hx, E - .06, e * hz]], .04, RED, 6, true);
  }
  for (const x of [-hx + .02, hx - .02]) for (const z of [-hz - .2, hz + .2]) lamp(s, [x, E + .02, z], .1); for (const z of [-1.25, 1.25]) lamp(s, [0, E + .34, z], .13);
  // what it hangs on: two arms to a carriage with four wheels
  for (const z of [-.75, .75]) s.tube([[0, E + .4, z], [0, cable - .02, z * .55]], .06, IRON, 8, true); s.box([-.05, cable - .16, -1.1], [.05, cable + .02, 1.1], IRON, { bevel: .02 }); for (const z of [-.95, -.4, .4, .95]) s.tube([[-.09, cable + .1, z], [.09, cable + .1, z]], .12, GOLD, 12, true);
  return s;
}
/** a gate, as wide as the opening, along x, its foot at 0 */
export function gate(): Shape { const s = new Shape(); rails(s, [-G + .05, 0, 0], [G - .05, 0, 0], rail - .02); return s; }

/** one landing. `v` 1: the cabin lies towards +z of it, -1: towards -z */
function landing(s: Shape, d: Deck, v: 1 | -1): void {
  const far = v * sill, a = Math.min(-v * .55, far), b = Math.max(-v * .55, far), leg = hx + .75, z = far + v * .1, beam = cable + .45;
  s.at([d.x, d.y, d.z], d.turn, () => {
    s.box([-WIDE, -.12, a], [WIDE, .012, b], BOARDS, { bevel: .015 }); for (const x of [-WIDE + .1, WIDE - .1]) { s.box([x - .07, -.34, a], [x + .07, -.12, b], IRON); s.tube([[x, -.3, far - v * .1], [x, -2.4, -v * .3]], .06, IRON, 6, true); }
    for (const e of [-1, 1]) {
      rails(s, [e * WIDE, 0, v * .12], [e * WIDE, 0, far - v * .02]); s.tube([[e * leg, -2.2, z], [e * leg, beam + .1, z]], .1, RED, 9, true); s.box([e * leg - .16, -.12, z - .16], [e * leg + .16, .4, z + .16], GOLD, { bevel: .03 });
      s.tube([[e * leg, -2, z], [e * WIDE, -1.5, -v * .1]], .07, IRON, 6, true); s.tube([[e * WIDE, -.06, z], [e * leg, -.06, z]], .06, IRON, 6, true); lamp(s, [e * (leg - .35), beam, z], .17); s.box([e * (leg + .3) - .06, beam - .05, z - .14], [e * (leg + .3) + .06, beam + .33, z + .14], GOLD, { bevel: .02 });
      s.lamp({ at: [e * (leg - .5), cable - .5, z - v * .3], colour: WARM, power: 26, reach: 9, kind: 'lamp' });
    }
    s.box([-leg - .3, beam, z - .11], [leg + .3, beam + .23, z + .11], RED, { bevel: .03 }); s.tube([[-.1, cable + .1, z], [.1, cable + .1, z]], .34, GOLD, 18, true); s.tube([[0, beam + .05, z], [0, cable - .1, z]], .05, IRON, 6);
  });
}
export function more(b: Block): void {
  const s = b.walls; landing(s, ROW, 1); landing(s, TEA, -1);
  // two strands: the thick one it hangs on, the thin one that pulls it
  const ends = [on(ROW, 0, sill + .1, cable + .12), on(TEA, 0, -sill - .1, cable + .12)] as const, [ox, , oz] = on({ ...ROW, x: 0, z: 0 }, .34, 0), run: V3[] = [ends[0], ...LINE.map(({ x, y, z }): V3 => [x, y + cable + .02, z]), ends[1]];
  s.tube(run, .042, ROPE, 6); s.tube(run.map(([x, y, z]): V3 => [x + ox, y + .38, z + oz]), .02, ROPE, 5);
}
/** The gate at a landing (0: Engine Row's, 1: the terraces'), shut. On Engine Row nobody leaps over a rail on foot (../engine-row/edge.ts), and neither over this */
export const barred = (i: number): Solid[] => { const d = i ? TEA : ROW, z = i ? -.06 : .06; return [block(on(d, 0, z, rail / 2), TURN, G + .3, rail / 2, .05), ...(i ? [] : [over(gap(-1), gap(1), ROAD + rail, -1)])]; };
/** the same over the rails beside the boards up there */
const beside = (): Solid[] => { const end = (e: number): readonly [number, number] => { const [x, , z] = on(ROW, e * WIDE, sill); return [x, z]; }; return [over(gap(-1), end(1), ROAD + rail, -1), over(end(-1), gap(1), ROAD + rail, -1)]; };
/** the boards, their rails and the frames' legs, for both landings */
export const ground = (): Solid[] => [...beside(), ...([[ROW, 1], [TEA, -1]] as const).flatMap(([d, v]): Solid[] => {
  const a = -v * .55, b = v * sill, leg = hx + .75;
  return [block(on(d, 0, (a + b) / 2, -.2), TURN, WIDE, .2, Math.abs(b - a) / 2, 'floor'), ...[-1, 1].flatMap((e) => [block(on(d, e * WIDE, v * (.12 + sill) / 2), TURN, .05, rail, (sill - .12) / 2), block(on(d, e * leg, v * (sill + .1)), TURN, .12, cable + .5, .12)])];
})];
