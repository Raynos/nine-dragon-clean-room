// What stands, hangs and moves on the cable car of mission 1 (row L23): the hatch, the guards' clips, the brake handle, the inside of the
// cabin and the bucket. The car itself is src/rides/cable-look.ts. Metres; each part is drawn round its own origin, and what moves is a
// function of its own. Everything but the cabin wears plain colours and bare metal only, so that any material may be put on it.
import type { Paint, Shape, V3 } from '../parts/shape';
import { dice } from '../stand/street';
import { BLACK, INOX, RUB, WORN_INOX, between, dye, p, plain, turned, wire, worn } from '../things/make';

const RED = plain([.3, .018, .013], { wet: .75, grime: .7 }), GREY = plain([.115, .125, .13], { wet: .6, grime: .8 }), IRON = plain([.16, .16, .165], { metal: .8, wet: .4, grime: .6 }), RUBBER = plain([.02, .02, .021], { wet: .45 }), YELLOW = plain([.62, .34, .015], { wet: .6, grime: .7 });
/** a round bolt head lying on a face that looks up */
const bolt = (s: Shape, x: number, y: number, z: number, q = .009, high = .004): void => turned(s, [x, y, z], [[q, 0], [q * .8, high], [0, high]], IRON, 6);
/** a flat bar bent in the plane of y and z: each point is [y, z], `x` the middle of its thickness */
function strap(s: Shape, line: readonly (readonly [number, number])[], wide: number, x: number, thick: number, paint: Paint): void {
  s.sweep([[-thick / 2, -wide / 2], [thick / 2, -wide / 2], [thick / 2, wide / 2], [-thick / 2, wide / 2]], line.map(([y, z]): V3 => [x, y, z]), paint, { ends: true });
}

/** The hatch. The opening is `half` to each side of its middle; the roof is `roof` thick. The lid turns about x at `hinge` */
export const HATCH = { half: .7, roof: .3, high: .03, hinge: [0, .029, -.702] as V3, /** degrees: open, it lies on its back on the roof */ open: 176 } as const;
/** The frame. Origin: the middle of the opening, on top of the roof. Nothing of it is higher than 3 cm */
export function hatchFrame(s: Shape): void {
  const h = HATCH.half, H = HATCH.high, W = h + .085, d = -HATCH.roof;
  for (const a of [-1, 1]) {
    // the rim on the roof, red where hands and boots have left the paint
    worn(s, a < 0 ? [-W, 0, -W] : [h, 0, -W], a < 0 ? [-h, H, W] : [W, H, W], RED, RUB, .008, 'y'); worn(s, [-h, 0, a < 0 ? -W : h], [h, H, a < 0 ? -h : W], RED, RUB, .008, 'yxX');
    // the way through the roof, and its edge on the ceiling
    s.quad([a * h, d, a * h], [a * h, d, -a * h], [a * h, 0, -a * h], [a * h, 0, a * h], GREY); s.quad([-a * h, d, a * h], [a * h, d, a * h], [a * h, 0, a * h], [-a * h, 0, a * h], GREY, { normal: [0, 0, -a] });
    s.box(a < 0 ? [-W, d - .012, -W] : [h - .006, d - .012, -W], a < 0 ? [-h + .006, d, W] : [W, d, W], RED, { bevel: .004, skip: 'Y' }); s.box([-h, d - .012, a < 0 ? -W : h - .006], [h, d, a < 0 ? -h + .006 : W], RED, { bevel: .004, skip: 'YxX' });
    for (const z of [-.6, -.36, -.12, .12, .36, .6]) { bolt(s, a * (h + .043), H - .004, z, .01, .004); bolt(s, z, H - .004, h + .043, .01, .004); }
    // half the hinge
    s.tube([[a * .45 - .08, HATCH.hinge[1] - .009, HATCH.hinge[2]], [a * .45 + .08, HATCH.hinge[1] - .009, HATCH.hinge[2]]], .009, IRON, 7, true);
  }
  // the rubber the lid shuts on, and bright steel at the edge that everybody climbs over
  s.tube([[-h + .012, -.012, -h + .012], [h - .012, -.012, -h + .012], [h - .012, -.012, h - .012], [-h + .012, -.012, h - .012], [-h + .012, -.012, -h + .012]], .01, RUBBER, 5);
  s.box([-.22, H - .002, h + .004], [.24, H + .0002, h + .016], WORN_INOX, { skip: 'yxXzZ' });
}
/** The lid. Origin: its hinge; shut it lies along +z. Turn it by -HATCH.open about x to lay it on the roof behind */
export function hatchLid(s: Shape): void {
  const w = HATCH.half - .012, L = HATCH.half * 2 - .012, t = .02;
  worn(s, [-w, -t, .012], [w, 0, L], RED, RUB, .006);
  // tread: short raised bars, two ways, as on every steel floor in the city; worn off in the middle
  const r = dice(77); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const x = -w + .07 + i * (2 * w - .14) / 11, z = .09 + j * (L - .16) / 11; if (Math.hypot(x, z - .75) < .22 + r() * .08 || (Math.abs(x) < .14 && z > L - .24)) continue; const a = (i + j) % 2 ? .014 : -.014, b = .004; s.quad([x - a - b, .0012, z + .014], [x - a + b, .0012, z + .014], [x + a + b, .0012, z - .014], [x + a - b, .0012, z - .014], r() < .5 ? RUB : dye(RED, 1.3)); }
  // the sunk pull on top
  s.box([-.085, .0006, L - .15], [.085, .0014, L - .075], BLACK, { skip: 'yxXzZ' }); s.tube([[-.06, .001, L - .112], [.06, .001, L - .112]], .006, INOX, 6, true);
  // below: two ribs, a cross rib, the turning handle and its two bars, and what the city writes on such things
  for (const x of [-.45, 0, .45]) s.box([x - .02, -t - .028, .05], [x + .02, -t, x ? L - .05 : .66], GREY, { bevel: .004, skip: 'Y' }); s.box([-w + .04, -t - .022, .66], [w - .04, -t, .695], GREY, { bevel: .004, skip: 'Y' });
  turned(s, [0, -t - .05, 1.05], [[0, 0], [.03, 0], [.034, .012], [.034, .05]], IRON, 10); s.tube([[-.095, -t - .046, 1.05], [.095, -t - .046, 1.05]], .011, RED, 7, true); for (const a of [-1, 1]) { s.tube([[a * .03, -t - .034, 1.05], [a * (w - .02), -t - .034, 1.05]], .008, IRON, 5); s.box([a * .45 - .045, -t, -.004], [a * .45 + .045, -.004, .07], IRON, { bevel: .003 }); }
  for (let i = 0; i < 5; i++) s.quad([-.2 + i * .09, -t - .0008, 1.28], [-.155 + i * .09, -t - .0008, 1.28], [-.185 + i * .09, -t - .0008, 1.24], [-.23 + i * .09, -t - .0008, 1.24], YELLOW, { normal: [0, -1, 0] });
}

/** A guard's snap hook on the rail, and the first 20 cm of his steel line. Origin: on the axis of the rail, which runs along x and is 3 cm thick on either side */
export const CLIP = { /** where the line goes on, straight down from the rail (m) */ line: [0, -.32, 0] as V3 } as const;
export function clip(s: Shape, o: { seed: number }): void {
  const r = dice(o.seed * 13 + 5), lean = between(r, -.012, .012), body = r() < .7 ? WORN_INOX : plain([.5, .21, .03], { metal: .5, wet: .5 }), q = .0385, n = 9;
  // round the rail, down one side to the eye; the other side is the gate, thinner, with a sleeve screwed over its end
  const arc = Array.from({ length: n }, (_, i): V3 => { const a = Math.PI * (1.12 - 1.24 * i / (n - 1)); return [lean * .3, Math.sin(a) * q, Math.cos(a) * q]; });
  s.tube([...arc.slice().reverse(), [lean, -.06, -.036], [lean, -.088, -.017], [lean, -.1, 0], [lean, -.094, .012]].map((v) => v as V3), .0072, body, 6, true);
  s.tube([arc[0]!, [lean, -.086, .017]].map((v) => v as V3), .005, INOX, 5, true); s.tube([[lean, -.03, .0335], [lean, -.062, .0245]], .0085, RED, 6, true);
  // the eye, the pressed sleeve, the line, and a strip of red cloth by which a man knows his own
  turned(s, [lean, -.122, 0], [[.006, 0], [.012, .006], [.012, .022], [.006, .028]], body, 6); s.tube([[lean, -.12, 0], [lean * .6, -.2, .002]], .0085, IRON, 6, true); s.tube([[lean * .6, -.2, .002], [lean * .3, -.26, .001], [0, -.32, 0]], .0042, INOX, 4);
  if (r() < .6) for (const f of [1, -1]) s.quad([lean - .01 * f, -.255, .006 * f], [lean + .012 * f, -.262, .007 * f], [lean + .011 * f, -.2, .009 * f], [lean - .011 * f, -.2, .009 * f], plain([.4, .02, .02]));
}

/** The brake handle, 1.3 m high. Its lever turns about x: `off` leans to -z, `on` to +z (degrees) */
export const BRAKE = { pivot: [0, .24, 0] as V3, off: -24, on: 26 } as const;
/** its foot with the toothed arc. Origin: the middle of its foot on the floor */
export function brakeFoot(s: Shape): void {
  worn(s, [-.17, 0, -.25], [.17, .022, .25], GREY, RUB, .006, 'y'); for (const x of [-.135, .135]) for (const z of [-.21, .21]) bolt(s, x, .022, z, .016, .012);
  // two cheeks, narrower at the top, that hold the pin
  for (const a of [-1, 1]) { const x = a * .05, X = a * .064; for (const [face, dir] of [[Math.min(x, X), -1], [Math.max(x, X), 1]] as const) { const q: V3[] = [[face, .02, dir * .15], [face, .02, -dir * .15], [face, .29, -dir * .05], [face, .29, dir * .05]]; s.quad(q[0]!, q[1]!, q[2]!, q[3]!, GREY, { normal: [dir, 0, 0] }); }
    const lo = Math.min(x, X), hi = Math.max(x, X); for (const z of [-1, 1]) s.quad([z > 0 ? lo : hi, .02, z * .15], [z > 0 ? hi : lo, .02, z * .15], [z > 0 ? hi : lo, .29, z * .05], [z > 0 ? lo : hi, .29, z * .05], RUB); s.quad([lo, .29, .05], [hi, .29, .05], [hi, .29, -.05], [lo, .29, -.05], RUB); }
  s.tube([[-.088, BRAKE.pivot[1], 0], [.088, BRAKE.pivot[1], 0]], .021, IRON, 10, true);
  // the arc: a plate with teeth along its upper edge, bright where the pawl has run for eighty years
  const at = (a: number, q: number, x: number): V3 => [x, BRAKE.pivot[1] + Math.cos(a) * q, Math.sin(a) * q], x0 = .072, x1 = .086, n = 17, from = -.66, step = 1.32 / n;
  for (let i = 0; i < n; i++) { const a = from + i * step, m = a + step * .3, b = a + step, lo = .255, hi = .315, tip = .336; for (const [x, d] of [[x0, -1], [x1, 1]] as const) { const f = d > 0 ? [at(b, lo, x), at(a, lo, x), at(a, hi, x), at(b, hi, x)] : [at(a, lo, x), at(b, lo, x), at(b, hi, x), at(a, hi, x)]; s.quad(f[0]!, f[1]!, f[2]!, f[3]!, IRON, { normal: [d, 0, 0] }); const g = d > 0 ? [at(b, hi, x), at(a, hi, x), at(m, tip, x)] : [at(a, hi, x), at(b, hi, x), at(m, tip, x)], k = g.map((v) => s.point(v, [d, 0, 0], v[2], v[1], RUB)); s.tri(k[0]!, k[1]!, k[2]!); }
    for (const [u, v] of [[[a, hi], [m, tip]], [[m, tip], [b, hi]]] as const) s.quad(at(u[0], u[1], x0), at(u[0], u[1], x1), at(v[0], v[1], x1), at(v[0], v[1], x0), RUB); s.quad(at(b, lo, x0), at(b, lo, x1), at(a, lo, x1), at(a, lo, x0), IRON); }
  for (const a of [-.6, .6]) strap(s, [[.02, Math.sin(a) * .36], [BRAKE.pivot[1] + Math.cos(a) * .27, Math.sin(a) * .27]], .03, .079, .012, GREY);
}
/** the lever. Origin: its pivot; it stands upright. Its grip ends 1.06 m over it */
export function brakeLever(s: Shape): void {
  s.tube([[-.046, 0, 0], [.046, 0, 0]], .046, RED, 14, true); s.tube([[-.05, 0, 0], [.05, 0, 0]], .03, RUB, 12, true);
  // a flat bar that gets narrower: red, bare along its edges, then the grip that hands have polished
  const wide = (y: number): number => .042 - .016 * y / .86, rows = [.02, .3, .6, .86]; for (let i = 0; i < 3; i++) { const y = rows[i]!, Y = rows[i + 1]!, w = wide(y), W = wide(Y), x = .013, e = .0035;
    for (const d of [-1, 1]) { s.quad([d * x, y, d * (w - e)], [d * x, y, -d * (w - e)], [d * x, Y, -d * (W - e)], [d * x, Y, d * (W - e)], RED, { normal: [d, 0, 0], v0: y }); s.quad([-d * (x - e), y, d * w], [d * (x - e), y, d * w], [d * (x - e), Y, d * W], [-d * (x - e), Y, d * W], RED, { normal: [0, 0, d], v0: y });
      for (const f of [-1, 1]) { const a: V3 = [d * x, y, f * (w - e)], b: V3 = [d * (x - e), y, f * w], c: V3 = [d * (x - e), Y, f * W], g: V3 = [d * x, Y, f * (W - e)]; if (d * f > 0) s.quad(b, a, g, c, RUB, { normal: [d * .7, 0, f * .7] }); else s.quad(a, b, c, g, RUB, { normal: [d * .7, 0, f * .7] }); } } }
  turned(s, [0, .84, 0], [[.017, 0], [.024, .008], [.022, .05], [.0245, .1], [.022, .15], [.025, .205], [.018, .219], [0, .222]], RUBBER, 12); turned(s, [0, .832, 0], [[.02, 0], [.03, .004], [.03, .014], [.02, .018]], WORN_INOX, 12);
  // the latch one squeezes, its rod, and the pawl that sits in the teeth
  s.tube([[0, .86, -.036], [0, .88, -.062], [0, .98, -.056], [0, 1.03, -.05]], .0075, WORN_INOX, 6, true); s.tube([[.02, .87, -.03], [.03, .6, -.022], [.045, .42, -.008], [.074, .36, 0]], .005, INOX, 5); s.box([.066, .318, -.012], [.092, .372, .012], WORN_INOX, { bevel: .003 });
  s.box([-.0145, .64, -.02], [-.0132, .76, .02], YELLOW, { skip: 'yYzZX' });
}

/** The steel bucket the guards carry round. Origin: the middle of its foot. With `knives`: what people have dropped in */
export function bucket(s: Shape, o: { seed: number; knives?: boolean }): void {
  const r = dice(o.seed * 29 + 3), A = plain([.3, .31, .32], { metal: .85, wet: .5, grime: .6 }), IN = plain([.2, .205, .21], { metal: .8, wet: .4, grime: .9 }), T = .162, h = .34;
  turned(s, [0, 0, 0], [[.112, 0], [.116, .004], [.118, .02], [.114, .026], [.135, .16], [.139, .164], [.139, .172], [.137, .178], [T - .003, h - .008], [T + .004, h - .006], [T + .006, h + .001], [T, h + .004], [T - .006, h - .002], [.112, .03], [0, .028]], A, 22, { paints: [A, A, A, A, A, A, A, A, A, RUB, RUB, IN, IN, IN] });
  for (const a of [-1, 1]) { s.box([a * (T - .002) - .008, h - .062, -.022], [a * (T - .002) + .008, h - .004, .022], IRON, { bevel: .004 }); s.tube([[a * (T + .002), h - .03, 0], [a * (T + .018), h - .03, 0]], .006, IRON, 6, true); }
  // the handle has fallen to one side, with a wooden roll worn thin in the middle
  const bow = (t: number): V3 => { const a = Math.PI * t; return [-Math.cos(a) * (T + .012), h - .03 + Math.sin(a) * .07, Math.sin(a) * .15]; }; s.tube(Array.from({ length: 13 }, (_, i) => bow(i / 12)), .0042, INOX, 5); s.tube([bow(.37), bow(.44), bow(.5), bow(.56), bow(.63)], .0115, plain([.17, .085, .035], { wet: .4 }), 8, true);
  if (!o.knives) return;
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + r() * .7, q = between(r, .02, .085), lean = between(r, .12, .3), dx = Math.cos(a), dz = Math.sin(a), at = (d: number): V3 => [dx * (q + d * lean), .05 + d, dz * (q + d * lean)], top = between(r, .31, .43), wood = [plain([.13, .055, .025], { wet: .4 }), BLACK, plain([.3, .2, .1], { wet: .3 }), RED][i % 4]!; wire(s, at(0), at(top - .1), 0, .006, INOX, 1); s.tube([at(top - .11), at(top - .06), at(top)], .0125, wood, 6, true); s.tube([at(top - .118), at(top - .11)], .0135, WORN_INOX, 6, true); }
  // the cleaver, its blade up, and a pair of scissors
  s.at([.03, .16, .03], 28, () => { s.box([-.05, 0, -.0016], [.045, .24, .0016], INOX, { bevel: .001 }); s.box([-.052, .02, -.0008], [-.05, .235, .0008], RUB); s.quad([.018, .215, .0018], [.034, .215, .0018], [.034, .231, .0018], [.018, .231, .0018], BLACK); });
  for (const a of [-1, 1]) { s.tube(Array.from({ length: 9 }, (_, i): V3 => { const q = i / 8 * Math.PI * 2; return [-.055 + a * .026 + Math.cos(q) * .02, .385 + Math.sin(q) * .028, -.05]; }), .0045, i(a), 5); wire(s, [-.055 + a * .018, .36, -.05], [-.055 - a * .012, .22, -.045], 0, .004, INOX, 1); }
}
const i = (a: number): Paint => a < 0 ? RED : BLACK;

/** The inside of the cabin, in the car's own frame: its floor is y = 0, z runs along it, the walls are at x = ±2.4 and z = ±7.3, the ceiling at 2.6,
 *  and the doorways from z = -1.3 to 1.3 stay free. What is printed hangs at CABIN.prints and is no part of this */
export const CABIN = { x: 2.4, z: 7.3, high: 2.6, door: 1.3, bench: { deep: .42, high: .45, back: .86 }, /** what is printed and hangs on the end wall at z = -7.3, its middle free for a door: the middle of each, and its size (prints.ts) */
  prints: { blades: { at: [1.4, 1.7, -7.296] as V3, wide: .5, tall: .75 }, reward: { at: [.95, 1.6, -7.297] as V3, wide: .3, tall: .45 }, line: { at: [0, 2.35, -7.296] as V3, wide: 1.2, tall: .323 }, number: { at: [-1.4, 2.05, -7.296] as V3, wide: .26, tall: .26 }, rail: { at: [-1.4, 1.55, -7.296] as V3, wide: .24, tall: .36 } } } as const;
/** Forward and aft of the doors, a pair of ceiling tubes at each station. */
export const TUBES = { at: [2.45, 5.35], x: .98, y: CABIN.high - .2, inset: .07, half: .58, radius: .018 } as const;
/** Centres of the straps on each overhead rail. One missing strap leaves room for the cage to swing. */
export const STRAPS = {
  x: CABIN.x - .72, y: 2.06, free: 3,
  at(i: number) { const from = CABIN.door + .12, to = CABIN.z - .06; return from + .4 + i * (to - from - .9) / 10; },
};
export function cabin(s: Shape, o: { seed: number } = { seed: 1 }): void {
  const r = dice(o.seed * 37 + 11), { x: X, z: Z, high: H, door, bench } = CABIN, SLAT = p('wood-planks', [1.15, .62, .34], { wet: .25, grime: .5 }), SAT = p('wood-planks', [1.9, 1.25, .8], { wet: .5, grime: .15 }), FRAME = p('metal-green', [1, 1.05, 1], { grime: .7, wet: .3 }), y = bench.high, from = door + .12, to = Z - .06, n = 4, long = (to - from) / n;
  for (const a of [-1, 1]) for (const e of [-1, 1]) {
    const front = X - bench.deep, box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, q: Paint, more: Parameters<Shape['box']>[3] = {}): void => s.box([Math.min(a * x0, a * x1), y0, Math.min(e * z0, e * z1)], [Math.max(a * x0, a * x1), y1, Math.max(e * z0, e * z1)], q, more);
    for (let i = 0; i < n; i++) { const z0 = from + long * i + .006, z1 = z0 + long - .012;
      // the seat: four slats, lighter where people sit, one now and then newer than the rest; the back leans on the wall
      for (let j = 0; j < 4; j++) { const x0 = front + .008 + j * .102, q = r() < .08 ? p('wood-planks', [2, 1.75, 1.35], { grime: .1, wet: .2 }) : dye(j === 1 || j === 2 ? SAT : SLAT, between(r, .82, 1.15)); box(x0, y - .028 - (j === 3 ? .008 : 0), z0, x0 + .092, y - (j === 3 ? .008 : 0), z1, q, { bevel: .006, shift: r() * 3 }); }
      for (let j = 0; j < 3; j++) box(X - .05 + j * .008, y + .1 + j * .11, z0, X - .024 + j * .008, y + .19 + j * .11, z1, dye(j === 1 ? SAT : SLAT, between(r, .8, 1.1)), { bevel: .006, shift: r() * 3 });
      for (const z of [z0 + .06, z1 - .1]) { box(front + .03, 0, z, front + .062, y - .03, z + .035, FRAME, { bevel: .004, skip: 'yY' }); box(front + .02, y - .062, z, X - .01, y - .03, z + .035, FRAME, { skip: 'X' }); box(X - .03, y - .03, z, X, bench.back + .02, z + .03, FRAME, { bevel: .003 }); } }
    // a heater under each bench behind a sheet with slots, and the kick marks of eighty years on it
    box(front + .1, .07, from + .3, front + .115, y - .08, to - .3, dye(FRAME, .75), { bevel: .003 }); for (let i = 0; i < 26; i++) { const z = from + .45 + i * (to - from - .9) / 25; box(front + .097, .16, z, front + .1, .3, z + .05, BLACK, { skip: 'yYzZ' }); }
    // the panel beside the doorway, its rail, and the hand poles from the seat's edge to the ceiling
    box(front, .06, from - .035, X, 1.12, from - .012, FRAME, { bevel: .008 }); s.tube([[a * (front - .02), 0, e * (from - .024)], [a * (front - .02), H, e * (from - .024)]], .018, INOX, 9); for (const h of [.02, 1.1, H - .02]) s.tube([[a * (front - .02), h - .012, e * (from - .024)], [a * (front - .02), h + .012, e * (from - .024)]], .029, WORN_INOX, 9, true);
    for (let i = 1; i <= n; i += 1.5) { const z = e * (from + long * i), x = a * (front - .02); if (i > n - .5) continue; s.tube([[x, y - .02, z], [x, H, z]], .017, INOX, 9); for (const h of [y - .01, H - .015]) s.tube([[x, h - .012, z], [x, h + .012, z]], .028, WORN_INOX, 9, true); }
    // the rail overhead with its straps: every strap hangs a little otherwise, one is missing, one is new
    const rail = a * STRAPS.x; s.tube([[rail, H, e * (from + .1)], [rail, STRAPS.y, e * (from + .1)], [rail, STRAPS.y, e * (to - .2)], [rail, H, e * (to - .2)]], .015, INOX, 7);
    for (let i = 0; i < 11; i++) { if (r() < .07) continue; const z = e * STRAPS.at(i), sw = between(r, -.02, .02), c = r() < .1 ? plain([.32, .025, .02], { wet: .3 }) : plain([.05, .035, .028], { wet: .35 });
      if (a < 0 && e < 0 && i === STRAPS.free) continue;
      for (const f of [-1, 1]) s.quad([rail + f * .0165, 1.86, z + f * .013 + sw], [rail + f * .0165, 1.86, z - f * .013 + sw], [rail + f * .0165, 2.075, z - f * .013], [rail + f * .0165, 2.075, z + f * .013], c, { normal: [f, 0, 0] }); s.quad([rail - .0165, 2.076, z + .013], [rail + .0165, 2.076, z + .013], [rail + .0165, 2.076, z - .013], [rail - .0165, 2.076, z - .013], c);
      const tri: V3[] = [[rail, 1.865, z + sw], [rail, 1.85, z + sw + .012], [rail, 1.752, z + sw + .062], [rail, 1.742, z + sw + .05], [rail, 1.742, z + sw - .05], [rail, 1.752, z + sw - .062], [rail, 1.85, z + sw - .012], [rail, 1.865, z + sw]]; s.tube(tri, .0075, plain([.6, .55, .42], { wet: .7 }), 6); }
    // lamps along the ceiling: a tube in a pressed tray behind wire. One in eight is weak
    for (const z of TUBES.at) { const x = a * TUBES.x, weak = r() < .14, zz = e * z; s.box([x - .085, H - .05, zz - .64], [x + .085, H, zz + .64], FRAME, { bevel: .012, skip: 'Y' }); s.tube([[x, H - TUBES.inset, zz - TUBES.half], [x, H - TUBES.inset, zz + TUBES.half]], TUBES.radius, plain([1, .86, .62], { glow: weak ? .14 : .42 }), 8); for (const q of [-.6, .6]) s.box([x - .025, H - .095, zz + q - .018], [x + .025, H - .05, zz + q + .018], ENDS, { bevel: .004 }); for (let i = 0; i < 6; i++) { const w = zz - .5 + i * .2; s.tube([[x - .07, H - .05, w], [x - .045, H - .105, w], [x + .045, H - .105, w], [x + .07, H - .05, w]], .003, INOX, 4); }
      s.lamp({ at: [x, TUBES.y, zz], colour: [1, .8, .55], power: weak ? 3 : 9, reach: 5, kind: 'lamp' }); }
  }
}
const ENDS = plain([.55, .53, .46], { wet: .5 });
