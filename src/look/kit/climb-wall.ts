// The house front Ren Tao is carried up in mission 2 (src/kit/rooms/climb.ts has its rules): four walls, each set back behind a ledge, with
// other people's evening on them. `climbWall()` draws all of the house that is seen; what stops him and where he climbs stays with the rules.
//
// Two things are read at a glance: pale pipes with worn grips are climbed, and nothing else on the house looks like them. And the higher, the
// lighter: dark stained concrete and shut windows at the foot, whitewash, plants and washing at the top.
// What hangs here keeps clear of the holds, the leaps, the hook's flight and the lens behind them: `mayHang`, tests/look/climb-wall.test.ts.
import { awning } from '../green/awning';
import { type Paint, Shape, type V3 } from '../parts/shape';
import { wallWith, window, type Hole } from '../parts/parts';
import { signShape } from '../doors/fronts';
import { homeBalcony } from '../doors/hanging';
import { birdCage } from '../things/market';
import { dice } from '../stand/street';
import { BLACK, CLOTHS, ball, between, dye, dyed, p, pick, plain, soft, wire, type Dice, type RGB } from '../things/make';
import { Block, type Ask, type PartName } from './block';
import { awningOf } from './wreck';

/** the pane's own dice (panes.ts, `hash` of three's nodes): by them it decides from its light who is awake at this hour, and who has drawn the curtains */
const hash = (v: number): number => { const st = (Math.imul(Math.floor(v), 747796405) + 2891336453) >>> 0, w = Math.imul(((st >>> ((st >>> 28) + 4)) ^ st) >>> 0, 277803737) >>> 0; return (((w >>> 22) ^ w) >>> 0) / 2 ** 32; };
/** A light between lo and hi for a home that is awake even in the last hour before dawn, its curtains open if somebody stands at the window */
export function awake(r: Dice, lo: number, hi: number, open = false): number {
  for (let i = 0; i < 900; i++) { const lit = Math.fround(between(r, lo, hi)), seed = (lit * 97.31) % 1, at = [seed * 9173 + 1, seed * 5501 + 2, seed * 3307 + 3]; if (at.some((v) => v % 1 < .2 || v % 1 > .8)) continue; const h2 = hash(at[1]!), h3 = hash(at[2]!); if ((h2 * 41.3 + h3 * 7.9) % 1 < .12 && (!open || (h3 * 5 > 2.05 && h3 * 5 < 3.45))) return lit; }
  return hi;
}
export interface Hold { id: string; x: number; z: number; half: number; y0: number; y1: number }
/** where he climbs, as the rules have it (the test compares them) */
export const HOLDS: readonly Hold[] = [
  { id: 'a', x: 0, z: 0, half: 1.6, y0: 0, y1: 6.4 }, { id: 'b', x: 1, z: 0, half: 1.8, y0: 8.4, y1: 15 }, { id: 'c', x: 6.6, z: 0, half: 1.5, y0: 11.5, y1: 20 },
  { id: 'd', x: 0, z: -6, half: 2.4, y0: 31, y1: 40 }, { id: 'e', x: 0, z: -9, half: 1.6, y0: 40.6, y1: 46 },
];
/** the balconies that are solid in the rules: their middle and the underside of their floor. 3.6 wide, 1.3 deep */
export const BALCONIES = [[-8, 5], [8, 7], [-9, 12], [-8, 17], [10, 14]] as const;
interface Skin { to: number; paint: Paint; frame: RGB }
interface Face { z: number; y0: number; y1: number; floors: number; back: number; /** houses side by side, each to its x */ skins: readonly Skin[]; /** an air shaft in the wall */ shaft?: readonly [number, number]; /** how many of its windows are lit */ lit: number }
const HALF = 14;
const paint = (scan: string, tint: RGB, grime: number, wet: number): Paint => ({ scan, tint, grime, wet });
export const FACES: readonly Face[] = [
  { z: 0, y0: 0, y1: 20, floors: 6, back: -10, lit: .5, shaft: [12.3, 13.5], skins: [{ to: -4.2, paint: paint('plaster-teal', [.62, .7, .7], 1, .6), frame: [.5, .8, .7] }, { to: 3.7, paint: paint('concrete-stained', [.6, .62, .64], 1, .6), frame: [.9, .5, .36] }, { to: HALF, paint: paint('plaster-mossy', [.72, .74, .7], 1, .55), frame: [.7, .72, .74] }] },
  { z: -3, y0: 20, y1: 31, floors: 4, back: -10, lit: .55, shaft: [-13.4, -12.2], skins: [{ to: -5, paint: paint('tile-white', [.72, .78, .74], .9, .5), frame: [1.1, .62, .4] }, { to: 5.4, paint: paint('plaster-pink', [.85, .78, .76], .8, .45), frame: [.6, .9, .8] }, { to: HALF, paint: paint('concrete-stained', [.95, .95, .92], .85, .4), frame: [1, .98, .86] }] },
  { z: -6, y0: 31, y1: 40, floors: 3, back: -10, lit: .6, skins: [{ to: -4, paint: paint('plaster-pink', [1.7, 1.5, 1.3], .5, .25), frame: [.6, 1.1, 1] }, { to: 4.4, paint: paint('plaster-teal', [1.6, 1.7, 1.55], .45, .25), frame: [1.5, 1.4, 1.2] }, { to: HALF, paint: paint('tile-white', [1.35, 1.35, 1.25], .45, .25), frame: [1.4, .8, .5] }] },
  { z: -9, y0: 40, y1: 46, floors: 2, back: HALF * -1, lit: .65, skins: [{ to: 4, paint: paint('concrete-plain', [2, 1.95, 1.8], .3, .15), frame: [.6, 1.2, 1.2] }, { to: HALF, paint: paint('plaster-teal', [2, 2, 1.8], .3, .15), frame: [1.5, .9, .6] }] },
];

/** May something from x0 to x1 and y0 to y1 stand out this far (m) from the wall at z? What is flat only leaves the holds free; what is
 *  bigger keeps .6 m from them, from the leaps and from the hook's flight; what stands out over .5 m keeps 2.5 m, for the lens */
export function mayHang(z: number, x0: number, x1: number, y0: number, y1: number, out: number): boolean {
  const side = out > .5 ? 2.5 : out > .16 ? .6 : .12, over = out > .5 ? 1.2 : out > .16 ? .4 : .12, hits = (a0: number, a1: number, b0: number, b1: number, s = side): boolean => x1 > a0 - s && x0 < a1 + s && y1 > b0 - over && y0 < b1 + over;
  if (HOLDS.some((h) => Math.abs(h.z - z) < 1 && hits(h.x - h.half, h.x + h.half, h.y0, h.y1))) return false;
  if (out <= .16) return true;
  if (z === 0) return !hits(-1.6, 2.8, 6.4, 8.4) && !hits(2.8, 5.1, 11, 15.5) && !(y0 < 2.4 && hits(-3.4, 3.4, 0, 2.4, 0));
  // on a ledge the way along the wall is free, and he flies up to the iron over it
  const foot = FACES.find((f) => f.z === z)!.y0; if (y0 < foot + 2.3 && x1 > -3.1 && x0 < 8.6) return false;
  return z !== -3 || (!hits(-.5, 7, 20, 25.5, .6) && !hits(.6, 4.4, 25.5, 31.5, .6));
}

const IRON = p('metal-flaking', [.42, .4, .4], { wet: .5, grime: .8 }), SLAB = p('concrete-plain', [.62, .62, .62], { wet: .5, grime: .8 }), DECK = p('paving-slabs', [.75, .74, .72], { wet: .35, grime: .7 });
const CREAM = plain([.33, .28, .19], { wet: .25, grime: .35 }), WORN = plain([.74, .68, .55], { metal: .35, wet: .55 }), GRIP = plain([.68, .55, .3], { wet: .5 });
const WARM: RGB = [1, .72, .42], COOL: RGB = [.72, .92, 1], LIT: readonly RGB[] = [[1.5, .92, .46], [1.5, 1, .55], [1.45, 1.08, .7], [1.5, .8, .36], [.85, 1.12, 1.35]];

/** What one climbs by: pale pipes side by side over the whole hold, a grip on each every .62 m, the next pipe's half a step higher. By the
 *  grips hands have worn the paint off */
export function gripPipes(s: Shape, h: Hold): void {
  const n = Math.max(4, Math.round(h.half * 2 / .56)), r = dice(Math.round(h.y1 * 7)), Z = h.z + .078, step = .62;
  for (let i = 0; i < n; i++) {
    const x = h.x - h.half + .14 + (h.half * 2 - .28) * i / (n - 1), q = i % 3 === 1 ? .042 : .05, top = h.y1 - (i % 2 ? .06 : .16); let from = h.y0 + .02;
    for (let y = h.y0 + .42 + (i % 2) * step / 2; y < top - .12; y += step) {
      s.tube([[x, from, Z], [x, y - .15, Z]], q, dye(CREAM, between(r, .82, 1.08)), 8); s.tube([[x, y - .15, Z], [x, y + .19, Z]], q + .001, WORN, 8); from = y + .19;
      // the clamp: a band round the pipe, and its two ears on the wall
      s.box([x - .115, y - .028, h.z + .004], [x + .115, y + .028, h.z + .15], GRIP, { bevel: .009, skip: 'z' });
    }
    s.tube([[x, from, Z], [x, top, Z], [x, top + .04, Z - .03], [x, top + .05, h.z - .02]], q, CREAM, 8);
  }
}

/** Somebody at a window or a rail, to the hips; the origin is the middle of the sill. `deep` 1: leaning out; less: standing behind it */
function neighbour(s: Shape, seed: number, deep = 1, legs = false): void {
  const r = dice(seed * 17 + 5), coat = dyed(pick(r, CLOTHS).map((v) => v * 1.25) as unknown as RGB, { grime: .1 }), k = between(r, .75, 1.15), skin = plain([.46 * k, .27 * k, .17 * k], { wet: .25 }), hair = r() < .3 ? plain([.3, .29, .27]) : BLACK, turn = between(r, -.05, .05), lean = deep * .16, look = between(r, -.045, .045), woman = r() < .5;
  soft(s, [0, -.12, -.06 * deep], [.36, .5, .24 * deep], coat, seed, 10); soft(s, [turn * .5, .2, lean * .45 - .02], [.45, .27, .25 * deep], coat, seed + 1, 10, 2.3);
  const hx = turn + look * .3, hz = lean * .9, hy = .57; s.tube([[turn * .6, .42, lean * .6], [hx, .53, hz - .01 * deep]], .05, skin, 8); soft(s, [hx, hy - .075, hz - .095 * deep], [.165, .235, .2 * deep], skin, 0, 10, 2.1);
  soft(s, [hx - look * .4, hy - (woman ? .06 : -.01), hz - .13 * deep], [.19, woman ? .245 : .175, .19 * deep], hair, 1, 10, 2.1); if (woman && r() < .6) ball(s, [hx, hy + .17, hz - .09 * deep], .05, hair, 7); if (deep > .6) s.box([hx + look - .012, hy + .015, hz + .1], [hx + look + .012, hy + .045, hz + .118], skin, { skip: 'z' });
  // one arm along the sill, the other up at a cup, a cigarette or a cheek
  const up = r() < .55 ? 1 : 0, side = r() < .5 ? -1 : 1, Z = .13 * deep; for (const a of [-1, 1]) { const high = up && a === side, hand: V3 = high ? [turn + a * .09, .43, hz + .14 * deep] : [-a * .07, .05, Z + .05 * deep]; s.tube([[turn * .5 + a * .2, .42, lean * .4], ...(high ? [[a * .25, .2, lean * .5 + .06 * deep]] as V3[] : [[a * .27, .16, lean * .5 + .02], [a * .22, .07, Z]] as V3[])], .05, coat, 7, true); s.tube([high ? [a * .25, .2, lean * .5 + .06 * deep] : [a * .22, .07, Z], hand], .037, coat, 7); ball(s, hand, .042, skin, 7); if (high) { const cup = r() < .5; if (cup) s.tube([[hand[0] - a * .03, .43, hand[2] + .02], [hand[0] - a * .03, .505, hand[2] + .02]], .032, plain([.6, .62, .58], { wet: .8 }), 8, true); else { s.tube([[hand[0], .45, hand[2] + .02], [hand[0] + a * .02, .465, hand[2] + .09]], .005, plain([.7, .68, .62]), 4, true); ball(s, [hand[0] + a * .02, .465, hand[2] + .092], .007, plain([1, .3, .06], { glow: .5 }), 5); } } }
  if (legs) for (const a of [-1, 1]) s.tube([[a * .1, -.08, -.05], [a * .12, -.5, -.04], [a * .12, -.98, -.06]], .075, dyed([.05, .055, .07]), 7);
}

/** A cat that sits, its tail round its feet. It looks along +z, turned by `turn` */
export function cat(s: Shape, seed: number): void {
  const r = dice(seed * 9 + 1), fur = pick(r, [plain([.42, .2, .06]), plain([.03, .03, .032], { wet: .2 }), plain([.5, .47, .42]), plain([.17, .15, .13])]), pale = plain([.6, .56, .5]);
  soft(s, [0, 0, -.05], [.17, .2, .22], fur, seed, 10, 2.1); soft(s, [0, .06, .01], [.13, .2, .13], fur, seed + 2, 9, 2.1); soft(s, [0, .235, .015], [.115, .1, .11], fur, 0, 9, 2.1); soft(s, [0, .24, .06], [.05, .035, .04], pale, 0, 7, 2);
  for (const a of [-1, 1]) { s.tube([[a * .036, .315, .02], [a * .044, .375, .015]], .02, fur, 4, true); s.tube([[a * .036, .12, .05], [a * .036, .012, .075]], .02, fur, 6); ball(s, [a * .036, .016, .085], .022, pale, 6, .7); ball(s, [a * .026, .292, .066], .0085, plain([.75, .6, .1], { glow: .05, wet: 1 }), 5); }
  s.tube([[.03, .03, -.14], [.12, .025, -.1], [.13, .022, .02], [.06, .022, .11]], .018, fur, 6, true);
}

/** An air shaft: a dark slot in the wall, the storeys' coolers and little windows in it, a tin duct in a corner that runs out over the edge */
function shaft(s: Shape, z: number, [x0, x1]: readonly [number, number], y0: number, y1: number, seed: number): void {
  const r = dice(seed), deep = 1.5, side = p('concrete-dark', [.6, .6, .6], { grime: 1, wet: .6 }), TIN = p('metal-sheet', [.9, .9, .88], { grime: .9, wet: .3 }), mid = (x0 + x1) / 2;
  s.quad([x0, y0, z - deep], [x1, y0, z - deep], [x1, y1, z - deep], [x0, y1, z - deep], side); s.quad([x0, y0, z], [x0, y0, z - deep], [x0, y1, z - deep], [x0, y1, z], side); s.quad([x1, y0, z - deep], [x1, y0, z], [x1, y1, z], [x1, y1, z - deep], side); s.quad([x0, y0, z], [x1, y0, z], [x1, y0, z - deep], [x0, y0, z - deep], side); s.quad([x0, y1, z - deep], [x1, y1, z - deep], [x1, y1, z], [x0, y1, z], side);
  s.box([x0 + .06, y0, z - deep], [x0 + .42, y1 - .5, z - deep + .34], TIN); for (let y = y0 + 1.2; y < y1 - .6; y += 1.25) s.box([x0 + .04, y, z - deep], [x0 + .44, y + .05, z - deep + .36], IRON);
  for (let y = y0 + .9; y < y1 - 1.6; y += 2.9) { const lit = r() < .6; s.pane({ at: [mid - .02, y + .6, z - deep + .02], wide: .5, tall: .6, room: Math.floor(r() * 4), lit: lit ? awake(r, .8, 1.2) : 0, colour: pick(r, LIT) }); s.box([mid - .06, y + .54, z - deep], [mid + .52, y + .6, z - deep + .06], SLAB); if (r() < .75) s.at([mid + .12, y - .35, z - deep], 0, () => { s.box([-.36, 0, .04], [.36, .5, .36], TIN, { bevel: .02 }); s.box([-.27, .06, .36], [.14, .44, .365], BLACK, { skip: 'z' }); }); }
  s.box([x0 - .08, y0 - .1, z - .02], [x1 + .08, y0, z + .1], SLAB); s.box([x0 - .08, y1, z - .02], [x1 + .08, y1 + .1, z + .1], SLAB);
}

/** a bulb under a small enamel shade, on an arm from the wall behind it */
function bulb(s: Shape, [x, y, z]: V3, wall: number, power: number, cool = false): void {
  s.tube([[x, y + .16, wall], [x, y + .22, (wall + z) / 2], [x, y + .1, z]], .011, IRON, 5); s.tube([[x, y, z], [x, y + .1, z]], .1, p('metal-green', [.9, 1, .9], { grime: .6 }), 9, true); s.tube([[x, y - .05, z], [x, y + .01, z]], .042, plain(cool ? [.8, .95, 1] : [1, .74, .42], { glow: .8 }), 7, true);
  s.lamp({ at: [x, y - .16, z + .06], colour: cool ? COOL : WARM, power, reach: 7, kind: 'lamp' });
}

export interface ClimbWall { block: Block; look: { shapes: Record<string, Shape>; green: Block['leaves']; cloth: Block['washing']; awnings: Block['awnings']; goods: Block['goods'] }; lamps: Shape['lamps']; /** what stands on the ledges and in the yard and should stop him */ solids: { x: number; y: number; z: number; hx: number; hy: number; hz: number }[]; /** all that was hung, for the test */ hung: { what: string; z: number; box: readonly [number, number, number, number]; out: number }[] }
export function climbWall(seed = 5): ClimbWall {
  const b = new Block(), s = b.walls, hung: ClimbWall['hung'] = [], solids: ClimbWall['solids'] = []; let one = seed * 100;
  /** hangs it if it may be there */
  const hang = (what: string, z: number, box: readonly [number, number, number, number], out: number, draw: () => void): boolean => { if (!mayHang(z, ...box, out)) return false; draw(); hung.push({ what, z, box, out }); return true; };
  const put = (part: PartName, x: number, y: number, z: number, o: Partial<Ask> = {}, turn = 0): void => b.draw(part, [x, y, z], turn, { seed: ++one, ...o });
  const stands = (part: PartName, x: number, y: number, z: number, [hx, hy, hz]: V3, o: Partial<Ask> = {}, turn = 0): void => { put(part, x, y, z, o, turn); solids.push({ x, y: y + hy, z, hx, hy, hz }); };

  // the yard, the bodies of the house with their ledges, and the walkways across the gap
  s.box([-HALF, -1, -.2], [HALF, 0, 10], p('paving-granite', [.7, .72, .76], { wet: .8, grime: .8 }), { skip: 'yz' });
  FACES.forEach((f, i) => { s.box([-HALF, f.y0, f.back], [HALF, f.y1, f.z], f.skins[0]!.paint, { skip: 'yZ', top: DECK }); if (i < 3) for (const [x0, x1] of i ? [[-HALF, HALF]] : [[-HALF, 4.9], [8.3, HALF]]) s.box([x0!, f.y1 - .16, f.z - .02], [x1!, f.y1 + .004, f.z + .12], SLAB, { skip: 'z' }); });
  for (const [y, z] of [[7.6, 15], [33.6, 13]] as const) { s.box([-HALF, y, z], [HALF, y + .4, z + 2], SLAB); for (const x of [-7, 7]) put('rail', x, y + .4, z + .1, { wide: 12 }, 180); }

  for (const f of FACES) {
    const tall = (f.y1 - f.y0) / f.floors; let from = -HALF;
    f.skins.forEach((skin, house) => {
      const r = dice(seed * 1009 + Math.round(f.y0) * 31 + house * 7), wide = skin.to - from, n = Math.round(wide / 2.5), step = wide / n, x0 = from; from = skin.to;
      const cut = f.shaft && f.shaft[0] >= x0 && f.shaft[1] <= skin.to ? f.shaft : null;
      if (house) s.box([x0 - .07, f.y0, f.z], [x0 + .07, f.y1, f.z + .05], dye(skin.paint, .8), { skip: 'zyY' });
      for (let k = 0; k < f.floors; k++) {
        const y = f.y0 + k * tall, holes: Hole[] = [], after: (() => void)[] = [], ground = f.z === 0 && k === 0;
        for (let c = 0; c < n; c++) {
          const x = x0 + step * (c + .5), key = [r(), r(), r(), r(), r(), r(), r()] as const, w = Math.min(step - .7, 1.05 + key[0] * .5), sill = ground ? 1.15 : .72 + key[1] * .16, h = 1.32 + key[2] * .2;
          if (cut && x + w / 2 > cut[0] - .2 && x - w / 2 < cut[1] + .2) continue;
          const flat = [x - w / 2 - .1, x + w / 2 + .1, y + sill - .1, y + sill + h + .05] as const;
          if (!mayHang(f.z, ...flat, .13)) continue;
          // the rules' balconies have their own door behind them
          if (f.z === 0 && BALCONIES.some(([bx, by]) => Math.abs(bx - x) < 1.8 + w / 2 && y + sill < by + 2.75 && y + sill + h > by - .55)) continue;
          if (ground && (Math.abs(x + 8.6) < 3 || Math.abs(x - 8.2) < 2.4)) continue;
          const lit = r() < f.lit, colour = pick(r, LIT), room = Math.floor(r() * 4), at = [x - w / 2, y + sill] as const, seedOf = Math.round(x * 13 + y * 37);
          holes.push([at[0], at[1], at[0] + w, at[1] + h]);
          after.push(() => {
            s.at([0, 0, f.z], 0, () => window(s, { at, wide: w, tall: h, lit: 0, room, tint: skin.frame, panes: 2 })); const pane = s.panes[s.panes.length - 1]!; pane.lit = lit ? awake(r, .7, 1.8, key[4] < .5) : 0; pane.colour = colour;
            const free = (out: number, up = 0, down = 0, more = 0): boolean => mayHang(f.z, flat[0] - more, flat[1] + more, flat[2] - down, flat[3] + up, out), high = f.y0 / 40;
            const say = (what: string, out: number, up = 0, down = 0, more = 0): void => { hung.push({ what, z: f.z, box: [flat[0] - more, flat[1] + more, flat[2] - down, flat[3] + up], out }); };
            let busy = false;
            // somebody is at home
            if (lit && key[4] < .5) { if (key[4] < .3 && free(.35)) { say('neighbour', .35); s.at([x + (key[5] - .5) * (w - .6), at[1], f.z + .02], between(r, -18, 18), () => neighbour(s, seedOf)); busy = true; } else s.at([x + (key[5] - .5) * (w - .6), at[1] - .1, f.z - .085], 0, () => neighbour(s, seedOf, .28)); }
            // before or over the window
            if (!busy && key[5] < .16 && free(.6, .1, .2, .1)) { say('cage', .6, .1, .2, .1); put('cage', x, at[1], f.z, { wide: w, high: h }); }
            else if (key[5] < .36 && free(1.2, .4, 0, .3)) { say('awning', 1.2, .4, 0, .3); const q = awningOf({ seed: seedOf, wide: w + .7, reach: 1.05 }), top = at[1] + h + .42; b.awnings.at([x, top, f.z], 0, () => awning(b.awnings, q)); for (const e of [-1, 1]) s.tube([[x + e * (w / 2 + .3), top - .85, f.z], [x + e * (w / 2 + .3), top - .42, f.z + 1]], .012, IRON, 5); }
            else if (key[5] < .5 && free(1.2, .3, .3, .3)) { say('roof', 1.2, .3, .3, .3); put('roof', x, at[1] + h + .16, f.z, { wide: w + .5 }); }
            else if (key[5] < .5 + .3 * high + .08 && free(1, .1, .9, .25)) { say('washing', 1, .1, .9, .25); put('washing', x, at[1] + h + .03, f.z, { wide: Math.min(2.2, w + .6) }); }
            // under it, and beside it
            if (key[6] < .3 && k + (f.z ? 1 : 0) > 0 && free(.46, 0, .8)) { say('cooler', .46, 0, .8); put('cooler', x + (key[3] - .5) * .5, at[1] - .72, f.z); }
            else if (!busy && key[6] < .3 + .22 + high * .3 && free(.4)) { say('pots', .4); s.box([at[0], at[1] - .02, f.z], [at[0] + w, at[1] + .02, f.z + .34], IRON); for (let i = 0; i < 2; i++) put('pot', at[0] + w * (.28 + i * .46), at[1] + .02, f.z + .18, { high: .34 + key[3] * .12 }); }
          });
        }
        // what one sees behind the balconies
        const doors = f.z === 0 ? BALCONIES.filter(([bx, by]) => bx > x0 && bx < skin.to && by + .18 >= y && by + .18 < y + tall) : [];
        // the wall of this storey. A balcony's door may reach into the next one: the wall is cut there too
        const here = f.z === 0 ? BALCONIES.filter(([bx]) => bx > x0 && bx < skin.to).map(([bx, by]): Hole => [bx - 1.15, Math.max(y, by + .18), bx + .95, Math.min(y + tall, by + 2.3)]).filter((q) => q[3] > q[1] + .001) : [];
        const shop: Hole[] = ground && x0 < -8 ? [[-10.4, .04, -6.8, 2.64]] : ground && skin.to > 9 ? [[7, .04, 9.4, 2.64]] : [];
        for (const [a, e] of cut ? [[x0, cut[0]], [cut[1], skin.to]] : [[x0, skin.to]]) s.at([0, 0, f.z], 0, () => wallWith(s, [a!, y, e!, y + tall], [...holes, ...here, ...shop].filter((q) => q[0] >= a! && q[2] <= e!), ground ? dye(skin.paint, .78) : skin.paint, .16));
        if (k) for (const [a, e] of [[x0, skin.to]]) { const line = HOLDS.filter((q) => q.z === f.z && y > q.y0 - .2 && y < q.y1 + .2), parts: [number, number][] = [[a!, e!]]; for (const q of line) for (let i = parts.length - 1; i >= 0; i--) { const [p0, p1] = parts[i]!, q0 = q.x - q.half - .1, q1 = q.x + q.half + .1; if (q1 <= p0 || q0 >= p1) continue; parts.splice(i, 1, ...([[p0, q0], [q1, p1]] as [number, number][]).filter(([u, v]) => v - u > .1)); }
          for (const [u, v] of parts) { if (cut && v > cut[0] && u < cut[1]) continue; s.box([u, y - .07, f.z], [v, y + .05, f.z + .07], SLAB, { skip: 'z' }); /* the wires run under it, black and slack */ for (let i = 0; i < 2 + (seed + k) % 2; i++) wire(s, [u + .05, y - .12 - i * .05, f.z + .03 + i * .015], [v - .05, y - .13 - i * .04, f.z + .03 + i * .015], .05 + r() * .13, .011, BLACK, 6); } }
        for (const draw of after) draw();
        for (let i = 0; i < Math.round(wide * .55); i++) {
          const kind = r(), big = kind < .5, w = big ? between(r, .7, 1.7) : kind < .8 ? .42 : .5, h = big ? between(r, .5, 1.5) : kind < .8 ? .34 : .62, X = between(r, x0 + .15, skin.to - w - .15), Y = between(r, y + .2, y + tall - h - .25), shade = between(r, .6, 1.3), of = Math.floor(r() * 12);
          if ([...holes, ...here, ...shop].some((q) => X < q[2] + .2 && X + w > q[0] - .2 && Y < q[3] + .15 && Y + h > q[1] - .2) || (cut && X + w > cut[0] - .15 && X < cut[1] + .15)) continue;
          const Z = f.z; if (big) { s.quad([X, Y, Z + .006], [X + w, Y + .03, Z + .006], [X + w - .04, Y + h, Z + .006], [X + .05, Y + h - .05, Z + .006], dye(kind < .25 ? p('concrete-plain', [1, 1, 1], { grime: .8, wet: .3 }) : skin.paint, shade * (kind < .25 ? .6 + f.y0 / 60 : 1))); if (f.z === 0 && Y < 9) s.bill(of, [X + w * .5, Y + h * .6, Z + .009], .36); continue; }
          if (!mayHang(Z, X, X + w, Y, Y + h, .13)) continue;
          if (kind < .8) { s.box([X, Y, Z], [X + w, Y + h, Z + .05], IRON, { skip: 'z' }); for (let j = 0; j < 5; j++) s.box([X + .03, Y + .04 + j * .056, Z + .05], [X + w - .03, Y + .065 + j * .056, Z + .075], dye(IRON, 1.8), { skip: 'z' }); s.quad([X + .02, Y - .9, Z + .004], [X + w - .02, Y - .7, Z + .004], [X + w - .02, Y, Z + .004], [X + .02, Y, Z + .004], dye(skin.paint, .55)); }
          else { s.box([X, Y, Z], [X + w, Y + h, Z + .12], p('metal-green', [1.1, 1.1, 1], { grime: .8, wet: .3 }), { bevel: .012, skip: 'z' }); for (const e of [.13, .37]) s.tube([[X + e, Y + h * .68, Z + .118], [X + e, Y + h * .68, Z + .13]], .085, plain([.5, .5, .46], { wet: .8 }), 12, true); wire(s, [X + w * .5, Y + h, Z + .04], [X + w * .5 + between(r, -.5, .5), Math.min(y + tall, Y + h + 1.2), Z + .03], 0, .012, BLACK, 3); }
        }
        for (const [bx, by] of doors) { const on = r() < .85, col = pick(r, LIT), q = ++one, Y = by + .18; s.pane({ at: [bx - 1.15, Y, f.z - .13], wide: 2.1, tall: 2.12, room: 1 + Math.floor(r() * 3), lit: on ? awake(r, .9, 1.4, true) : 0, colour: col }); for (const e of [-1.15, -.48, .22, .9]) s.box([bx + e, Y, f.z - .15], [bx + e + .06, Y + 2.12, f.z - .07], dye(p('metal-green', skin.frame, { grime: .6 }), 1.1), { skip: 'yYz' }); s.at([bx, Y, f.z], 0, () => homeBalcony(s, { seed: q * 3 + 1, wide: 3.6, out: 1.3, low: bx === 10 /* it stands beside hold c */ })); if (on) s.lamp({ at: [bx, Y + 1.9, f.z + .7], colour: WARM, power: 11, reach: 6, kind: 'room' }); }
      }
      if (cut) shaft(s, f.z, cut, f.y0 + .5, f.y1 - .6, seed + house), s.at([0, 0, f.z], 0, () => { wallWith(s, [cut[0], f.y0, cut[1], f.y0 + .5], [], skin.paint); wallWith(s, [cut[0], f.y1 - .6, cut[1], f.y1], [], skin.paint); });
    });
    for (const h of HOLDS) if (h.z === f.z) gripPipes(s, h);
  }

  // people on the balconies he comes past
  s.at([-7.5, 12.18 + 1.02, 1.12], 12, () => neighbour(s, 71, 1, true)); s.at([7.2, 7.18 + 1.02, 1.12], -14, () => neighbour(s, 84, 1, true)); s.at([-8.6, 17.18 + 1.02, 1.12], 8, () => neighbour(s, 93, 1, true));
  // the yard: a kitchen still open, a shutter down, and what stands about
  put('shop', -8.6, .04, 0, { wide: 3.6, high: 2.6, open: true, trade: 'noodles' as Ask['trade'] }); s.lamp({ at: [-8.6, 2.4, 1.3], colour: WARM, power: 30, reach: 8, kind: 'room' }); put('awning', -8.6, 3.15, 0, { wide: 3.8, high: 3.15, reach: 2.2, cloth: 'teal' }); put('shutter', 8.2, .04, 0, { wide: 2.4, high: 2.6 }); s.quad([6.9, 0, -.17], [9.5, 0, -.17], [9.5, 2.7, -.17], [6.9, 2.7, -.17], BLACK);
  stands('crates', -5.6, 0, .5, [.3, .6, .25]); stands('gas', 5.4, 0, .3, [.16, .55, .16]); stands('gas', 5.8, 0, .32, [.16, .55, .16]); stands('cart', 11.4, 0, 2.2, [.5, .6, 1], {}, 14); stands('basket', -11.4, 0, .6, [.28, .2, .28]); stands('pot', 10.2, 0, .4, [.25, .3, .25], { high: .7 });
  // signs, high up at the sides
  for (const [x, y, sign] of [[-4.9, 9.6, 'pharmacy'], [11.9, 9.4, 'tea']] as const) hang('sign', 0, [x - .12, x + .12, y - 1.7, y + .1], 1.3, () => put('sign', x, y, 0, { sign, high: 1.6 }));
  // old names, painted on the wall itself where there is no window
  for (const [x, y, z, id, tall] of [[-.9, 6.86, 0, 'wanhinglung', .95], [1.4, 16.1, 0, 'restaurant', 1.1], [2.9, 36.2, -6, 'store', .9]] as const) { const wide = Math.min(3.4, tall * signShape(id)); s.board({ id, at: [x, y, z + .012], wide, tall, glow: 0 }); }
  // lines from house to house, and lanterns
  for (const [x0, x1, y, z, f] of [[-13.6, -4.4, 15.75, .9, 0], [-13.4, -2.2, 28.4, -2.2, -3], [7.8, 13.4, 28.9, -2.2, -3], [5.3, 13.4, 37.9, -5.1, -6], [-13.2, -5.2, 36.6, -5.2, -6], [4.4, 13.2, 44.9, -8.1, -9]] as const) hang('line', f, [x0, x1, y - 1.3, y + .3], z - f + .1, () => { put('line', x0, y, z, { to: [x1 - x0, .15, 0] }); for (const x of [x0, x1]) s.tube([[x, y + (x === x1 ? .15 : 0), f], [x, y + (x === x1 ? .15 : 0), z + .06]], .016, IRON, 5); });
  hang('lanterns', 0, [-13.2, -4.6, 10, 10.9], .5, () => put('lanterns', -13.2, 10.8, .4, { to: [8.4, .1, 0], open: true })); hang('lanterns', -9, [-12.6, -4.6, 44.4, 45.5], .5, () => put('lanterns', -12.6, 45.4, -8.6, { to: [8, 0, 0], open: true }));
  // green over the edges, most of it high up
  hang('climber', 0, [-13.5, -10.1, 18.2, 20.1], .7, () => put('climber', -11.8, 20, .1, { wide: 3, high: 1.7 })); hang('climber', -3, [9.4, 13, 28.8, 31.1], .7, () => put('climber', 11.2, 31, -2.9, { wide: 3.4, high: 2.1 })); hang('climber', -9, [-11.5, -8, 43.9, 46.1], .7, () => put('climber', -9.7, 46.05, -8.95, { wide: 3.4, high: 2.2 }));
  // on the ledges, clear of the way: water, pots, a chair's worth of someone's life
  stands('cistern', -11.4, 20, -1.7, [.7, .9, .7]); stands('pot', -4.2, 20, -2.6, [.25, .3, .25], { high: .7 }); stands('pot', -4.9, 20, -2.5, [.25, .35, .25], { high: .85 }); stands('crates', -8.6, 20, -2.6, [.3, .6, .25]); stands('pot', 9.6, 20, -2.6, [.25, .3, .25], { high: .8 }); stands('basket', 10.7, 20, -2.5, [.28, .2, .28]);
  stands('pot', -5.3, 31, -5.6, [.25, .35, .25], { high: .85 }); stands('pot', -6.1, 31, -5.5, [.25, .3, .25], { high: .7 }); stands('pot', 9.3, 31, -5.6, [.25, .3, .25], { high: .8 }); stands('cistern', 12, 31, -4.8, [.7, .9, .7]); stands('crates', -10.4, 31, -5.6, [.3, .6, .25]);
  for (const [i, x] of [-4.6, -5.4, -6.7, 9.2, 10, 11.6].entries()) stands('pot', x, 40, -8.55, [.25, .35, .25], { high: .65 + (i % 3) * .14 });
  // the roof
  stands('cistern', -8.4, 46, -11.8, [.7, .9, .7]); stands('cistern', 9.6, 46, -12.2, [.7, .9, .7]); put('aerial', 6, 46, -10.6); put('aerial', -5.4, 46, -12.6); put('aerial', 11.8, 46, -10.4);
  // two birds hung out for the morning, and three cats
  for (const [x, y, z, bird] of [[-3.75, 22.75, -2.66, 'yellow'], [9.15, 33.7, -5.66, 'green']] as const) { const f = Math.floor(z / 3) * 3; hang('bird cage', f, [x - .2, x + .2, y - .5, y + .1], .5, () => { s.tube([[x, y + .02, f], [x, y + .06, z], [x, y, z + .02]], .01, IRON, 5); s.at([x, y, z], 0, () => birdCage(s, { seed: 4 + x, bird })); }); }
  const sat = (x: number, y: number, z: number, turn: number, q: number): void => s.at([x, y, z], turn, () => cat(s, q)); const near = (x: number, y: number, z: number): V3 | null => { let best: V3 | null = null, d = 3; for (const e of s.panes) { const q = Math.hypot(e.at[0] + e.wide / 2 - x, e.at[1] - y); if (Math.abs(e.at[2] - z) < .3 && q < d) { d = q; best = [e.at[0] + e.wide - .24, e.at[1], z + .05]; } } return best; };
  for (const [x, y, z, turn, q] of [[2.6, 4.2, 0, -30, 1], [9.4, 21, -3, -50, 2]] as const) { const at = near(x, y, z); if (at) sat(at[0], at[1], at[2], turn, q); } sat(9, 40, -8.6, -60, 4);
  // lamps: few, and each where he comes to
  for (const [x, y, f, power, cool] of [[-3.4, 3.1, 0, 15, 0], [4.2, 3, 0, 12, 1], [4.1, 9.9, 0, 11, 0], [3.6, 17.2, 0, 9, 0], [-2.6, 22.9, -3, 13, 0], [8.8, 23, -3, 13, 1], [4.6, 33.6, -6, 14, 0], [-4.4, 33.7, -6, 11, 0], [3.4, 42.6, -9, 13, 0], [-3.4, 42.7, -9, 11, 0]] as const) bulb(s, [x, y, f + .42], f, power, !!cool);
  // his hook's iron, painted so that he finds it
  s.box([1.86, 31.06, -3.02], [2.14, 31.34, -2.94], IRON); s.tube([[2, 31.2, -2.96], [2, 31.2, -2.74], [2, 31.34, -2.68]], .035, plain([.8, .5, .08], { wet: .4 }), 8, true);
  return { block: b, look: { shapes: { house: s }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods }, lamps: s.lamps, solids, hung };
}
