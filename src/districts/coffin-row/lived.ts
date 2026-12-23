// The twelve homes at the foot of the climb, each somebody's in particular. Everybody looks into these from an arm's length, so nothing here is left to chance: who sleeps on
// what, what stands on the shelf, how far the curtain is drawn. Everywhere else on the row the dice decide (racks.ts). Nothing here is firm.
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { cloth, type Tint } from './cloth';
import { type Cell, cells, HOME, type Rack } from './racks';

const plain = (t: Tint, k = 1, wet = 0): Paint => ({ scan: 'plain', tint: [t[0] * k, t[1] * k, t[2] * k], wet, grime: .35 });
const PLANK: Paint = { scan: 'wood-planks', tint: [1.1, .85, .62], wet: 0, grime: .5 }, SEAM: Paint = { scan: 'wood-dark', tint: [.5, .4, .32], wet: 0, grime: .7 };
const CREAM: Tint = [.42, .36, .26], RED: Tint = [.29, .07, .04], SLATE: Tint = [.08, .117, .19], GREEN: Tint = [.066, .17, .12], NAVY: Tint = [.034, .056, .112], OCHRE: Tint = [.3, .19, .06], ROSE: Tint = [.3, .13, .11];
type Thing = 'stack' | 'tins' | 'plant' | 'clock' | 'books' | 'shirt' | 'calendar' | 'bowl';
interface Lived {
  /** the blanket's two colours; none: the bed is made, and somebody is at work */ blanket: readonly [Tint, Tint] | null;
  /** the wall behind */ wall: Tint; things: readonly Thing[];
  /** the curtain, over so much of the opening, from the left or the right; `print`: small flowers on it */ curtain?: { tint: Tint; share: number; from: 'left' | 'right'; print?: Tint; stripe?: Tint };
}
/** by rack (racks.ts, FULL), then left and right from the foot up */
export const LIVED: Readonly<Record<number, readonly Lived[]>> = {
  7: [
    { blanket: [RED, CREAM], wall: [.5, .42, .3], things: ['tins', 'books'], curtain: { tint: NAVY, share: .45, from: 'left' } },
    { blanket: [SLATE, CREAM], wall: [.34, .42, .36], things: ['stack', 'calendar'], curtain: { tint: OCHRE, share: .4, from: 'right', stripe: RED } },
    { blanket: [GREEN, CREAM], wall: [.5, .42, .3], things: ['plant', 'clock', 'tins'], curtain: { tint: CREAM, share: .42, from: 'right', print: RED } },
    { blanket: null, wall: [.46, .34, .3], things: ['stack', 'shirt', 'bowl'], curtain: { tint: GREEN, share: .55, from: 'left' } },
    { blanket: [ROSE, SLATE], wall: [.34, .42, .36], things: ['books', 'calendar'], curtain: { tint: RED, share: .6, from: 'left' } },
    { blanket: [RED, OCHRE], wall: [.5, .42, .3], things: ['tins', 'plant'], curtain: { tint: SLATE, share: .4, from: 'right', stripe: CREAM } },
  ],
  8: [
    { blanket: [RED, CREAM], wall: [.46, .34, .3], things: ['stack', 'bowl', 'calendar'], curtain: { tint: SLATE, share: .42, from: 'left' } },
    { blanket: [SLATE, CREAM], wall: [.5, .42, .3], things: ['books', 'tins', 'clock'], curtain: { tint: CREAM, share: .45, from: 'right', print: ROSE } },
    // (she sits on the edge of this one: people.ts)
    { blanket: [ROSE, CREAM], wall: [.34, .42, .36], things: ['shirt', 'clock'] },
    { blanket: [GREEN, OCHRE], wall: [.5, .42, .3], things: ['tins', 'plant', 'calendar'], curtain: { tint: RED, share: .5, from: 'right' } },
    { blanket: null, wall: [.5, .42, .3], things: ['stack', 'books'], curtain: { tint: NAVY, share: .62, from: 'left', stripe: SLATE } },
    { blanket: [RED, CREAM], wall: [.46, .34, .3], things: ['plant', 'tins', 'clock'], curtain: { tint: CREAM, share: .55, from: 'right', print: RED } },
  ],
};
/** which of them have their own lamp on: one in each row, by turns left and right */
export const INSIDE = (c: Cell): boolean => (c.row + c.side + c.rack.id) % 2 === 0;
/** her bunk's edge: the rack, and which of its homes */
export const SITS = { rack: 8, home: 2 } as const;

/** A checked blanket over the front of the bed, in squares as wide as a hand, and down over the edge */
function checked(s: Shape, x0: number, x1: number, y: number, z0: number, z1: number, [a, b]: readonly [Tint, Tint], seed: number): void {
  const nx = 6, nz = Math.round((z1 - z0) / .13), mix = (i: number, k: number): Paint => { const n = (i % 2) + (k % 2); return plain([0, 1, 2].map((q) => (n === 0 ? a[q]! : n === 2 ? b[q]! * .8 : (a[q]! + b[q]! * .8) / 2)) as unknown as Tint); };
  const top = (i: number, k: number): V3 => { const u = i / nx, v = k / nz; return [x0 + (x1 - x0) * u, y + .018 * Math.sin(u * 5 + seed) * Math.sin(v * 7 + seed * 2) + .03 * Math.sin(Math.PI * u) - .03 * u ** 8 - .03 * (1 - u) ** 8, z0 + (z1 - z0) * v]; };
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) s.quad(top(i, k + 1), top(i + 1, k + 1), top(i + 1, k), top(i, k), mix(i, k));
  for (let i = 0; i < nx; i++) { const p = top(i, nz), q = top(i + 1, nz), d = .1 + .02 * hash2(i, seed); s.quad([p[0], p[1] - d, z1 + .012], [q[0], q[1] - d, z1 + .012], q, p, mix(i, nz)); }
}
const THINGS: Readonly<Record<Thing, (s: Shape, x: number, y: number, out: number, seed: number) => void>> = {
  /** bedding, folded by somebody who has folded it every day for thirty years */
  stack(s, x, y, out, seed) { const all = [SLATE, CREAM, RED, GREEN] as const; for (let i = 0; i < 4; i++) { const w = .16 - .008 * i, h = .055; s.box([x - w, y + i * h, out - .24], [x + w, y + (i + 1) * h - .003, out - .02], plain(all[(i + Math.floor(seed * 7)) % 4]!, 1.15), { bevel: .02 }); } },
  tins(s, x, y, out, seed) {
    for (let i = 0; i < 3; i++) {
      const r = .062 + .014 * hash2(i, seed * 90), h = .07 + .06 * hash2(i, seed * 91), u = x + (i - 1) * .145, z = out - .1 - .07 * (i % 2), t = [RED, OCHRE, GREEN][(i + Math.floor(seed * 5)) % 3]!;
      s.tube([[u, y, z], [u, y + h, z]], r, plain(t, 1.4, .3), 12); s.tube([[u, y + h * .35, z], [u, y + h * .65, z]], r + .002, plain(CREAM, .9, .3), 12); s.tube([[u, y + h, z], [u, y + h + .014, z]], r + .004, plain(t, 1.8, .4), 12, true);
    }
  },
  plant(s, x, y, out, seed) {
    const z = out - .13; s.tube([[x, y, z], [x, y + .1, z]], .062, plain([.26, .1, .05]), 10, true); s.tube([[x, y + .095, z], [x, y + .115, z]], .07, plain([.3, .12, .06]), 10, true);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + seed * 6, lean = .35 + .75 * hash2(i, seed * 80), long = .15 + .1 * hash2(i, seed * 81), w = .03, c = Math.cos(a), n = Math.sin(a), at = (k: number, side: number): V3 => { const far = long * k * Math.sin(lean), up = long * k * Math.cos(lean) - .06 * k * k; return [x + c * far - n * side, y + .11 + up, z + n * far + c * side]; };
      const leaf = plain([.05, .13 + .05 * hash2(i, 5), .035]); for (const flip of [1, -1]) { s.quad(at(0, -.004 * flip), at(0, .004 * flip), at(.55, w * flip), at(.55, -w * flip), leaf); s.quad(at(.55, -w * flip), at(.55, w * flip), at(1, .002 * flip), at(1, -.002 * flip), leaf); }
    }
  },
  /** on the wall at the bed's head; every one shows another hour */
  clock(s, x, y, out, seed) {
    const z = out - 1.55, c: V3 = [x, y + .5, z]; s.tube([c, [c[0], c[1], z + .035]], .115, plain([.16, .1, .06], 1, .3), 18, true); s.tube([[c[0], c[1], z + .03], [c[0], c[1], z + .038]], .1, plain([.55, .5, .4]), 18, true);
    for (const [a, long, w] of [[seed * 6.3, .05, .007], [seed * 41, .08, .005]] as const) { const u = Math.sin(a), v = Math.cos(a); s.quad([c[0] - v * w, c[1] + u * w, z + .041], [c[0] + v * w, c[1] - u * w, z + .041], [c[0] + u * long + v * w, c[1] + v * long - u * w, z + .041], [c[0] + u * long - v * w, c[1] + v * long + u * w, z + .041], plain([.02, .02, .02])); }
  },
  books(s, x, y, out, seed) { let u = x - .15; for (let i = 0; i < 7; i++) { const w = .02 + .02 * hash2(i, seed * 60), h = .13 + .06 * hash2(i, seed * 61); s.box([u, y, out - .2], [u + w, y + h, out - .06], plain([RED, SLATE, OCHRE, GREEN, CREAM][Math.floor(hash2(i, seed * 62) * 5)]!, 1.2), { bevel: .004 }); u += w + .003; } },
  /** a shirt on a hanger from the roof */
  shirt(s, x, y, out, seed) { const z = out - .42, top = y + .68; s.tube([[x - .14, top - .08, z], [x, top, z], [x + .14, top - .08, z]], .006, SEAM, 5); cloth(s, { at: [x - .14, top - .08, z], wide: .28, long: .4, folds: 3, tint: CREAM, seed: Math.floor(seed * 900) }); },
  calendar(s, x, y, out) { const z = out - 1.57; s.box([x - .11, y + .2, z], [x + .11, y + .56, z + .01], plain(CREAM, 1.2)); s.box([x - .1, y + .37, z + .01], [x + .1, y + .55, z + .014], plain([.12, .2, .24])); s.quad([x - .1, y + .37, z + .016], [x + .1, y + .37, z + .016], [x + .02, y + .49, z + .016], [x - .03, y + .47, z + .016], plain([.3, .14, .1])); for (let k = 0; k < 3; k++) s.box([x - .09, y + .23 + k * .04, z + .01], [x + .09, y + .24 + k * .04, z + .013], plain(RED)); },
  bowl(s, x, y, out) { const z = out - .12; s.tube([[x, y, z], [x, y + .055, z]], .062, plain([.4, .42, .42], 1, .6), 12); s.tube([[x, y + .04, z], [x, y + .046, z]], .056, plain([.4, .26, .1]), 12, true); for (const q of [0, .016]) s.tube([[x - .11, y + .06, z + q], [x + .1, y + .066, z - .03 + q]], .0035, PLANK, 5); },
};
/** One home, in its rack's frame. The wooden box is the catalogue's bare one (things.ts) */
function home(s: Shape, c: Cell, how: Lived): void {
  const [x, y0] = c.at, y = y0 + .055, out = HOME.front - .09, back = HOME.front - HOME.deep + .06, w = HOME.wide / 2 - .045, seed = hash2(c.seed, 301);
  // paper on the boards inside, browner where it meets them: between two homes it is dark
  s.quad([x - w, y, back], [x + w, y, back], [x + w, y0 + .8, back], [x - w, y0 + .8, back], plain(how.wall, .8)); for (const q of [-1, 1]) { const u = x + q * w; s.quad(...(q < 0 ? [[u, y, out], [u, y, back], [u, y0 + .8, back], [u, y0 + .8, out]] : [[u, y, back], [u, y, out], [u, y0 + .8, out], [u, y0 + .8, back]]) as [V3, V3, V3, V3], plain(how.wall, .62)); s.box([u - .02, y, out - .03], [u + .02, y0 + .8, out], SEAM); }
  // the bed takes the side that the curtain leaves free; what they own stands beside it, at the front, where a hand finds it from the road
  const right = how.curtain ? how.curtain.from === 'left' : c.side === 1, b0 = right ? x + w - .76 : x - w + .01, b1 = b0 + .75, bed = y + .11, free = right ? x - w + .2 : x + w - .2;
  s.box([b0, y, back + .05], [b1, bed, out - .02], plain(CREAM, .75), { bevel: .03 }); s.box([b0 + .14, bed - .01, back + .1], [b1 - .14, bed + .1, back + .42], plain(CREAM, 1.25), { bevel: .04 });
  if (how.blanket) checked(s, b0 - .01, b1 + .01, bed + .035, back + .55, out, how.blanket, c.seed); else s.box([b0 + .06, bed, out - .5], [b1 - .06, bed + .13, out - .12], plain(SLATE, 1.1), { bevel: .045 });
  // a shelf at the side, over the foot of the bed: tins, books and bowls stand on it, bedding and plants below
  const shelf = y + .4, on = how.things.filter((t) => t === 'tins' || t === 'books' || t === 'bowl'), low = how.things.filter((t) => t === 'stack' || t === 'plant');
  if (on.length) s.box([free - .21, shelf - .02, out - .3], [free + .21, shelf, out - .03], PLANK, { bevel: .005 });
  on.forEach((t, i) => THINGS[t](s, free, i ? y : shelf, out - .04 - .02 * i, hash2(c.seed, 310 + i))); low.forEach((t, i) => THINGS[t](s, free, y + (on.length > 1 ? .001 : 0), out - .05 - (on.length > 1 ? .28 : 0) - i * .1, hash2(c.seed, 320 + i)));
  for (const t of how.things) if (t === 'clock' || t === 'calendar' || t === 'shirt') THINGS[t](s, t === 'shirt' ? free : x + (t === 'calendar' ? -.22 : .24), y, out, seed);
  if (!how.curtain) return; const { tint, share, from, print, stripe } = how.curtain, long = (HOME.wide - .1) * share, a = from === 'left' ? x - w : x + w - long, top = y0 + .8, z = HOME.front + .035;
  s.tube([[x - w, top + .01, z], [x + w, top + .01, z]], .007, SEAM, 5); for (let k = 0; k < 7; k++) { const u = a + long * (k + .5) / 7; s.tube([[u, top + .02, z - .008], [u, top + .02, z + .008]], .014, SEAM, 7); }
  cloth(s, { at: [a, top, z], wide: long, long: .7 + .04 * hash2(c.seed, 330), folds: Math.round(long / .085), tint, deep: 1.7, seed: c.seed + 700, ...(stripe ? { stripe: { every: 4, tint: stripe } } : {}), ...(print ? { print } : {}) });
}
export function lived(s: Shape, r: Rack): void { const all = LIVED[r.id]; if (all) for (const [i, c] of cells(r).entries()) home(s, c, all[i]!); }
