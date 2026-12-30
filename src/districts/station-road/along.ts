// A street measured as it runs: metres along its way, and metres across from its middle (+ on the right hand of whoever walks along). And what is laid out
// by that measure: the paving, and the yard lamp. For Station Road (things.ts) and the street to the south of it (../station-road-south).
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { painted, plain, turned } from '../../look/things/make';
import type { Solid } from '../../core/place';

const RAD = Math.PI / 180;
export interface Measure { /** a place on the street, and the turn that lets a thing there look across it to the other side, from + to - */ on(along: number, across: number, up?: number): { at: V3; turn: number }; LONG: number }
export function measure(way: readonly V3[]): Measure {
  const on = (along: number, across: number, up = 0): { at: V3; turn: number } => {
    let run = 0; for (let i = 0; i + 1 < way.length; i++) {
      const a = way[i]!, b = way[i + 1]!, dx = b[0] - a[0], dz = b[2] - a[2], long = Math.hypot(dx, dz); if (along > run + long && i + 2 < way.length) { run += long; continue; }
      const t = (along - run) / long, nx = -dz / long, nz = dx / long; return { at: [a[0] + dx * t + nx * across, a[1] + up, a[2] + dz * t + nz * across], turn: Math.atan2(-nx, -nz) / RAD };
    } throw new Error('off the road');
  };
  return { on, LONG: way.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - way[i]![0], b[2] - way[i]![2]), 0) };
}

const STONE: Paint = { scan: 'paving-slabs', tint: [.76, .82, .94], wet: .4, grime: .55 };
/** the paving, from one side of the street (metres across) to the other */
export function pave(wet: Shape, { on, LONG }: Measure, from: number, to: number): void {
  const N = Math.ceil(LONG / 3); for (let i = 0; i < N; i++) { const [p, q] = [LONG * i / N, LONG * (i + 1) / N], a = on(p, from).at, b = on(q, from).at, c = on(q, to).at, d = on(p, to).at; wet.quad(a, d, c, b, STONE, { normal: [0, 1, 0], uv: [[p, -from], [p, -to], [q, -to], [q, -from]] }); }
}

export const YARD: Paint = { scan: 'concrete-stained', tint: [.84, .87, .95], wet: .9, grime: 1 }, RIM: Paint = { scan: 'paving-granite', tint: [.85, .85, .85], wet: .8, grime: .9 };
/** a granite kerb's outline */ export const CURB = [[-.11, -.2], [.11, -.2], [.11, .11], [-.09, .11], [-.11, .09]] as const;
/** the ground beside the street, a hand (HAND, m) higher than the paving: from its granite kerb (metres across) to where it ends. With a floor of its own, for the city's lies lower */
export const HAND = .1;
export function terrace(wet: Shape, s: Shape, { on, LONG }: Measure, from: number, to: number): Solid[] {
  const N = Math.ceil(LONG / 4), out: Solid[] = [], wide = Math.max(1, Math.round((to - from) / 7)); for (let i = 0; i < N; i++) {
    const a = LONG * i / N, b = LONG * (i + 1) / N; for (let k = 0; k < wide; k++) { const m = from + .02 + (to - from) * k / wide, n = from + .02 + (to - from) * (k + 1) / wide, [p, q, r, t] = [on(a, m, HAND).at, on(b, m, HAND).at, on(b, n, HAND).at, on(a, n, HAND).at]; wet.quad(p, t, r, q, YARD, { normal: [0, 1, 0], uv: [[p[0], p[2]], [t[0], t[2]], [r[0], r[2]], [q[0], q[2]]] }); }
    const { at: [x, y, z], turn } = on((a + b) / 2, (from + to) / 2), t = turn * RAD / 2, far = on(b, to).at, there = on(a, to).at; out.push({ tone: 'floor', x, y: y + HAND - .2, z, hx: Math.max((b - a) / 2, Math.hypot(far[0] - there[0], far[2] - there[2]) / 2) + .4, hy: .2, hz: (to - from) / 2, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } });
  }
  s.sweep(CURB, Array.from({ length: N + 1 }, (_, i) => on(LONG * i / N, from).at), RIM); return out;
}

/** The same raised ground where it is no strip along the street: between two lines that run from the south to the north (their x at a z), from z0 up to z1 (north of it) */
export function field(wet: Shape, west: (z: number) => number, east: (z: number) => number, z0: number, z1: number, up: number): Solid[] {
  const out: Solid[] = [], N = Math.ceil((z0 - z1) / 3), fine = 3; for (let i = 0; i < N; i++) {
    const a = z0 + (z1 - z0) * i / N, b = z0 + (z1 - z0) * (i + 1) / N, wide = Math.max(1, Math.round((east((a + b) / 2) - west((a + b) / 2)) / 5));
    for (let k = 0; k < wide; k++) { const x = (z: number, n: number): number => west(z) + (east(z) - west(z)) * n / wide, p: V3 = [x(a, k), up, a], q: V3 = [x(a, k + 1), up, a], r: V3 = [x(b, k + 1), up, b], t: V3 = [x(b, k), up, b]; wet.quad(p, q, r, t, YARD, { normal: [0, 1, 0], uv: [p, q, r, t].map((c) => [c[0], c[2]] as const) }); }
    for (let k = 0; k < fine; k++) { const z = a + (b - a) * (k + .5) / fine, half = Math.abs(b - a) / fine / 2, x0 = west(z), x1 = east(z); if (x1 - x0 > .1) out.push({ tone: 'floor', x: (x0 + x1) / 2, y: up - .2, z, hx: (x1 - x0) / 2, hy: .2, hz: half + .01 }); }
  }
  return out;
}

const IRON = painted([.03, .07, .055], { wet: .6 }), SHADE = plain([.03, .1, .07], { wet: .9, grime: .8 }), INNER = plain([.95, .74, .48], { glow: .02 }), BULB = plain([1, .74, .42], { glow: .7 });
/** a yard lamp on a tall iron post, its enamel shade 1.5 m out before it */
export function yardLamp(s: Shape): void {
  s.stem([0, 0, 0], .06, 4.7);
  turned(s, [0, 0, 0], [[.16, 0], [.16, .06], [.12, .1], [.1, .42], [.06, .5], [.05, 4.4], [.07, 4.44], [.03, 4.7], [0, 4.74]], IRON, 10);
  s.tube([[0, 4.3, 0], [0, 4.62, .5], [0, 4.7, 1.1], [0, 4.55, 1.5]], .024, IRON, 6, true); s.tube([[0, 3.7, 0], [0, 4.2, .3], [0, 4.63, .7]], .014, IRON, 5);
  turned(s, [0, 4.2, 1.5], [[.34, 0], [.35, .012], [.27, .1], [.09, .22], [.06, .34], [0, .35]], SHADE, 16); turned(s, [0, 4.2, 1.5], [[0, .2], [.09, .19], [.265, .085], [.335, .006]], INNER, 16); turned(s, [0, 4.17, 1.5], [[0, 0], [.04, .01], [.06, .06], [.04, .12], [.02, .16]], BULB, 8);
  s.lamp({ at: [0, 4.05, 1.5], colour: [1, .72, .42], power: 48, reach: 12, kind: 'lamp' });
}
