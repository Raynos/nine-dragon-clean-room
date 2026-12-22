// A small lorry of the railway yard: a round-nosed cab, a wooden bed with stakes, and what it carries. It stands; driving ones come later.
// Its origin is on the ground in the middle of its length, and it looks to +z. 6.3 m long, 2.1 m wide, 2.5 m high; about 5,000 triangles.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { BLACK, CHINA, INOX, PLANK, RUB, between, dye, p, painted, pick, plain, soft, wire, worn, type RGB } from '../../look/things/make';
import { basket, carton, plasticCrate } from '../../look/things/market';
import { wheel } from '../../look/things/work';
import { dice } from '../../look/stand/street';

export type Load = 'sacks' | 'crates' | 'canvas' | 'none';
export const LORRY = { long: 6.3, wide: 2.1, high: 2.5, /** the bed's floor, and its back edge (z) */ bed: .98, back: -3.1 } as const;
const PAINTS: readonly RGB[] = [[.035, .1, .075], [.05, .09, .17], [.2, .045, .03], [.17, .13, .06]];
const GLASS = plain([.03, .035, .04], { wet: 1 }), RUBBER = plain([.02, .02, .022], { wet: .35, grime: .9 }), CANVAS = p('concrete-plain', [.95, .85, .6], { grime: .9, wet: .4 }), LENS = plain([.8, .72, .55], { wet: .95, glow: .05 });
/** a rounded outline [z, y], drawn across the lorry from side to side */
const across = (s: Shape, outline: readonly (readonly [number, number])[], half: number, paint: Paint, at = 0): void => s.sweep(outline, [[at - half, 0, 0], [at + half, 0, 0]], paint, { ends: true, soft: false });
const bow = (z: number, y: number, q: number, from: number, to: number, n = 7): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [z + Math.cos(a) * q, y + Math.sin(a) * q]; });

export function lorry(s: Shape, o: { seed: number; load?: Load; /** its tail board hangs down, for loading */ open?: boolean; lit?: boolean }): void {
  const r = dice(o.seed * 97 + 5), skin = painted(PAINTS[o.seed % PAINTS.length]!, { wet: .75, grime: .55 }), rim = dye(skin, 1.5), W = 1.02, B = LORRY.bed, back = LORRY.back, front = .55;
  // the frame, axles and wheels
  for (const x of [-.42, .42]) s.box([x - .05, .55, back + .1], [x + .05, .72, 2.6], RUB, { bevel: .01 }); for (const z of [2.0, -1.95]) s.tube([[-.85, .44, z], [.85, .44, z]], .05, RUB, 8);
  for (const x of [-1, 1]) for (const [z, two] of [[2.0, false], [-1.95, true]] as const) for (const k of two ? [0, .24] : [0]) s.at([x * (.88 - k), .44, z], x * 90, () => { const q = .44; turned2(s, q, RUBBER); wheel(s, [0, 0, .035], .25, .12, rim, rim, 16); wheel(s, [0, 0, .11], .08, .06, RUB, INOX, 10); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; s.box([Math.cos(a) * .15 - .012, Math.sin(a) * .15 - .012, .09], [Math.cos(a) * .15 + .012, Math.sin(a) * .15 + .012, .115], INOX); } });
  // the cab: a back wall, a round roof, the windscreen leaning back
  across(s, [[.62, .7], [1.86, .7], [1.86, 1.5], [1.7, 2.16], ...bow(1.5, 2.12, .2, 10, 80, 4), ...bow(.86, 2.12, .22, 100, 170, 4), [.62, 2.1]], .93, skin);
  s.quad([-.8, 1.56, 1.862], [-.04, 1.56, 1.862], [-.04, 2.08, 1.735], [-.8, 2.08, 1.735], GLASS); s.quad([.04, 1.56, 1.862], [.8, 1.56, 1.862], [.8, 2.08, 1.735], [.04, 2.08, 1.735], GLASS); s.tube([[-.95, 2.2, 1.66], [.95, 2.2, 1.66]], .02, rim, 6);
  for (const x of [-1, 1]) { const X = x * .934, side: V3[] = [[X, 1.5, 1.68], [X, 1.5, .84], [X, 2.06, .84], [X, 2.06, 1.56]]; s.quad(...((x > 0 ? side : [...side].reverse()) as [V3, V3, V3, V3]), GLASS); s.tube([[x * .94, .86, .8], [x * .94, 2.1, .8]], .01, BLACK, 4); s.tube([[x * .94, .86, 1.74], [x * .94, 1.5, 1.74]], .01, BLACK, 4); s.tube([[x * .97, 1.34, .92], [x * .97, 1.34, 1.06]], .016, INOX, 6, true); s.tube([[x * .93, 1.62, 1.78], [x * 1.12, 1.7, 1.86], [x * 1.14, 1.86, 1.86]], .012, BLACK, 5); s.box([x * 1.14 - .07, 1.78, 1.86], [x * 1.14 + .07, 2, 1.885], BLACK, { bevel: .01 }); s.box([x * .85 - .18, .5, .8], [x * .85 + .18, .54, 1.4], RUB, { bevel: .01 }); }
  // the nose with its grille, the wings over the front wheels, lamps and bumper
  across(s, [[1.8, .72], [2.72, .72], [2.8, .86], ...bow(2.56, 1.18, .24, 0, 80, 6), [1.8, 1.5]], .52, skin); for (let i = 0; i < 8; i++) s.box([-.36, .84 + i * .06, 2.795], [.36, .862 + i * .06, 2.83], INOX, { bevel: .004 }); s.tube([[0, 1.43, 2.5], [0, 1.5, 1.86]], .014, INOX, 5); s.box([-.1, 1.33, 2.76], [.1, 1.39, 2.8], INOX, { bevel: .01 });
  for (const x of [-1, 1]) { across(s, [...bow(2.0, .5, .62, 5, 175, 12), ...bow(2.0, .5, .56, 175, 5, 12)], .2, skin, x * .8); s.at([x * .74, 1.12, 2.5], 0, () => { wheel(s, [0, 0, 0], .15, .2, rim, rim, 16); wheel(s, [0, 0, .105], .13, .02, INOX, o.lit ? { ...LENS, glow: .5 } : LENS, 16); s.box([-.03, -.2, -.04], [.03, -.1, .04], skin); }); }
  s.box([-1.03, .52, 2.9], [1.03, .68, 2.98], dye(RUB, .7), { bevel: .03 }); for (const x of [-.4, .4]) s.box([x - .04, .56, 2.6], [x + .04, .64, 2.92], RUB); s.box([-.24, .7, 2.97], [.24, .82, 2.985], BLACK); s.box([-.2, .725, 2.985], [.2, .795, 2.99], plain([.6, .55, .4], { wet: .5 }));
  // the bed: bearers, planks, stakes with boards between them, and a tail board
  for (let z = back + .2; z < front; z += .62) s.box([-W + .04, B - .2, z - .04], [W - .04, B - .06, z + .04], PLANK, { bevel: .008 }); const N = 9; for (let i = 0; i < N; i++) { const a = -W + 2 * W * i / N; s.box([a + .006, B - .06, back], [a + 2 * W / N - .006, B, front], dye(PLANK, between(r, .75, 1.1)), { bevel: .006, shift: i * 1.7 }); }
  const board = (lo: V3, hi: V3): void => worn(s, lo, hi, dye(skin, between(r, .9, 1.25)), PLANK, .008);
  for (const x of [-1, 1]) { for (let z = back + .1; z <= front; z += .87) s.box([x * W - .035, B - .16, z - .04], [x * W + .035, B + .74, z + .04], dye(skin, .8), { bevel: .008 }); for (const y of [.04, .28, .52]) board([x * (W - .05) - .016, B + y, back + .02], [x * (W - .05) + .016, B + y + .2, front]); }
  for (const y of [.04, .28, .52, .76, 1]) board([-W, B + y, front - .02], [W, B + y + .2, front + .02]);
  if (o.open) { board([-W + .06, B - .62, back - .05], [W - .06, B - .08, back - .015]); for (const x of [-W + .1, W - .1]) wire(s, [x, B + .6, back + .04], [x, B - .55, back - .06], -.1, .008, INOX); } else for (const y of [.04, .28, .52]) board([-W + .06, B + y, back - .02], [W - .06, B + y + .2, back + .015]);
  for (const x of [-.8, .8]) { s.box([x - .08, .74, back + .02], [x + .08, .82, back + .05], RUB); s.box([x - .05, .75, back - .005], [x + .05, .81, back + .02], plain([.4, .02, .015], { wet: .9, glow: o.lit ? .3 : .02 })); } s.box([-.95, .3, -1.3], [.95, .36, -1.27], RUBBER);
  // what it carries
  const load = o.load ?? 'none';
  if (load === 'canvas') { const Y = B + .74, T = Y + .72; for (let i = 0; i < 5; i++) { const z = back + .1 + i * .87; s.tube([[-W, Y, z], [-W, T - .2, z], [-W * .8, T, z], [0, T + .12, z], [W * .8, T, z], [W, T - .2, z], [W, Y, z]], .018, RUB, 5); } const outline: [number, number][] = [[-W - .02, Y - .3], [-W - .02, T - .18], [-W * .8, T + .03], [0, T + .15], [W * .8, T + .03], [W + .02, T - .18], [W + .02, Y - .3]]; s.sweep(outline, Array.from({ length: 9 }, (_, i): V3 => [0, i % 2 ? -.03 : 0, front - .02 - (front - back - .1) * i / 8]), CANVAS, { closed: false, soft: true }); s.sweep([...outline].reverse(), Array.from({ length: 9 }, (_, i): V3 => [0, (i % 2 ? -.03 : 0) - .012, front - .02 - (front - back - .1) * i / 8]), dye(CANVAS, .5), { closed: false, soft: true }); }
  if (load === 'sacks' || load === 'canvas') { const rows = load === 'canvas' ? 2 : 3; for (let l = 0; l < rows; l++) for (let i = 0; i < 4 - (l > 1 ? 1 : 0); i++) for (const x of [-.6, 0, .6]) if (r() > .1 * l) s.at([x + between(r, -.04, .04), B + l * .2, front - .45 - i * .74 - l * .12], between(r, -7, 7), () => soft(s, [0, 0, 0], [.56, .24, .74], p('concrete-plain', pick(r, [[.95, .8, .55], [.85, .72, .5], [1, .88, .66]] as RGB[]), { grime: .7 }), r() * 9, 12, 3.2)); }
  if (load === 'crates') for (let i = 0; i < 5; i++) for (const x of [-.66, -.05, .58]) { const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) s.at([x, B + k * .32, front - .35 - i * .55], between(r, -5, 5), () => plasticCrate(s, { seed: o.seed * 40 + i * 9 + k + Math.round(x * 5) })); if (n < 2 && r() < .5) s.at([x, B + n * .32, front - .35 - i * .55], 0, () => (r() < .5 ? carton(s, { seed: i + 3 }) : basket(s, { seed: i + 5, full: 'greens' }))); }
  if (o.lit) s.lamp({ at: [0, 1, 4.4], colour: [1, .82, .55], power: 16, reach: 7, kind: 'lamp' }); s.box([.3, 1.52, 1.5], [.42, 1.62, 1.6], CHINA);
}
/** a tyre that faces +z */
function turned2(s: Shape, q: number, paint: Paint): void { s.sweep([[-.0, -.08], [.05, -.1], [.17, -.09], [.19, 0], [.17, .09], [.05, .1], [0, .08]], Array.from({ length: 21 }, (_, i): V3 => { const a = i / 20 * Math.PI * 2; return [Math.cos(a) * (q - .19), Math.sin(a) * (q - .19), 0]; }), paint, { carry: true, soft: true }); }
