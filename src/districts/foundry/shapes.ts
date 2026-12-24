// The Foundry's shapes: all that is drawn and reckoned, without a picture, so that a worker can do it (src/zone/city/shapes.ts).
import type { Solid } from '../../core/place';
import { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { overWay } from '../../look/street/over-way';
import type { Shapes } from '../../zone/city/shapes';
import { USUAL, colour } from './beat';
import { KITCHEN, RACK, bricked, kitchen, overhead, slag } from './bend';
import { rail } from '../../look/parts/parts';
import { hall, hallShade, hallSolids, inHall } from './hall';
import { CUT, STAIR, around, east, rails, stairHead, west } from './stair';
import { BED, CHANNEL, COOLING, DEEP, FLOOR, FURNACE, GLOWS, GRATE, GRILLE, HAMMER, OPEN, PASSAGE, PIECE, PLATE, PLATES, SHOPS, TAP, WEST, inPassage, south, spot } from './where';
import { BRICK, EMBER, IRON, RUST, SAND, SOOT, TIN, WHITE, WOOD, works } from './works';

export interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
/** a box on the paving: its middle, how far along the street and across it */
export const flat = (s: number, q: number, along: number, across: number, low: number, high: number): Flat => { const [x, , z] = spot(s, q); return { x, y: FLOOR + (low + high) / 2, z, hx: across, hy: (high - low) / 2, hz: along, yaw: south(s) * Math.PI / 180 }; };
export const PAVING: Paint = { scan: 'paving-blocks', tint: [.76, .48, .36], grime: .85, wet: .4 }, SLAB: Paint = { scan: 'concrete-dark', tint: [.36, .32, .3], grime: 1, wet: .35 }, CHAR: Paint = { scan: 'concrete-dark', tint: [.3, .26, .25], grime: 1, wet: .1 }, DARK: Paint = { scan: 'plain', tint: [.004, .005, .006] };
/** m along the street from one row to the next */
const STEP = 1.4;
export const steps = (a: number, b: number, by = STEP): number[] => { const n = Math.max(1, Math.round((b - a) / by)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
/** a ribbon along the street between two lines, `y` over the paving */
export function ribbon(s: Shape, a: number, b: number, q0: number, q1: number, y: number, paint: Paint): void { const at = steps(a, b); for (let i = 1; i < at.length; i++) { const u = at[i - 1]!, v = at[i]!; s.quad(spot(v, q0, y), spot(v, q1, y), spot(u, q1, y), spot(u, q0, y), paint, { normal: [0, 1, 0], uv: [[q0, v], [q1, v], [q1, u], [q0, u]] }); } }
/** the same, but with the stair's hole left out of it, once that is open */
function paved(s: Shape, a: number, b: number, q0: number, q1: number, y: number, paint: Paint): void {
  if (!STAIR.open || a >= CUT.from || b <= CUT.to) return ribbon(s, a, b, q0, q1, y, paint);
  ribbon(s, a, CUT.from, q0, q1, y, paint); ribbon(s, CUT.to, b, q0, q1, y, paint); const at = steps(CUT.from, CUT.to, .6), lie = (u: number, v: number, [a0, a1]: readonly [number, number], [b0, b1]: readonly [number, number]): void => { if (a1 - a0 > .01 && b1 - b0 > .01) s.quad(spot(v, b0, y), spot(v, b1, y), spot(u, a1, y), spot(u, a0, y), paint, { normal: [0, 1, 0], uv: [[b0, v], [b1, v], [a1, u], [a0, u]] }); };
  for (let i = 1; i < at.length; i++) { const u = at[i - 1]!, v = at[i]!; lie(u, v, [q0, Math.min(q1, west(u))], [q0, Math.min(q1, west(v))]); lie(u, v, [Math.max(q0, east(u)), q1], [Math.max(q0, east(v)), q1]); }
}
/** its side: from `y0` to `y1` along the line q, seen from the east if `east` */
function side(s: Shape, a: number, b: number, q: number, y0: number, y1: number, east: boolean, paint: Paint): void { const at = steps(a, b); for (let i = 1; i < at.length; i++) { const [u, v] = east ? [at[i]!, at[i - 1]!] : [at[i - 1]!, at[i]!]; s.quad(spot(u, q, y0), spot(v, q, y0), spot(v, q, y1), spot(u, q, y1), paint, { u0: u, top: 9 }); } }

/** the paving, darker where the melt has spat for sixty years, and a gutter of slabs before each row */
function floor(wet: Shape): void {
  const { q, half, kerb } = CHANNEL, w = q - half - kerb, e = q + half + kerb, { from, to } = PIECE, g = GRILLE, g0 = g.s - g.half, g1 = g.s + g.half;
  ribbon(wet, from, to, -8.4, -6.2, 0, SLAB); paved(wet, from, OPEN.from, 6.2, 8.4, 0, SLAB); ribbon(wet, OPEN.from, OPEN.to, 6.2, OPEN.q + .3, 0, SLAB); ribbon(wet, OPEN.to, to, 6.2, 8.4, 0, SLAB); /* (under all of it one dark sheet: the strips' joints don't meet where the street turns, and the city's pale deck showed through) */ paved(wet, from, to, -8.4, 8.4, -.015, SLAB); ribbon(wet, OPEN.from - 4, OPEN.to + 1, 8.4, OPEN.q + .3, -.015, SLAB); ribbon(wet, from, to, -6.2, w - .9, 0, PAVING); ribbon(wet, from, to, w - .9, e + .9, 0, CHAR);
  ribbon(wet, from, to, e + .9, g.q - g.half, 0, PAVING); paved(wet, from, to, g.q + g.half, 6.2, 0, PAVING); ribbon(wet, from, g0, g.q - g.half, g.q + g.half, 0, PAVING); ribbon(wet, g1, to, g.q - g.half, g.q + g.half, 0, PAVING);
}
/** Soot, and rust that has run: patches on the paving, none alike. `s` and `q` are drawn by lot, so that none lies in the channel or on the grille */
function patches(s: Shape): void {
  const r = dice(7_301), kinds: readonly Paint[] = [[.5, .33, .26], [.58, .37, .28], [.72, .42, .27]].map(([r, g, b]) => ({ ...PAVING, tint: [r!, g!, b!] }));
  for (let n = 0; n < 34; n++) {
    const u = 25 + r() * 61, east = r() < .72, q = east ? -1.2 + r() * 6.6 : -6 + r() * 1.7, w = .35 + r() * (east ? .95 : .45), long = 1 + r() * 1.1; if (Math.hypot(u - GRILLE.s, q - GRILLE.q) < GRILLE.half * 1.5 + w * long || STAIR.open && u > CUT.from - w * long - .3 && u < CUT.to + w * long + .3 && q > 4.6 - w * 1.2) continue;
    const edge = Array.from({ length: 10 }, (_, i): V3 => { const a = -i / 10 * Math.PI * 2, k = w * (.68 + .5 * r()); return spot(u + Math.sin(a) * k * long, Math.min(east ? 6.1 : -3.55, Math.max(east ? -1.7 : -8.3, q + Math.cos(a) * k)), .004 + n * .00015); });
    for (const i of [1, 3, 5, 7]) s.quad(edge[0]!, edge[i]!, edge[i + 1]!, edge[i + 2]!, kinds[n % 3]!, { normal: [0, 1, 0] });
  }
}
/** the channel's two kerbs and its bottom. The melt in it is a mesh of its own (melt.ts) */
function channel(s: Shape): void {
  const { q, from, to, half, kerb, high } = CHANNEL; ribbon(s, from, to, q - half, q + half, .04, CHAR);
  for (const k of [-1, 1]) { const a = q + k * half, b = q + k * (half + kerb), lo = Math.min(a, b), hi = Math.max(a, b); ribbon(s, from, to, lo, hi, high, BRICK); side(s, from, to, hi, 0, high, true, BRICK); side(s, from, to, lo, 0, high, false, BRICK); for (const u of steps(from + .7, to, 2.8)) s.at(spot(u, q + k * (half + kerb + .03), 0), south(u), () => s.box([-.04, 0, -.05], [.04, high + .03, .05], IRON, { bevel: .01, skip: 'y' })); }
  for (const u of PLATES) s.at(spot(u, q, 0), south(u), () => { const { half: h, high: y, over: o } = PLATE; s.box([-o + .5, y - .05, -h], [o - .5, y, h], RUST, { bevel: .012 }); for (const k of [-1, 1]) { s.box([k > 0 ? o - .5 : -o, .16, -h], [k > 0 ? o : -o + .5, .2, h], RUST, { bevel: .012 }); for (const z of [-h + .1, h - .1]) s.box([k * (o - .55) - .05, 0, z - .05], [k * (o - .55) + .05, y - .05, z + .05], IRON, { skip: 'yY' }); } for (let i = 0; i < 7; i++) s.box([-o + .55, y, -h + .16 + i * .31], [o - .55, y + .012, -h + .2 + i * .31], IRON, { skip: 'y' }); });
}
/** the furnace: a brick belly in iron hoops, its mouth and spout over the channel's head, the blower's pipe, and a stack that goes up into the dark */
function furnace(s: Shape): void {
  s.at(spot(FURNACE.s, FURNACE.q), south(FURNACE.s), () => {
    const { r, high } = FURNACE, ring = (y: number, w: number): V3[] => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return [Math.cos(a) * w, y, Math.sin(a) * w] as V3; }), belly: readonly [number, number, Paint][] = [[.0, r + .25, SOOT], [.5, r + .25, SOOT], [.52, r, BRICK], [3.6, r, BRICK], [5, r * .72, SOOT], [6, r * .5, SOOT], [high, r * .42, RUST]];
    for (let j = 1; j < belly.length; j++) { const [y0, w0] = belly[j - 1]!, [y1, w1, paint] = belly[j]!, a = ring(y0, w0), b = ring(y1, w1); for (let i = 0; i < 20; i++) { const k = (i + 1) % 20; s.quad(a[k]!, a[i]!, b[i]!, b[k]!, paint, { u0: i * r * .314, v0: y0 }); } }
    for (const y of [.9, 1.9, 2.9, 3.55]) { const a = ring(y, r + .05); for (let i = 0; i < 20; i++) s.tube([a[i]!, a[(i + 1) % 20]!], .05, IRON, 5); }
    // the mouth, toward the channel and the street: white behind a frame, and a spout of brick down to the channel
    const turn = Math.atan2(CHANNEL.q - FURNACE.q, CHANNEL.from - FURNACE.s) * 180 / Math.PI;
    s.at([0, 0, 0], turn, () => { s.box([-.55, .42, r - .1], [.55, 1.35, r + .22], IRON, { bevel: .04, skip: 'z' }); s.box([-.36, .55, r + .2], [.36, 1.16, r + .235], WHITE, { skip: 'z' }); s.box([-.5, 0, r + .2], [-.3, .56, r + 1.35], BRICK, { bevel: .02, skip: 'y' }); s.box([.3, 0, r + .2], [.5, .56, r + 1.35], BRICK, { bevel: .02, skip: 'y' }); s.box([-.3, 0, r + .2], [.3, .34, r + 1.35], CHAR, { skip: 'y' }); s.lamp({ at: [0, 1.2, r + 1], colour: colour(.8), power: 40, reach: 11, kind: 'lamp' }); });
    s.tube([[r - .1, 1.3, -.3], [r + .75, 1.3, -.3], [r + .75, 1.3, -1.6]], .16, RUST, 10, true); s.box([r + .3, .1, -2.7], [r + 1.25, 1.65, -1.55], IRON, { bevel: .06 });
    // where the charge goes in: a platform with a ladder, and coke on it
    s.box([-r - .75, 3.7, -r - .6], [r * .4, 3.78, -r * .35], RUST); for (const x of [-r - .7, r * .35]) s.tube([[x, 0, -r - .55], [x, 4.75, -r - .55]], .035, IRON, 6); s.tube([[-r - .7, 4.75, -r - .55], [r * .35, 4.75, -r - .55]], .03, IRON, 6); for (let i = 0; i < 12; i++) s.tube([[-r - .7, .3 + i * .3, -r - .5], [-r - .25, .3 + i * .3, -r - .5]], .014, RUST, 5);
  });
}
/** the lever at the tap: a post, an arm and a rod into the furnace */
function tapLever(s: Shape): void { s.at(spot(TAP.s, TAP.q), south(TAP.s) - 90, () => { s.box([-.16, 0, -.16], [.16, .08, .16], IRON, { bevel: .015, skip: 'y' }); s.box([-.05, .08, -.05], [.05, .95, .05], IRON, { bevel: .01 }); s.tube([[0, .9, .07], [.12, 1.42, .1]], .026, RUST, 8, true); s.tube([[.12, 1.38, .1], [.15, 1.54, .11]], .036, WOOD, 8, true); s.tube([[0, .82, 0], [0, .82, 1.1]], .02, RUST, 6); }); }
/** where the channel ends: a bed of sand with moulds in rows, which fill one after the other (their melt is in melt.ts) */
function bed(s: Shape): void { const { from, to, q0, q1 } = BED; ribbon(s, from, to, q0, q1, .24, CHAR); side(s, from, to, q1, 0, .34, true, BRICK); side(s, from, to, q0, 0, .34, false, BRICK); for (const u of [from, to]) s.at(spot(u, (q0 + q1) / 2), south(u), () => s.box([-(q1 - q0) / 2 - .15, 0, -.12], [(q1 - q0) / 2 + .15, .34, .12], BRICK, { bevel: .02, skip: 'y' }));
  // (a black iron rim round it, and an iron grate across, on which one reaches the moulds: without them it was one flat orange bath)
  s.at(spot((from + to) / 2, (q0 + q1) / 2), south((from + to) / 2), () => {
    const l = (to - from) / 2 + .14, w = (q1 - q0) / 2 + .04; for (const k of [-1, 1]) { s.box([k * w - .09, .3, -l], [k * w + .09, .43, l], IRON, { bevel: .02, skip: 'y' }); s.box([-w, .3, k * l - .09], [w, .43, k * l + .09], IRON, { bevel: .02, skip: 'y' }); }
    for (const k of [-.5, .5]) s.box([-w, .36, k - .05], [w, .44, k + .05], IRON, { bevel: .012 }); for (let i = 1; i < 16; i++) { const x = -w + 2 * w * i / 16; s.box([x - .018, .38, -.46], [x + .018, .425, .46], RUST, { skip: 'zZ' }); }
  });
}
/** the locked grille over the river: a frame, bars, a padlock, and nothing under it to see */
function grille(s: Shape): void {
  s.at(spot(GRILLE.s, GRILLE.q), south(GRILLE.s), () => { const h = GRILLE.half; s.quad([-h, .004, h], [h, .004, h], [h, .004, -h], [-h, .004, -h], DARK); for (const k of [-1, 1]) { s.box([-h - .1, 0, k * h - .1], [h + .1, .09, k * h + .1], IRON, { bevel: .015, skip: 'y' }); s.box([k * h - .1, 0, -h], [k * h + .1, .09, h], IRON, { bevel: .015, skip: 'y' }); } for (let i = 1; i < 16; i++) { const x = -h + h * 2 * i / 16; s.box([x - .016, .02, -h], [x + .016, .075, h], STEELY, { skip: 'yzZ' }); } for (const z of [-h / 3, h / 3]) s.box([-h, .03, z - .03], [h, .07, z + .03], IRON, { skip: 'yxX' }); s.box([h - .28, .075, -.07], [h - .12, .13, .07], RUST, { bevel: .015 }); });
}
const STEELY: Paint = { scan: 'metal-flaking', tint: [.7, .66, .62], grime: .5, wet: .4 };
/** what stands about before the shops: along, out, a turn, and what. `ingots`, `coke` and `frames` are drawn here, all others in gear.ts; here those are only solid */
const ABOUT = [[33.4, -6.9, 8, 'ingots'], [40.6, -6.7, 0, 'art'], [47.6, -6.8, 4, 'ingots'], [26.6, 6.7, 0, 'coke'], [44.2, -6.9, 0, 'frames'], [57.6, -6.6, 0, 'art'], [70.8, -6.8, -4, 'ingots'], [58.6, 12.2, 0, 'heap'], [69.6, 12.4, 0, 'art'], [84.6, -6.2, 0, 'pot'], [51.2, 6.4, -8, 'ingots'], [37.2, -6.9, 0, 'pot'], [HAMMER.s, HAMMER.q, 0, 'hammer'], [53.2, -6.1, -12, 'coke'], [56.4, -3.4, 0, 'stack'], [66.5, 12, 0, 'slag-pot'], [72.6, 12.1, 0, 'lump'], [75.8, 11.8, 0, 'lump'], [27.1, -2.7, 0, 'tools'], [56.3, -.7, 0, 'tools'], [49.5, -.45, 3, 'flasks'], [46.5, -4.5, -5, 'flasks'], [33.2, -4.35, 4, 'flasks'], [62.9, 5.9, 12, 'flasks']] as const;
/** half as long along the street, half as wide, and how high */
const SIZE = { ingots: [.5, .5, .5], coke: [.6, .6, .5], art: [1, .5, 1.15], pot: [.75, .75, 1.2], heap: [.8, .7, .7], hammer: [.8, .7, 3.4], frames: [.95, .5, .92], stack: [.6, .32, .88], 'slag-pot': [.7, .7, 1.2], lump: [.45, .32, .5], tools: [.4, .4, 1.4], flasks: [.42, .3, .66] } as const;
function about(s: Shape): void {
  for (const [u, q, turn, what] of ABOUT) s.at(spot(u, q), south(u) + turn, () => {
    if (what === 'ingots') for (let y = 0; y < 4; y++) for (let i = 0; i < 4 - (y >> 1); i++) { const a = -.45 + i * .25 + (y % 2) * .03; if (y % 2) s.box([-.5, y * .13, a - .1], [.5, y * .13 + .12, a + .1], y === 3 && i === 1 ? EMBER : IRON, { bevel: .025 }); else s.box([a - .1, y * .13, -.5], [a + .1, y * .13 + .12, .5], i % 3 ? IRON : RUST, { bevel: .025 }); }
    // empty moulds, one on the other, none quite straight
    else if (what === 'flasks') for (let y = 0; y < 3; y++) s.at([(y * 7 % 3 - 1) * .05, y * .22, (y * 5 % 3 - 1) * .05], (y * 5 % 4 - 1.5) * 6, () => { for (const k of [-1, 1]) { s.box([k * .25 - .03, 0, -.4], [k * .25 + .03, .205, .4], y % 2 ? RUST : IRON, { bevel: .01 }); s.box([-.22, 0, k * .37 - .03], [.22, .205, k * .37 + .03], y % 2 ? RUST : IRON, { bevel: .01 }); } });
    else if (what === 'frames') for (let i = 0; i < 6; i++) { const x = -.35 + i * .13; for (const y of [.04, .92]) s.tube([[x, y, -.95], [x + .05, y, .95]], .024, i % 2 ? RUST : IRON, 6); for (let k = 0; k <= 8; k++) s.tube([[x, .04, -.95 + k * .2375], [x + .02, .92, -.95 + k * .2375]], k % 8 ? .009 : .024, i % 2 ? RUST : IRON, 5); }
    else if (what === 'coke') { for (let i = 0; i < 46; i++) { const a = i * 2.4, d = .13 * Math.sqrt(i), h = Math.max(.05, .5 - d * .5), c = .07 + (i * 7 % 5) * .014; s.box([Math.cos(a) * d - c, 0, Math.sin(a) * d - c], [Math.cos(a) * d + c, h + (i % 3) * .05, Math.sin(a) * d + c], { scan: 'rock-dark', tint: [.3, .29, .29], grime: .6 }, { bevel: .03, skip: 'y' }); } }
  });
}
/** castings that cool: bars side by side on sleepers, still red in the middle and black at their ends, each row a little further */
export function cooling(s: Shape, rows: readonly (readonly [number, number, number])[] = COOLING): void {
  rows.forEach(([u, q, turn], n) => s.at(spot(u, q), south(u) + turn, () => {
    for (const z of [-.8, .8]) s.box([-1.05, 0, z - .08], [1.05, .14, z + .08], IRON, { bevel: .02, skip: 'y' });
    for (let i = 0; i < 9; i++) { const x = -.92 + i * .23, hot = Math.max(0, 1 - Math.abs(i - 4 + (n % 3) - 1) * .22); s.box([x - .07, .14, -1.25], [x + .07, .27, 1.25], IRON, { bevel: .02 }); if (hot > .2) s.box([x - .05, .262, -.95 * hot], [x + .05, .275, .95 * hot], { scan: 'plain', tint: [1, .06 + .1 * hot, .01], glow: .16 + .34 * hot }, { skip: 'y' }); }
    s.lamp({ at: [0, 1, 0], colour: [1, .26, .06], power: 40, reach: 9, kind: 'lamp' });
  }));
}
/** the railing before the slag, at the bend. Above it, unseen, it holds whoever jumps at it: behind it is a ledge of rock where he would be stuck */
const HOLDS = 9;
const EDGE = steps(OPEN.from - 3.6, OPEN.to + 1.2, 3.6);

/** a wall of tin between two workshops that stand next to each other: nobody gets behind them, and nobody sees through */
const GAPS = SHOPS.flatMap((o, i) => SHOPS.slice(i + 1).filter((n) => Math.hypot(n.x - o.x, n.z - o.z) < 9.7).map((n) => { const front = (q: typeof o): [number, number] => { const a = q.turn * Math.PI / 180; return [q.x + Math.sin(a) * (DEEP / 2 - .5), q.z + Math.cos(a) * (DEEP / 2 - .5)]; }, [ax, az] = front(o), [bx, bz] = front(n); return { x: (ax + bx) / 2, z: (az + bz) / 2, turn: (o.turn + n.turn) / 2, half: 1.3, high: Math.min(o.high, n.high) - .3 }; }));
function gaps(s: Shape): void { for (const g of GAPS) s.at([g.x, FLOOR, g.z], g.turn, () => { s.box([-g.half, 0, -.1], [g.half, g.high, 0], TIN, { skip: 'yxX' }); for (const y of [.9, 2.4]) s.box([-g.half, y, 0], [g.half, y + .09, .06], IRON, { skip: 'z' }); }); }

/** m from the middle to each side: as far as paving is drawn. (With 7 he sank in at four fronts in the west) */
const WIDE = 8.6;
/** what of ours one bumps into or stands on: the shops are the city's own */
export function solidsOf(): Flat[] {
  const { q, half, kerb, high, from, to } = CHANNEL, out: Flat[] = [], at = steps(from, to, 2.8);
  // (The city's decks turn with the street and leave slits between them, wedges up to half a metre wide. What is paved bears him everywhere: a floor of short pieces, level with theirs)
  const rows = steps(1, PIECE.to + 1, 2), S0 = 33, S1 = 41; if (STAIR.open) out.push(...around(S0 - .4, S1 + .4, WIDE, flat), ...rails()); for (let i = 1; i < rows.length; i++) { const m = (rows[i - 1]! + rows[i]!) / 2; if (STAIR.open && m > S0 && m < S1) continue; const e = m > OPEN.from - 1.3 && m < OPEN.to ? OPEN.q + .3 : WIDE; out.push(flat(m, (e - WIDE) / 2, 1.35, (e + WIDE) / 2, -.5, -.03)); }
  // (the kerbs lie in short pieces, since the street bends)
  for (let i = 1; i < at.length; i++) { const m = (at[i - 1]! + at[i]!) / 2, l = (at[i]! - at[i - 1]!) / 2 + .03; for (const k of [-1, 1]) out.push(flat(m, q + k * (half + kerb / 2), l, kerb / 2, 0, high)); }
  for (const u of PLATES) out.push(flat(u, q, PLATE.half, PLATE.over - .5, PLATE.high - .06, PLATE.high), flat(u, q - PLATE.over + .25, PLATE.half, .25, 0, .2), flat(u, q + PLATE.over - .25, PLATE.half, .25, 0, .2));
  out.push(flat(FURNACE.s, FURNACE.q, FURNACE.r, FURNACE.r, 0, FURNACE.high), flat((BED.from + BED.to) / 2, (BED.q0 + BED.q1) / 2, (BED.to - BED.from) / 2 + .1, (BED.q1 - BED.q0) / 2 + .1, 0, .26));
  out.push(flat(GRATE.s, q, GRATE.half, GRATE.over, high, high + GRATE.thick), flat(TAP.s, TAP.q, .1, .1, 0, 1));
  out.push(flat(KITCHEN.s, KITCHEN.q, KITCHEN.half, KITCHEN.deep, 0, KITCHEN.high));
  for (const o of SHOPS) if (o.kind === 'bricked') { const a = o.turn * Math.PI / 180, d = DEEP / 2 + RACK.out / 2 + .02; out.push({ x: o.x + Math.sin(a) * d + Math.cos(a) * RACK.x, y: FLOOR + RACK.high / 2, z: o.z + Math.cos(a) * d - Math.sin(a) * RACK.x, hx: RACK.half + .1, hy: RACK.high / 2, hz: RACK.out / 2 + .04, yaw: a }); }
  // the workshop one walks through: its two sides, what is over the passage, and the screens behind it
  for (const { shop, out: far } of [PASSAGE, WEST]) { const o = SHOPS[shop]!, { half: w, high } = PASSAGE, yaw = o.turn * Math.PI / 180, h = o.wide / 2, part = (x0: number, x1: number, z0: number, z1: number, low: number, top: number): void => { const [x, , z] = inPassage((x0 + x1) / 2, (z0 + z1) / 2, 0, shop); out.push({ x, y: FLOOR + (low + top) / 2, z, hx: (x1 - x0) / 2, hy: (top - low) / 2, hz: (z1 - z0) / 2, yaw }); };
    part(-h, -w, -DEEP, 0, 0, o.high); part(w, h, -DEEP, 0, 0, o.high); part(-w, w, -DEEP, 0, high, o.high); if (far) for (const k of [-1, 1]) part(k * (w + .05) - .05, k * (w + .05) + .05, -DEEP - far, -DEEP, 0, 2.9); }
  out.push(...hallSolids(), ...GAPS.map((g) => ({ x: g.x, y: FLOOR + g.high / 2, z: g.z, hx: g.half, hy: g.high / 2, hz: .1, yaw: g.turn * Math.PI / 180 })));
  for (const [u, k, turn] of COOLING) { const b = flat(u, k, 1.25, 1.05, 0, .27); out.push({ ...b, yaw: b.yaw + turn * Math.PI / 180 }); }
  for (let i = 1; i < EDGE.length; i++) { const [ax, , az] = spot(EDGE[i - 1]!, OPEN.q), [bx, , bz] = spot(EDGE[i]!, OPEN.q); out.push({ x: (ax + bx) / 2, y: FLOOR + HOLDS / 2, z: (az + bz) / 2, hx: .06, hy: HOLDS / 2, hz: Math.hypot(bx - ax, bz - az) / 2 + .1, yaw: Math.atan2(bx - ax, bz - az) }); }
  for (const [u, k, , what] of ABOUT) out.push(flat(u, k, SIZE[what][0], SIZE[what][1], 0, SIZE[what][2]));
  return out;
}
/** one of them as the feet know it */
export const stops = ({ yaw, ...q }: Flat): Solid => ({ tone: 'wall', ...q, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
/** the shops' bodies, for the light: open in front, so that the hearth gets out */
const bodies = (): Flat[] => SHOPS.filter((o) => o.kind !== 'through').map((o) => { const a = o.turn * Math.PI / 180, back = o.kind === 'shut' ? 0 : 1.4; return { x: o.x - Math.sin(a) * back, y: FLOOR + o.high / 2, z: o.z - Math.cos(a) * back, hx: o.wide / 2, hy: o.high / 2, hz: DEEP / 2 - back, yaw: a }; });
/** The evening over the bend, where neither rock nor roofs stand: broad, weak, violet, from high up. No lamp one sees; without it all was the one yellow of the fire */
const DUSK = [[42, 3, 130], [58, 4, 170], [76, 2, 160]] as const;
function dusk(s: Shape): void { for (const [u, q, power] of DUSK) s.lamp({ at: spot(u, q, 11), colour: [.42, .4, .86], power, reach: 26, kind: 'room' }); }
/** a small caged lamp beside three doors of the east row: weak and warm, so that this side of the street is seen as well */
const DOORS = [[13, -2.9], [15, -2.9], [15, 2.9]] as const;
function doors(s: Shape): void {
  for (const [i, x] of DOORS) { const o = SHOPS[i]!, a = o.turn * Math.PI / 180; s.at([o.x + Math.sin(a) * DEEP / 2, FLOOR, o.z + Math.cos(a) * DEEP / 2], o.turn, () => { s.box([x - .03, 2.62, 0], [x + .03, 2.68, .34], IRON, { bevel: .01, skip: 'z' }); s.box([x - .15, 2.56, .2], [x + .15, 2.62, .5], TIN, { bevel: .02 }); s.box([x - .07, 2.36, .28], [x + .07, 2.56, .42], { scan: 'plain', tint: [1, .5, .16], glow: .55 }, { bevel: .02 }); s.lamp({ at: [x, 2.5, 1.6], colour: [1, .45, .2], power: 42, reach: 9, kind: 'room' }); }); }
}
export const shapes: Shapes = () => {
  const b = new Block({ ground: FLOOR }), s = b.walls, wet = new Shape(); for (const g of GLOWS) s.lamp({ at: spot(g.s, g.q, 1.5), colour: colour(.6), power: g.power * USUAL, reach: 9, kind: 'lamp' });
  floor(wet); patches(wet); for (const { shop, out } of [PASSAGE, WEST]) { const { half: w } = PASSAGE, z = -DEEP - out, p = (x: number, q: number) => inPassage(x, q, 0, shop); wet.quad(p(-w, .5), p(w, .5), p(w, z), p(-w, z), SLAB, { normal: [0, 1, 0], uv: [[-w, .5], [w, .5], [w, z], [-w, z]] }); } channel(s); furnace(s); tapLever(s); bed(s); grille(s); about(s); cooling(s); hall(s, wet); gaps(s); rail(s, EDGE.map((u) => spot(u, OPEN.q)), { paint: RUST });
  SHOPS.forEach((o, i) => { const a = o.turn * Math.PI / 180; s.at([o.x + Math.sin(a) * DEEP / 2, FLOOR, o.z + Math.cos(a) * DEEP / 2], o.turn, () => works(s, o, i + 3, bricked, i === WEST.shop)); }); overhead(s); slag(s); kitchen(s); doors(s); dusk(s); if (STAIR.open) stairHead(s);
  const own = solidsOf(), shade = [...own.filter((q) => q.hx * q.hz > .4), ...bodies(), ...hallShade()];
  const lens = overWay([s], shade, [...[2.5, 8, 14, 20].map((z) => inHall(3.8, z)), ...[27, 33, 39, 45, 51, 57, 63, 69, 75, 81, 86].map((u) => spot(u, 1))].map((at) => ({ at, free: 6 })));
  return { look: { shapes: { foundry: s }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, rock: b.rock, wet, lens }, lamps: s.lamps, prints: [], solids: shade, ground: { solids: own.map(stops) } };
};
