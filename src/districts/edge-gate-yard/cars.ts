// What rolls and swings in the yard, each a shape of its own: the cars between the sheds, the ten water cars with their hatches, the engine, the gate's leaves, the brake.
// A car's zero is the middle of its track on the deck, along z.
import type { Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import { BLACK, BULB, GREEN, IRON, RUST, STEEL, TINRED, WATER, WHITE, WOOD, YELLOW, figure, strokes } from './paint';
import { CARS } from './where';

const wheels = (s: Shape, zs: readonly number[], r: number): void => { for (const z of zs) { for (const x of [-.72, .72]) { s.tube([[x - .06, r + .02, z], [x + .06, r + .02, z]], r, STEEL, 16, true); s.box([x * 1.18 - .05, .26, z - .46], [x * 1.18 + .05, .6, z + .46], IRON, { bevel: .02 }); } s.tube([[-.8, r + .02, z], [.8, r + .02, z]], .06, IRON, 6); } };
const buffers = (s: Shape, z: number): void => { for (const e of [-1, 1]) { s.tube([[0, .7, e * z], [0, .7, e * (z + .3)]], .05, STEEL, 8, true); for (const x of [-.6, .6]) s.tube([[x, .72, e * z], [x, .72, e * (z + .12)]], .13, IRON, 12, true); } };

/** a car that rolls by itself: boards or sheet iron, open under its roof */
export function rolls(n: number): Shape {
  const s = new Shape(), long = 3, w = 1.06, by: Paint = [TINRED, GREEN, WOOD][n % 3]!, y0 = .78, t = by.tint!, dark: Paint = { ...by, tint: [t[0] * .78, t[1] * .78, t[2] * .78] }; wheels(s, [-2.05, 2.05], .36); buffers(s, long);
  s.box([-w, y0 - .2, -long], [w, y0, long], IRON, { bevel: .02 }); s.box([-w + .04, y0, -long + .05], [w - .04, 2.72, long - .05], by); for (const z of [-long + .05, -1.02, 1.02, long - .05]) for (const x of [-w, w]) s.box([x - .04, y0, z - .05], [x + .04, 2.76, z + .05], IRON);
  for (const x of [-w, w]) { s.box([x - .05, y0 + .08, -.96], [x + .05, 2.5, .96], dark, { bevel: .015 }); s.box([x - .07, 2.5, -1.9], [x + .07, 2.58, 1.9], IRON); s.box([x - .06, 1.4, .78], [x + .06, 1.55, .86], STEEL); }
  s.sweep([[-w - .06, 2.68], [w + .06, 2.68], [w + .06, 2.74], [w * .55, 2.89], [0, 2.95], [-w * .55, 2.89], [-w - .06, 2.74]], [[0, 0, -long - .03], [0, 0, long + .03]], { scan: 'metal-sheet', tint: [.55, .52, .5], grime: .85, wet: .2 }, { ends: true });
  for (const e of [-1, 1]) for (let k = 0; k < 7; k++) s.tube([[-.9, 1 + k * .25, e * (long + .02)], [-.6, 1 + k * .25, e * (long + .02)]], .014, IRON, 4);
  for (const side of [1, -1]) s.at([side * (w + .006), 1.75, 0], side * 90, () => strokes(s, figure(20 + n * 7), [-2.5, 0, 0], .55, .08, WHITE)); return s;
}

/** the bulged end of a tank */
function dome(s: Shape, up: number, z: number, e: number, r: number, paint: Paint): void {
  const n = 26, rings = [[1, 0], [.86, .1], [.55, .18], [.02, .22]] as const, p = (ring: readonly [number, number], k: number): V3 => { const g = k / n * Math.PI * 2; return [Math.cos(g) * r * ring[0], up + Math.sin(g) * r * ring[0], z + e * ring[1]]; };
  for (let q = 0; q < rings.length - 1; q++) for (let i = 0; i < n; i++) { const a = rings[q]!, b = rings[q + 1]!; if (e > 0) s.quad(p(a, i), p(a, i + 1), p(b, i + 1), p(b, i), paint); else s.quad(p(a, i + 1), p(a, i), p(b, i), p(b, i + 1), paint); }
}
/** how high the hatch of a water car lies, and its hinge; and where the slot in its side is, to the yard: high up, a hand wide */
export const HATCH = { x: -.42, y: 3.05 } as const, SLOT = { x: .88, y: 2.49, z: -.75 } as const;
/** a water car with its number on both sides, and high in each side a slot */
export function water(n: number): Shape {
  const s = new Shape(), h = CARS.long / 2, r = 1.02, up = 1.92, k = .86 + ((n * 37) % 10) / 34, TANK: Paint = { scan: 'metal-green', tint: [.5 * k, .72 * k, .78 * k], grime: .6, wet: .3 }, L = h - .22; wheels(s, [-1.4, 1.4], .36); buffers(s, h);
  s.box([-.95, .62, -h], [.95, .8, h], IRON, { bevel: .02 }); for (const z of [-1.35, 1.35]) s.box([-.85, .8, z - .12], [.85, 1.2, z + .12], IRON, { bevel: .02 }); s.tube([[0, up, -L], [0, up, L]], r, TANK, 26); for (const e of [-1, 1] as const) dome(s, up, e * L, e, r, TANK); for (const z of [-1.35, 0, 1.35]) s.tube([[0, up, z - .04], [0, up, z + .04]], r + .02, IRON, 26);
  // the rim of its hatch, a ladder on the yard's side, a board to walk on, the slots with nothing but dark behind them
  s.tube([[0, up + r - .06, 0], [0, up + r + .1, 0]], .42, TANK, 18); s.tube([[0, up + r + .02, 0], [0, up + r + .06, 0]], .39, BLACK, 18, true); for (const z of [.42, .82]) s.tube([[1.02, .85, z], [1.08, up, z], [.62, up + r * .84, z]], .018, IRON, 5); for (let q = 0; q < 6; q++) s.tube([[1.05, 1 + q * .26, .42], [1.05, 1 + q * .26, .82]], .013, IRON, 4); s.box([.44, up + r - .12, -1.6], [.72, up + r - .08, 1.6], WOOD);
  for (const side of [1, -1]) s.at([side * SLOT.x, SLOT.y, SLOT.z], side * 90, () => { s.box([-.27, -.085, -.08], [.27, .085, .03], IRON, { bevel: .015 }); s.box([-.21, -.045, .03], [.21, .045, .034], BLACK); });
  for (const side of [1, -1]) s.at([side * (r + .008), up - .28, 0], side * 90, () => { strokes(s, WATER, [-1.62, .02, 0], .6, .07, WHITE); strokes(s, figure(n), [n > 9 ? .55 : .85, .02, 0], .56, .08, WHITE); }); return s;
}
/** a hatch: its hinge is the origin, and shut it lies along +x */
export function hatch(): Shape { const s = new Shape(); s.tube([[.42, 0, 0], [.42, .07, 0]], .45, IRON, 18, true); s.tube([[.42, .07, -.16], [.42, .13, -.16], [.42, .13, .16], [.42, .07, .16]], .02, STEEL, 6, true); return s; }

/** the engine before the ten: small, electric, its lamp ahead (+z) */
export function engine(): Shape {
  const s = new Shape(), by: Paint = { scan: 'metal-green', tint: [.95, .42, .3], grime: .55, wet: .3 }, LIT: Paint = { scan: 'plain', tint: [.4, .28, .14], glow: .12 }; wheels(s, [-1.4, 1.4], .4); buffers(s, 2.3); s.box([-1.05, .55, -2.3], [1.05, .85, 2.3], IRON, { bevel: .03 }); s.box([-.85, .85, -2.1], [.85, 1.75, 2.15], by, { bevel: .08 }); s.box([-1, .85, -.95], [1, 2.85, .75], by, { bevel: .05 }); s.box([-1.12, 2.85, -1.1], [1.12, 2.96, .9], IRON, { bevel: .04 });
  for (const x of [-1.002, 1.002]) s.box([x - .006, 1.85, -.6], [x + .006, 2.55, .4], LIT); s.box([-.7, 1.9, .745], [.7, 2.6, .76], LIT); s.box([-1.06, .6, 2.28], [1.06, .8, 2.34], YELLOW); turned(s, [0, 1.75, 1.4], [[.5, 0], [.5, .12], [.3, .2], [0, .2]], IRON, 14); s.tube([[0, 1.45, 2.1], [0, 1.45, 2.26]], .2, IRON, 14, true); s.tube([[0, 1.45, 2.26], [0, 1.45, 2.28]], .16, BULB, 14, true); return s;
}
/** a leaf of the gate: iron bars before sheet iron. Its hinge is the origin, 2.1 m wide along +x */
export function leaf(): Shape { const s = new Shape(); s.box([0, .25, -.05], [2.1, 5.6, .05], RUST); for (const y of [.3, 2.8, 5.35]) s.box([0, y, -.1], [2.1, y + .22, .1], IRON, { bevel: .02 }); for (const x of [.06, 2.04]) s.box([x - .06, .25, -.1], [x + .06, 5.6, .1], IRON, { bevel: .02 }); s.tube([[.1, .5, -.09], [2, 5.3, -.09]], .05, IRON, 6); return s; }
/** the brake: its foot is the origin, its grip is red and too thick for one hand */
export function lever(): Shape { const s = new Shape(); s.box([-.14, -.02, -.2], [.14, .2, .2], IRON, { bevel: .02 }); s.tube([[0, .1, 0], [0, 1.3, 0]], .032, STEEL, 8, true); s.tube([[0, 1.24, 0], [0, 1.56, 0]], .045, { scan: 'metal-flaking', tint: [1.6, .3, .2], grime: .3 }, 10, true); return s; }
