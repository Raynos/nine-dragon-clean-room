// What falls off the city, once somebody has picked it up: hats, shoes, umbrellas, cases, cages and clocks, each with a paper tag. They hang in rows on the bare pillars and stand on shelves in the
// three bays between them, where their owners come to look. What still lies in the net and what is falling into it: net.ts, falls.ts.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { ball, cloth, plain, turned } from '../../look/things/make';
import { Y } from './where';

const WOOD: Paint = { scan: 'wood-planks', tint: [.85, .68, .46], grime: .6, wet: .2 }, DARK: Paint = { scan: 'wood-dark', tint: [.66, .5, .36], grime: .5, wet: .3 }, STRAW = plain([.62, .44, .18], { grime: .3 }), FELT = plain([.09, .07, .06]), LEATHER = plain([.24, .11, .05], { wet: .4 }), IRON = plain([.05, .055, .06], { wet: .5, metal: .4 }), BRASS = plain([.7, .46, .16], { metal: .9, wet: .6 }), PAPER = plain([.86, .8, .66]), TWINE = plain([.4, .32, .2]), SOLE = plain([.03, .025, .02]);
const CLOTHS: readonly Paint[] = ([[.5, .05, .035], [.06, .17, .34], [.62, .4, .08], [.07, .26, .17], [.42, .12, .24], [.5, .46, .38]] as const).map((c) => plain(c, { grime: .2 }));
/** the kinds: those that hang by their top at 0, and those that stand on their foot at 0 */
export const HANGS = ['hat', 'felt', 'umbrella', 'open', 'shoes', 'coat', 'cage', 'fan', 'bag', 'kettle'] as const, STANDS = ['case', 'hat', 'cage', 'clock', 'shoes', 'kettle', 'case', 'pile', 'drum'] as const;
export type Kind = (typeof HANGS)[number] | (typeof STANDS)[number];
const hue = (n: number): Paint => CLOTHS[n % CLOTHS.length]!;
/** one thing, its front to +z, its middle at x 0. `up`: it hangs with its top at 0, else its foot is there. As high as it says */
const TALL: Readonly<Record<Kind, number>> = { hat: .22, felt: .2, umbrella: .85, open: .5, shoes: .26, coat: .95, cage: .5, fan: .34, bag: .46, kettle: .3, case: .42, clock: .36, pile: .4, drum: .28 };
export function thing(s: Shape, kind: Kind, n: number, hangs: boolean, at: V3 = [0, 0, 0], turn = 0): void {
  s.at([at[0], at[1] - (hangs ? TALL[kind] : 0), at[2]], turn, () => {
    switch (kind) {
      case 'hat': if (hangs) { turned(s, [0, .1, .07], [[.02, .13], [.1, .08], [.27, -.06], [.26, -.075]], STRAW, 12); } else turned(s, [0, 0, 0], [[.27, 0], [.26, .015], [.1, .15], [.02, .2]], STRAW, 12); break;
      case 'felt': s.at([0, .1, .05], 0, () => { turned(s, [0, 0, 0], [[.19, 0], [.18, .02], [.1, .025], [.105, .12], [.03, .14]], n % 2 ? FELT : hue(n), 12); }); break;
      case 'umbrella': turned(s, [0, 0, .05], [[.008, 0], [.05, .1], [.06, .5], [.025, .62]], hue(n), 8); s.tube([[0, .6, .05], [0, .8, .05], [.03, .85, .05], [.07, .82, .05], [.07, .77, .05]], .012, DARK, 5); break;
      case 'open': for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = (i + 1) / 8 * Math.PI * 2, p = (q: number, r: number, z: number): V3 => [Math.cos(q) * r, .25 + Math.sin(q) * r, z]; s.quad(p(a, .44, .04), p(b, .44, .04), p(b, .02, .2), p(a, .02, .2), hue(n + (i % 2 ? 0 : n % 3))); s.quad(p(b, .44, .04), p(a, .44, .04), p(a, .02, .2), p(b, .02, .2), hue(n)); } break;
      case 'shoes': for (const x of [-.07, .07]) { s.box([x - .042, 0, -.06], [x + .042, .05, .16], SOLE, { bevel: .012 }); s.box([x - .04, .04, -.06], [x + .04, .15, .04], n % 3 ? LEATHER : hue(n), { bevel: .015 }); s.box([x - .038, .04, .03], [x + .038, .085, .15], n % 3 ? LEATHER : hue(n), { bevel: .018 }); } if (hangs) s.tube([[-.07, .14, 0], [0, .26, .01], [.07, .14, 0]], .005, TWINE, 3); break;
      case 'coat': for (const side of [1, -1]) cloth(s, (u, v) => [(u - .5) * (.42 + v * .16) * (v < .12 ? .6 + v * 3.3 : 1), .88 - v * .86, .06 + side * (.045 + .02 * Math.sin(u * 14 + n))], 6, 4, hue(n)); for (const x of [-1, 1]) s.tube([[x * .19, .82, .06], [x * .27, .6, .07], [x * .26, .36, .08]], .05, hue(n), 6, true); s.tube([[-.2, .84, .06], [0, .9, .06], [.2, .84, .06]], .012, DARK, 4); break;
      case 'cage': s.box([-.15, 0, -.08], [.15, .03, .2], DARK); for (let i = 0; i <= 5; i++) { const x = -.14 + i * .056; for (const z of [-.07, .19]) s.tube([[x, .03, z], [x, .3, z], [x * .5, .42, .06]], .005, BRASS, 3); } for (const z of [0, .06, .12]) for (const x of [-.14, .14]) s.tube([[x, .03, z], [x, .3, z], [x * .5, .42, .06]], .005, BRASS, 3); s.tube([[0, .42, .06], [0, .5, .06]], .01, BRASS, 4); break;
      case 'fan': for (let i = 0; i < 7; i++) { const a = Math.PI * (.14 + i * .103), b = a + Math.PI * .095, p = (q: number, r: number): V3 => [Math.cos(q) * r, Math.sin(q) * r, .03 + (i % 2) * .012]; s.quad(p(a, .1), p(a, .33), p(b, .33), p(b, .1), hue(n), { normal: [0, 0, 1] }); } s.tube([[0, 0, .03], [0, .1, .03]], .014, DARK, 4); break;
      case 'bag': s.box([-.16, 0, 0], [.16, .24, .1], n % 2 ? LEATHER : hue(n), { bevel: .025 }); s.tube([[-.13, .23, .05], [-.08, .42, .05], [.08, .42, .05], [.13, .23, .05]], .01, LEATHER, 4); s.box([-.03, .1, .1], [.03, .15, .112], BRASS); break;
      case 'kettle': turned(s, [0, 0, .1], [[.08, 0], [.12, .05], [.11, .14], [.04, .18], [.015, .2]], n % 2 ? BRASS : IRON, 12); s.tube([[.1, .08, .1], [.17, .13, .1], [.2, .18, .1]], .017, n % 2 ? BRASS : IRON, 5, true); s.tube([[-.09, .15, .1], [-.05, .27, .1], [.05, .27, .1], [.09, .15, .1]], .009, DARK, 4); break;
      case 'case': { const w = .22 + (n % 3) * .05, h = .3 + (n % 2) * .08, p = n % 3 ? LEATHER : hue(n); s.box([-w, 0, -.08], [w, h, .1], p, { bevel: .02 }); for (const x of [-w * .55, w * .55]) s.box([x - .02, -.002, -.085], [x + .02, h + .004, .106], DARK); s.tube([[-.06, h, .01], [-.05, h + .05, .01], [.05, h + .05, .01], [.06, h, .01]], .01, DARK, 4); break; }
      case 'clock': s.box([-.13, 0, -.05], [.13, .3, .08], DARK, { bevel: .02 }); s.tube([[0, .17, .08], [0, .17, .092]], .1, PAPER, 14, true); s.box([-.006, .17, .093], [.006, .25, .097], IRON); s.box([-.004, .165, .093], [.06, .177, .097], IRON); break;
      case 'pile': for (let i = 0; i < 5; i++) s.box([-.2 + i % 2 * .03, i * .075, -.12], [.18 + i % 2 * .03, i * .075 + .07, .12], hue(n + i), { bevel: .02 }); break;
      case 'drum': turned(s, [0, 0, 0], [[.14, 0], [.17, .06], [.17, .2], [.14, .26], [0, .265]], hue(n), 14); break;
    }
    // its tag, on a thread
    if (n % 4) s.at([.1 + n % 3 * .02, TALL[kind] * .3, .2], (n * 37) % 40 - 20, () => { s.quad([-.035, -.05, 0], [.035, -.05, 0], [.035, .05, 0], [-.035, .05, 0], PAPER, { normal: [0, 0, 1] }); s.quad([.035, -.05, 0], [-.035, -.05, 0], [-.035, .05, 0], [.035, .05, 0], PAPER, { normal: [0, 0, -1] }); s.tube([[0, .05, 0], [-.03, .12, -.07]], .003, TWINE, 3); });
  });
}
/** the pillars' faces to the way: from x to x at z, looking to the south (0) or north (180). `boards`: planks behind it, over two of the city's faces that lie in one plane and flicker */
export const FACES = [[-30.7, -27.3, 91.95, 180], [-30.3, -27.8, 85.56, 0], [-21.2, -16.9, 91.35, 180], [-21.2, -18.7, 86.01, 0], [-10.3, -7.7, 90.7, 180, 'boards'], [-1.3, 3.3, 91.48, 180], [9.7, 12.5, 90.7, 180, 'boards'], [10.7, 12.5, 87.3, 0, 'boards'], /* (the way runs close along these two: nothing hangs in it) */ [19, 23, 81.99, 180, 'high'], [30, 32.8, 82.44, 180, 'high']] as const satisfies readonly (readonly [x0: number, x1: number, z: number, turn: number, how?: 'boards' | 'high'])[];
/** the bays: the middle, half as wide, and where their back wall is */
export const BAYS = [{ x: -14.1, half: 2, back: 96.1 }, { x: -4.2, half: 2, back: 96.1 }, { x: 6.2, half: 2, back: 96.1 }] as const;
/** over the way hangs nothing lower than this (m) */ export const OVER = 2.75;
const ROWS = [1.25, 2, 2.8, 3.6, 4.4] as const, HIGH = [2.75, 3.55, 4.35] as const, BOARDS = [.35, 1.05, 1.75, 2.45] as const, LIT = [1, .55, .2] as const;

/** rows of pegs: a batten each, and on every peg something else */
function pegs(s: Shape, x0: number, x1: number, z: number, turn: number, seed: number, how?: 'boards' | 'high'): void {
  const r = dice(seed), wide = x1 - x0, n = Math.floor(wide / .37); s.at([(x0 + x1) / 2, Y, z], turn, () => { if (how === 'boards') s.box([-wide / 2, .02, 0], [wide / 2, 4.85, .012], DARK); if (how === 'boards') for (let i = 0; i < 10; i++) { const v = .75 + r() * .4, w = wide / 10; s.box([-wide / 2 + i * w + .004, .02, 0], [-wide / 2 + (i + 1) * w - .004, 4.9 + r() * .12, .03], { ...WOOD, tint: [1.15 * v, .92 * v, .64 * v] }); } for (const [k, y] of (how === 'high' ? HIGH : ROWS).entries()) {
    s.box([-wide / 2, y + .03, .01], [wide / 2, y + .11, .05], WOOD, { bevel: .006 });
    for (let i = 0; i < n; i++) { const x = (i + .5) / n * wide - wide / 2, q = Math.floor(r() * 97), kind = HANGS[Math.floor(r() * HANGS.length)]!; s.tube([[x, y + .06, .03], [x, y + .08, .11]], .012, DARK, 4); if (r() < .06) continue; /* (big ones only where there is room under them) */ thing(s, k && (kind === 'coat' || kind === 'umbrella') && r() < .4 ? 'hat' : kind, q, true, [x, y + .05 + (r() - .5) * .03, .05], (r() - .5) * 16); }
  } });
}
/** a bay: shelves along its back wall, a beam across its mouth from which open umbrellas and cages hang, cases on the floor, and a lantern that fell and still burns */
function bay(s: Shape, { x: mid, half, back }: (typeof BAYS)[number], seed: number): void {
  const r = dice(seed); s.at([mid, Y, back], 180, () => {
    for (const x of [-half + .1, 0, half - .1]) s.box([x - .04, 0, .02], [x + .04, 2.9, .5], DARK, { bevel: .006 });
    for (const y of BOARDS) { s.box([-half, y - .04, .03], [half, y, .52], WOOD, { bevel: .006 }); for (let i = 0; i < 8; i++) { const x = -half + .3 + i * (half * 2 - .6) / 7; if (r() < .07 || Math.abs(x) < .1) continue; thing(s, STANDS[Math.floor(r() * STANDS.length)]!, Math.floor(r() * 97), false, [x, y, .28 + (r() - .5) * .1], (r() - .5) * 40); } }
    for (let i = 0; i < 7; i++) thing(s, i % 3 ? 'case' : 'pile', Math.floor(r() * 97), false, [(i < 4 ? -1 : 1) * (half - .35 - (i % 2) * .1), i % 2 ? 0 : .001, 1 + i % 4 * .52], (i < 4 ? 90 : -90) + (r() - .5) * 30);
    const front = back - 91.7; s.tube([[-half - .3, 3.25, front], [half + .3, 3.25, front]], .05, DARK, 6, true); for (let i = 0; i < 7; i++) { const x = -half + .28 + i * (half * 2 - .56) / 6, low = 3.2 - (i % 2) * .12; s.tube([[x, 3.24, front], [x, low, front]], .006, TWINE, 3); if (i === 3) continue; thing(s, i % 2 ? 'cage' : 'open', i * 5 + seed, true, [x, low, front - .1], (r() - .5) * 50); }
    s.at([0, 2.7, front], 0, () => { const n = s.lamps.length; lantern(s, { size: .26, colour: [1, .5, .13] }); s.lamps.length = n; s.lamp({ at: [0, -.2, .5], colour: LIT, power: 17, reach: 6.5, kind: 'lamp' }); });
  });
}
export function found({ walls: s }: Block): void {
  for (const [i, [x0, x1, z, turn, how]] of FACES.entries()) pegs(s, x0, x1, z, turn, 31 + i * 7, how); for (const [i, b] of BAYS.entries()) bay(s, b, 5 + i * 11);
  // (between the pillars by the red gate no other lamp comes)
  s.lamp({ at: [11.1, Y + 3.3, 88.9], colour: LIT, power: 20, reach: 6, kind: 'lamp' });
  // where they are sorted: a table before the last bay's shelves, with a scale's weight of small things on it
  s.at([TABLE.x, Y, TABLE.z], 0, () => { s.box([-.8, .78, -.38], [.8, .84, .38], WOOD, { bevel: .01 }); for (const x of [-.7, .7]) for (const z of [-.3, .3]) s.box([x - .035, 0, z - .035], [x + .035, .78, z + .035], DARK); thing(s, 'clock', 3, false, [-.55, .84, 0], 200); thing(s, 'shoes', 4, false, [-.1, .84, .1], 150); thing(s, 'felt', 6, false, [.3, .84, -.05]); for (let i = 0; i < 4; i++) s.box([.5, .84 + i * .02, -.2 + i * .01], [.7, .858 + i * .02, .1 + i * .01], PAPER); ball(s, [.15, .87, .2], .03, BRASS, 6); });
}
/** where who sorts them has the table */ export const TABLE = { x: 6.2, z: 93.6 } as const;
export const foundSolids = (): Solid[] => [
  ...BAYS.flatMap(({ x, half, back }): Solid[] => [{ tone: 'wall', x, y: Y + 1.45, z: back - .27, hx: half, hy: 1.45, hz: .25 }, ...[-1, 1].map((k): Solid => ({ tone: 'wall', x: x + k * (half - .32), y: Y + .22, z: back - 1.8, hx: .22, hy: .22, hz: 1.05 }))]),
  { tone: 'wall', x: TABLE.x, y: Y + .42, z: TABLE.z, hx: .8, hy: .42, hz: .38 },
];
