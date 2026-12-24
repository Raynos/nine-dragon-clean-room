// What the two roads of Coffin Row are built of: planks on two logs to a plate, a strut under each log out of the rock, and a railing.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { over } from '../engine-row/edge';
import { HOMES, STANDS } from './climb';
import { cloth } from './cloth';
import { BOAT, GANGWAY } from './kept';
import { boards, DEEP, HIGH, LOW, onPlate, type Plate } from './roads';
import { BAY, into, LOWER, on, out, solidOf, UPPER } from './where';

type RGB = readonly [number, number, number];
const PLANKS: readonly RGB[] = [[1.02, .8, .62], [1.18, .95, .76], [.86, .7, .58], [1.3, 1.08, .86]], LOG: Paint = { scan: 'wood-dark', tint: [1.35, 1.02, .78], wet: .3, grime: .5 }, HAND: Paint = { scan: 'wood-planks', tint: [1.3, .98, .7], wet: .25, grime: .3 }, IRON: Paint = { scan: 'metal-flaking', tint: [.6, .54, .5], wet: .4, grime: .5 };
const plank = (n: number): Paint => ({ scan: 'wood-planks', tint: PLANKS[Math.floor(hash2(n, 7) * 4)]!, wet: .35, grime: .5 });
/** in a plate's own frame here: x to the south, z towards the rock, so the gorge is at -z */
const HALF = DEEP / 2;
function deck(s: Shape, p: Plate, seed: number): void {
  const [x, z, top, long, turn] = p, n = Math.round(long / .21);
  s.at([x, top, z], turn, () => {
    for (let i = 0; i < n; i++) { const a = -long / 2 + long * i / n, e = .05 * hash2(i, seed), up = .006 + .01 * hash2(i, seed + 9); s.box([a + .006, -.055, -HALF - e], [a + long / n - .006, up, HALF], plank(i + seed * 31), { bevel: .008, shift: i * .37 + seed });
      // where everybody walks the boards are scuffed pale, on no two of them quite alike
      const pale = plank(i + seed * 31), [q, g, b] = pale.tint!, k = 1.32 + .22 * hash2(i, seed + 17), m = -.18 + .09 * Math.sin((i + seed * 28) * .21), w = .4 + .1 * hash2(i, seed + 23), y = up + .0025; s.quad([a + .016, y, m + w], [a + long / n - .016, y, m + w * (.9 + .12 * hash2(i, seed + 5))], [a + long / n - .016, y, m - w], [a + .016, y, m - w * (.88 + .14 * hash2(i, seed + 6))], { ...pale, tint: [q * k, g * k * .97, b * k * .93], grime: .25, wet: .2 }); }
    for (const k of [-2.1, 2.1]) { s.tube([[k, -.24, HALF + .3], [k, -.24, -HALF - .22]], .185, LOG, 9, true); s.tube([[k, -4.3, HALF + .1], [k, -.42, -HALF + .75]], .15, LOG, 8, true); s.tube([[k, -.1, -HALF + .7], [k, -.5, -HALF + .7]], .21, IRON, 9); }
    for (const q of [-1.4, .2, 1.7]) s.box([-long / 2, -.15, q], [long / 2, -.055, q + .12], LOG);
  });
}
/** (the climb comes up between 0.1 and 1.75 south of the middle of the plate at z -91.67) */
export const GAP = [0.05, 1.85] as const;
/** Where the footbridge to the public stair leaves the upper road, at its south edge: so far out from the plate's middle, 2.4 m clear */
export const BRIDGE = [-.66, 1.77] as const;
/** The railing's line along both roads, piece by piece. In the south each plate lies about two metres nearer to the rock than the one before it: there the railing turns in at the
 *  plate's end and goes across to the next one (no sooner: the counters stand close to two of these corners), or whoever walks along it would go off the open corner */
export function railLines(): (readonly [V3, V3])[] {
  const OUT = HALF - .06, all: (readonly [V3, V3])[] = [];
  for (const road of [LOW, HIGH]) {
    const at = (p: Plate, q: number): V3 => onPlate(p, q, OUT); /* (first across the northern end, from the rock to the gorge: it was open, 5 m before a house's wall) */ const north = .06 - road[0]![3] / 2; let from = at(road[0]!, north); all.push([onPlate(road[0]!, north, -HALF), from]);
    road.forEach((p, i) => {
      const next = road[i + 1], end = p[3] / 2, q = next && at(next, -next[3] / 2 + .05), e = at(p, end), aside = q ? Math.max(0, Math.hypot(q[0] - e[0], q[2] - e[2]) - .35) : 0, till = at(p, next ? end - Math.min(.35, aside) : end + (road === HIGH ? -.06 : .08));
      if (p[2] > 155 && p[1] === -91.67) { all.push([from, at(p, GAP[0])], [at(p, GAP[1]), till]); } else all.push([from, till]);
      if (q) { all.push([till, q]); from = q; }
    });
  }
  // round the upper road's south edge, up to the bridge on either side
  const last = HIGH.at(-1)!, edge = last[3] / 2 - .06, end = (out: number): V3 => onPlate(last, edge, out); all.push([end(OUT), end(BRIDGE[1])], [end(BRIDGE[0]), end(-HALF - 1.3)]); /* (on past the plate into the rock: between the two one got round it) */
  return all.filter(([a, b]) => Math.hypot(b[0] - a[0], b[2] - a[2]) > .04);
}
/** the same, open at the boat's gangway (kept.ts): there the boat itself closes it */
function drawn([a, b]: readonly [V3, V3]): (readonly [V3, V3])[] {
  const p = on(BOAT.road, BOAT.z, HALF - .06), dx = b[0] - a[0], dz = b[2] - a[2], long = Math.hypot(dx, dz), t = ((p.x - a[0]) * dx + (p.z - a[2]) * dz) / long; if (Math.abs(p.y - a[1]) > 1 || t < GANGWAY || t > long - GANGWAY || Math.hypot(a[0] + dx * t / long - p.x, a[2] + dz * t / long - p.z) > .3) return [[a, b]];
  const at = (q: number): V3 => [a[0] + dx * q / long, a[1], a[2] + dz * q / long]; return [[a, at(t - GANGWAY)], [at(t + GANGWAY), b]];
}
/** posts, two bars, and boards at the foot so that no shoe goes over */
function rail(s: Shape, [a, b]: readonly [V3, V3]): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) * 180 / Math.PI, up = b[1] - a[1], y = (x: number): number => up * x / long, n = Math.max(1, Math.round(long / 1.45));
  s.at(a, turn, () => {
    for (let i = 0; i <= n; i++) { const x = long * i / n; s.box([x - .04, y(x) - .1, -.04], [x + .04, y(x) + 1.1, .04], LOG, { bevel: .01 }); }
    if (Math.abs(up) < .02) { s.box([-.05, 1.02, -.05], [long + .05, 1.08, .05], HAND, { bevel: .012 }); s.box([0, .012, -.015], [long, .16, .015], HAND); } else { s.tube([[0, 1.05, 0], [long, up + 1.05, 0]], .045, HAND, 6); s.tube([[0, .1, 0], [long, up + .1, 0]], .05, HAND, 5); }
    s.tube([[0, .58, 0], [long, up + .58, 0]], .02, IRON, 6);
  });
}
/** the same as something firm */
export const railSolids = (): Solid[] => railLines().map(([a, b]): Solid => { const long = Math.hypot(b[0] - a[0], b[2] - a[2]), t = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) / 2, y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]) + 1.08; return { x: (a[0] + b[0]) / 2, y: (y0 + y1) / 2, z: (a[2] + b[2]) / 2, hx: long / 2 + .02, hy: (y1 - y0) / 2, hz: .05, tone: 'wall', rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; });
/** The crews at the south end have brought their own light, tied to the railing: they took the row's lamps down, and nobody should fight in the dark. The cable crew's stands above
 *  as well, where their line went up */
export function workLamps(s: Shape): void {
  for (const [road, z] of [['high', -56.2], ['low', -56.2], ['low', -69]] as const) {
    const p = on(road, z, HALF - .16), q = on(road, z, HALF - 1.16), turn = Math.atan2(q.x - p.x, q.z - p.z) * 180 / Math.PI;
    s.at([p.x, p.y, p.z], turn, () => {
      s.box([-.03, .1, -.03], [.03, 2.35, .03], LOG, { bevel: .008 }); for (const y of [.55, .98]) s.box([-.045, y, -.06], [.045, y + .05, .045], IRON); s.tube([[0, 2.3, 0], [0, 2.38, .3]], .014, IRON, 5);
      s.box([-.16, 2.24, .22], [.16, 2.46, .3], IRON, { bevel: .015 }); s.box([-.135, 2.265, .3], [.135, 2.435, .312], { scan: 'plain', tint: [1, .86, .66], glow: 1.1 }); for (const x of [-.07, 0, .07]) s.tube([[x, 2.25, .325], [x, 2.45, .325]], .005, IRON, 4);
      s.tube([[0, 2.24, .24], [.05, 1.4, .05], [.04, .3, .05]], .008, IRON, 4); s.lamp({ at: [0, 2.15, .95], colour: [1, .8, .55], power: 26, reach: 8.5, kind: 'lamp' });
    });
  }
}
/** Over the railing an unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`): one jump took him over. Rope and umbrella pass. At the climb's gap
 *  in the upper railing there is none. In the bay it reaches up to what hangs out over the lower road's railing: the first balcony (its floor 2.54 m up) and beside it the
 *  third home (5.24 m up). Beside those it is as high as everywhere: it was low in the whole bay once, and a second jump took him over it */
const BAY_TOPS = [[-99, 7.2], [-1.65, 5.2], [-1.05, 2.5], [1.8, 7.2], [99, 0]] as const;
export const guards = (): Solid[] => railSolids().flatMap((q) => {
  const foot = q.y + q.hy, whole: Solid = { ...q, y: foot + 3.6, hy: 3.6, edge: -1 }; if (foot > 155) return [whole];
  // (`k`: along the piece, metres from its middle, to x in the bay)
  const c = Math.cos(2 * Math.atan2(q.rot!.y, q.rot!.w)), n = Math.sin(2 * Math.atan2(q.rot!.y, q.rot!.w)), at = (k: number): number => into({ x: q.x + k * c, y: q.y, z: q.z - k * n }).x, x0 = at(-q.hx), x1 = at(q.hx); if (Math.max(x0, x1) < -1.65 || Math.min(x0, x1) > 1.8) return [whole];
  return BAY_TOPS.slice(0, -1).flatMap(([from, top], i): Solid[] => {
    const cut = (x: number): number => Math.min(1, Math.max(0, (x - x0) / (x1 - x0))), u = cut(from), v = cut(BAY_TOPS[i + 1]![0]), half = Math.abs(v - u) * q.hx, k = ((u + v) / 2 - .5) * 2 * q.hx, high = (LOWER + top - foot) / 2; if (half < .02) return [];
    return [{ ...q, x: q.x + k * c, y: foot + high, z: q.z - k * n, hx: half, hy: high, edge: -1 }];
  });
});
/** The iron rail at the first balcony's outer side (homes-look.ts draws it) holds as well, up to the home that hangs over it: one comes up through the balcony's floor with two leaps
 *  from the road. (Off its other sides one lands on the road.) Its drop lies the other way than the railings': `edge` counts along its own z, and that looks over the gorge */
export const balconyGuard = (): Solid => { const { x: [x0, x1], y: [, y], z: [, z] } = STANDS.find((q) => q.what === 'balcony')!; return { ...solidOf({ x: [x0 - .1, x1 + .1], y: [y - .1, 5.2], z: [z - .05, z + .05] }), edge: 1 }; };
export function roads(s: Shape): void {
  [LOW, HIGH].forEach((road, k) => road.forEach((p, i) => deck(s, p, i + k * 20))); for (const line of railLines()) for (const part of drawn(line)) rail(s, part); frame(s);
  boards().forEach(({ at, long, thick, turn }, j) => s.at(at, turn, () => { const n = Math.max(2, Math.round(long / .17)); for (let i = 0; i < n; i++) s.box([-long / 2 + long * i / n + .006, -thick + .024, -HALF + .02 * (i % 3)], [-long / 2 + long * (i + 1) / n - .006, .024, HALF - .03 * (i % 2)], plank(i + j * 7 + 900), { bevel: .006, shift: i }); }));
}
/** Round that roof a frame of iron bars with washing on it, seen and solid: in the free city no unseen edge holds him, and he walked out through the gap and off the roof's south
 *  end, 7 m down. In metres of the bay, from corner to corner. It stands clear of the hatch, 2.2 m higher than the road: whoever runs out
 *  against it in the air runs up it 1.6 m without a leap (2.6 m of it let him over, 2.9 did not) */
const FRAME = ((): { line: readonly (readonly [number, number])[]; foot: number; high: number } => { const { x: [x0, x1], y: [, top], z: [, z] } = HOMES[2]!.box; return { line: [[x0 + .03, 4.62], [x0 + .03, z - .03], [x1 - .03, z - .03], [x1 - .03, 4.62]], foot: top, high: 3.2 }; })();
export const frameSolids = (): Solid[] => FRAME.line.slice(1).map(([x, z], i) => { const [a, b] = FRAME.line[i]!, w = .04; return solidOf({ x: [Math.min(a, x) - w, Math.max(a, x) + w], y: [FRAME.foot, FRAME.foot + FRAME.high], z: [Math.min(b, z) - w, Math.max(b, z) + w] }); });
function frame(s: Shape): void {
  const { line, foot, high } = FRAME, tints: readonly RGB[] = [[.2, .17, .12], [.04, .085, .13], [.18, .035, .028], [.24, .21, .16]];
  s.at(BAY.at, BAY.turn, () => {
    for (const [x, z] of [...line, [0, line[1]![1]] as const]) s.tube([[x, foot - .05, z], [x, foot + high, z]], .03, IRON, 6, true);
    line.slice(1).forEach(([x, z], i) => { const [a, b] = line[i]!; for (const y of [.35, .7, 1.05, 1.45, 1.9, 2.35, 2.8, high]) s.tube([[a, foot + y, b], [x, foot + y, z]], y === high || y === 1.05 ? .025 : .014, IRON, 5); });
    // (on the south end only: over the gorge the bars stay open to look through)
    s.at([line[2]![0] + .05, foot + 1.72, line[2]![1] - .1], 90, () => tints.forEach((tint, i) => cloth(s, { at: [i * .33, .01, 0], wide: .28, long: .5 + .2 * hash2(i, 41), tint, seed: 760 + i, folds: 2 })));
  });
}
/** The roof of the third home, on to which he comes out through the railing's gap: a leap from there went past everything, 95 m down. Held on its three open sides, on foot only */
export const roofGuard = (): Solid[] => { const { x: [x0, x1], y: [, top], z: [, z] } = HOMES[2]!.box, at = (x: number, q: number): readonly [number, number] => { const p = out(x, 0, q); return [p.x, p.z]; }, back = 4.4, low = LOWER + top; return [over(at(x0, z), at(x1, z), low, 1, UPPER + 8), over(at(x1, z), at(x1, back), low, 1, UPPER + 8), over(at(x0, back), at(x0, z), low, 1, UPPER + 8)]; };
