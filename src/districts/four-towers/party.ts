// What an evening in the round ballroom needs: a floor of polished wood to dance on, a stage for the band, a long bar along the glass, tables under white cloths,
// and curtains. Everything is said by its bearing round the hall's middle: 0 south, 90 east (the door to the red bridge), 180 north, 270 west (the band).
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { ball, between, turned } from '../../look/things/make';
import { A } from './plan';
import { ALABASTER, COVE, GOLD, JADE, WARM } from './stone';

const RAD = Math.PI / 180;
/** the wooden floor, from the lifts to the columns: whoever is on it dances */
export const FLOOR = { r0: 4.4, r1: 10.05 } as const;
export const BAND = { deg: 270, r: 14.6, half: 4.1, deep: 1.75, high: .42 } as const;
export const BAR = { from: 196, to: 244, r: 14.35, half: .34, high: 1.1, back: 16.35 } as const;
/** the tables' bearings; each stands `R` from the middle, with four chairs */
export const TABLES = [298, 312.5, 327, 341.5, 356, 10.5, 25, 39.5, 54, 68.5, 112, 126.5, 141, 155.5, 170] as const, R = 14.55, SEAT = { r: 1.02, high: .47 } as const;
/** a place in the hall */
export const round = (deg: number, r: number): { x: number; z: number } => ({ x: A.x + Math.sin(deg * RAD) * r, z: A.z + Math.cos(deg * RAD) * r });
/** the four chairs of a table: where, and which way one looks from it (degrees) */
export const seats = (deg: number): { x: number; z: number; look: number }[] => { const m = round(deg, R); return [45, 135, 225, 315].map((a) => { const t = (deg + a) * RAD; return { x: m.x + Math.sin(t) * SEAT.r, z: m.z + Math.cos(t) * SEAT.r, look: deg + a + 180 }; }); };

const WOOD: Paint = { scan: 'wood-planks', tint: [1.05, .66, .36], wet: 1, grime: .04 }, EDGE: Paint = { scan: 'wood-dark', tint: [.5, .3, .18], wet: 1, grime: .05 }, LINEN: Paint = { scan: 'plain', tint: [.74, .71, .64], wet: .1, grime: .02 }, SILK: Paint = { scan: 'plain', tint: [.5, .36, .17], wet: .45, grime: .04 }, VELVET: Paint = { scan: 'plain', tint: [.2, .022, .03], wet: .12, grime: .05 };
const BLACK: Paint = { scan: 'plain', tint: [.012, .011, .012], wet: 1, grime: .02 }, IVORY: Paint = { scan: 'plain', tint: [.7, .66, .56], wet: .8 }, CHINA: Paint = { scan: 'plain', tint: [.72, .72, .69], wet: 1 }, CLEAR: Paint = { scan: 'plain', tint: [.78, .72, .6], wet: 1, glow: .012 }, SHADE: Paint = { scan: 'plain', tint: [1, .62, .32], glow: .16 };

/** the wood lies in 24 fields, each a little lighter or darker than the next */
function floor(s: Shape): void {
  const n = 24, r = dice(77), p = (q: number, k: number, up: number): V3 => { const { x, z } = round(k / n * 360, q); return [x, A.ball + up, z]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = FLOOR.r0 + (FLOOR.r1 - FLOOR.r0) * k / 2, b = FLOOR.r0 + (FLOOR.r1 - FLOOR.r0) * (k + 1) / 2, m = between(r, .86, 1.1); s.quad(p(b, i, .024), p(b, i + 1, .024), p(a, i + 1, .024), p(a, i, .024), { ...WOOD, tint: [1.05 * m, .66 * m, .36 * m] }, { u0: i * .7, v0: a }); }
  for (const [q, w] of [[FLOOR.r1, .16], [FLOOR.r0, -.1]] as const) for (let i = 0; i < 48; i++) { const t = (k: number, e: number): V3 => { const { x, z } = round(k / 48 * 360, q + e); return [x, A.ball + .027, z]; }; const [o, c] = w > 0 ? [w, 0] : [0, w]; s.quad(t(i, o), t(i + 1, o), t(i + 1, c), t(i, c), EDGE); }
}
function chair(s: Shape, x: number, z: number, look: number): void {
  s.at([x, A.ball + .014, z], look, () => {
    for (const a of [-.17, .17]) for (const b of [-.17, .17]) s.tube([[a, 0, b], [a * .94, .44, b * .94]], .014, GOLD, 5);
    s.box([-.21, .42, -.2], [.21, SEAT.high, .2], VELVET, { bevel: .02 }); s.tube([[-.19, .44, -.19], [-.2, .92, -.25], [0, 1, -.27], [.2, .92, -.25], [.19, .44, -.19]], .015, GOLD, 5); s.box([-.13, .56, -.245], [.13, .9, -.215], VELVET, { bevel: .012 });
  });
}
/** a cloth to the floor, in folds; a little lamp with a silk shade, four plates, four glasses */
function table(s: Shape, deg: number, n: number): void {
  const m = round(deg, R), y = A.ball + .014, k = 28, r = dice(n * 19 + 3), rim = (i: number, low: boolean): V3 => { const t = i / k * 6.2832, q = low ? .8 + .055 * Math.sin(t * 7 + n) : .72; return [m.x + Math.sin(t) * q, y + (low ? .03 : .75), m.z + Math.cos(t) * q]; };
  for (let i = 0; i < k; i++) { s.quad(rim(i, true), rim(i + 1, true), rim(i + 1, false), rim(i, false), LINEN); const a = rim(i, false), b = rim(i + 1, false), c: V3 = [m.x, y + .752, m.z]; s.quad(a, b, c, c, LINEN); }
  turned(s, [m.x, y + .752, m.z], [[.07, 0], [.075, .015], [.014, .03], [.014, .22]], GOLD, 10); turned(s, [m.x, y + .95, m.z], [[.105, 0], [.06, .13]], SHADE, 12);
  for (const { x, z, look } of seats(deg)) { chair(s, x, z, look); const e = (q: number, side: number): V3 => { const a = look * RAD, w = SEAT.r - q; return [x + Math.sin(a) * w + Math.cos(a) * side, y + .753, z + Math.cos(a) * w - Math.sin(a) * side]; }; turned(s, e(.5, 0), [[.06, 0], [.115, .012], [.12, .018], [0, .01]], CHINA, 14); if (r() < .85) glass(s, e(.44, .17)); }
}
const glass = (s: Shape, at: V3): void => turned(s, at, [[.032, 0], [.005, .008], [.005, .08], [.035, .11], [.031, .17]], CLEAR, 8);
const arc = (deg: number, r: number, y: number): V3 => { const { x, z } = round(deg, r); return [x, y, z]; };
/** the bar follows the glass: green stone and gold before, bottles on lit shelves behind, no higher than a man, so that one sees the clouds over it */
function bar(s: Shape): void {
  const n = 12, w = (BAR.to - BAR.from) / n, y = A.ball + .014, r = dice(41);
  for (let i = 0; i < n; i++) {
    const mid = BAR.from + (i + .5) * w, wide = (q: number): number => q * Math.tan(w / 2 * RAD) + .004, m = round(mid, BAR.r), back = round(mid, BAR.back);
    s.at([m.x, y, m.z], mid + 180, () => {
      const l = wide(BAR.r); s.box([-l, 0, -.24], [l, BAR.high - .06, .24], JADE, { skip: 'yxX' }); s.box([-l - .02, BAR.high - .06, -BAR.half], [l + .02, BAR.high, BAR.half], BLACK, { skip: 'xX' }); s.box([-l, .06, .24], [l, .1, .26], GOLD, { skip: 'zxX' }); s.quad([-l, BAR.high - .09, .27], [l, BAR.high - .09, .27], [l, BAR.high - .065, .27], [-l, BAR.high - .065, .27], COVE);
      for (const x of [-l + .05, l * .33]) s.box([x, .16, .24], [x + .02, BAR.high - .14, .255], GOLD, { skip: 'z' }); s.tube([[-l, .2, .4], [l, .2, .4]], .022, GOLD, 6);
      if (i % 2) { s.tube([[0, 0, .82], [0, .68, .82]], .022, GOLD, 6); turned(s, [0, 0, .82], [[.17, 0], [.17, .015], [.03, .03]], GOLD, 12); turned(s, [0, .68, .82], [[.02, 0], [.18, .02], [.185, .06], [0, .08]], VELVET, 14); }
      if (i % 3 === 1) for (const x of [-.12, .05, .2]) glass(s, [x, BAR.high, .06 + x * .3]);
    });
    s.at([back.x, y, back.z], mid + 180, () => {
      const l = wide(BAR.back); s.box([-l, 0, -.2], [l, .86, .2], JADE, { skip: 'yxX' }); s.quad([-l, .86, -.14], [l, .86, -.14], [l, 1.92, -.14], [-l, 1.92, -.14], { ...ALABASTER, glow: .035 }); s.box([-l, 1.92, -.2], [l, 1.98, .16], GOLD, { skip: 'xX' }); s.box([-l, .86, -.2], [l, .9, .22], BLACK, { skip: 'xX' }); s.box([-l, 1.4, -.14], [l, 1.42, .1], GOLD, { skip: 'xXz' });
      for (const h of [.9, 1.42]) for (let x = -l + .09; x < l - .05; x += between(r, .12, .2)) { const q = between(r, .032, .044), k = between(r, .2, .3), c = r(); turned(s, [x, h, .0], [[q, 0], [q, k], [.013, k + .06], [.013, k + .13]], { scan: 'plain', tint: c < .35 ? [.02, .06, .025] : c < .7 ? [.2, .075, .015] : [.4, .34, .22], wet: 1 }, 7); }
    });
  }
  for (const d of [BAR.from + 7, (BAR.from + BAR.to) / 2, BAR.to - 7]) s.lamp({ at: arc(d, BAR.back - .7, y + 2.3), colour: WARM, power: 26, reach: 6, kind: 'lamp' });
}
/** the stage, a grand piano on it, a double bass on its stand, desks with a lamp each */
function stage(s: Shape): void {
  const m = round(BAND.deg, BAND.r), y = A.ball + .014, h = BAND.high;
  s.at([m.x, y, m.z], BAND.deg + 180, () => {
    const l = BAND.half, d = BAND.deep; s.box([-l, 0, -d], [l, h, d], EDGE, { skip: 'yY' }); s.quad([-l, h, d], [l, h, d], [l, h, -d], [-l, h, -d], WOOD, { u0: 0, v0: 0 }); s.box([-l - .03, h - .06, d - .02], [l + .03, h + .012, d + .04], GOLD, { bevel: .01 }); s.quad([-l, .05, d + .012], [l, .05, d + .012], [l, .08, d + .012], [-l, .08, d + .012], COVE); s.box([l - .02, 0, -.5], [l + .36, h / 2, .5], EDGE, { skip: 'y' });
    // the piano: its body bows in on one side, and the lid stands open towards the floor
    s.at([-2.35, h, -.25], 90, () => {
      const out: readonly (readonly [number, number])[] = [[-.74, -.95], [.74, -.95], [.74, -.2], [.5, .35], [.18, .8], [-.3, 1.02], [-.66, .9], [-.74, .5]];
      out.forEach(([a, b], i) => { const [c, e] = out[(i + 1) % out.length]!; s.quad([c, .62, e], [a, .62, b], [a, .98, b], [c, .98, e], BLACK); s.quad([a, .93, b], [a, .93, b], [c, .93, e], [0, .93, 0], { ...GOLD, tint: [.4, .25, .09] }); s.quad([c, .62, e], [a, .62, b], [0, .62, 0], [0, .62, 0], BLACK); });
      s.box([-.72, .7, -1.2], [.72, .76, -.95], BLACK); s.quad([-.62, .775, -1.17], [.62, .775, -1.17], [.62, .775, -1], [-.62, .775, -1], IVORY, { normal: [0, 1, 0] }); for (const [a, b] of [[-.6, -.8], [.6, -.8], [-.2, .75]] as const) s.tube([[a, 0, b], [a, .62, b]], .05, BLACK, 8);
      const lid = (a: number, b: number): V3 => { const q = (a + .74) / 1.48; return [-.74 + q * 1.1, 1 + q * .95, b]; }; for (const [i, [a, b]] of out.entries()) { const [c, e] = out[(i + 1) % out.length]!; s.quad(lid(a, b), lid(c, e), lid(0, 0), lid(0, 0), BLACK); s.quad(lid(c, e), lid(a, b), lid(0, 0), lid(0, 0), BLACK); } s.tube([[.68, .98, .1], [.3, 1.86, .1]], .012, GOLD, 5);
    });
    s.at([3.15, h, -.7], 14, () => { turned(s, [0, .16, 0], [[.02, 0], [.3, .1], [.33, .32], [.2, .58], [.27, .82], [.2, 1.02], [.03, 1.08]], { scan: 'wood-dark', tint: [.62, .27, .1], wet: 1 }, 14); s.box([-.03, 1.16, -.03], [.03, 1.86, .03], BLACK, { bevel: .008 }); ball(s, [0, 1.9, 0], .05, BLACK, 7); s.tube([[0, 0, 0], [0, .2, 0]], .01, GOLD, 5); });
    for (const x of [-.55, .55, 1.65]) { s.box([x - .27, h + .05, .92], [x + .27, h + .95, .97], JADE, { bevel: .01 }); s.box([x - .29, h + .95, .84], [x + .29, h + .98, 1], GOLD); s.quad([x - .2, h + .985, .86], [x + .2, h + .985, .86], [x + .2, h + .985, .98], [x - .2, h + .985, .98], { ...COVE, glow: .12 }, { normal: [0, 1, 0] }); }
    for (const [i, x] of [-.55, .55, 1.65].entries()) { if (i === 1) { s.tube([[x, h + 1.44, .6], [x, h + .98, .72]], .013, BLACK, 7); turned(s, [x, h + .9, .74], [[.032, 0], [.014, .08]], BLACK, 9); continue; } s.tube([[x, h + 1.44, .59], [x, h + 1.4, .66], [x, h + 1.05, .68], [x - .01, h + .82, .67], [x - .03, h + .76, .73], [x - .04, h + .84, .79]], .021, GOLD, 8); turned(s, [x - .042, h + .84, .795], [[.024, 0], [.036, .08], [.062, .15]], GOLD, 11); }
    for (const x of [-1.6, 1.5]) s.lamp({ at: [x, h + 3.1, 1.2], colour: WARM, power: 60, reach: 8, kind: 'room' });
  });
}
/** gathered silk between the windows, from the ceiling to the floor, held half way down by a cord */
function curtain(s: Shape, deg: number): void {
  const m = round(deg, 16.95), high = A.lid - A.ball - .1, n = 10, w = (y: number): number => { const t = y / high; return .3 + .42 * Math.abs(t - .3) ** .8; };
  s.at([m.x, A.ball + .02, m.z], deg + 180, () => { const at = (i: number, y: number): V3 => { const u = i / n * 2 - 1; return [u * w(y), y, .1 + .07 * Math.cos(i * Math.PI)]; }; const ys = [0, 1.2, 2.3, 2.85, 3.5, 5.5, high]; for (let j = 1; j < ys.length; j++) for (let i = 0; i < n; i++) s.quad(at(i, ys[j - 1]!), at(i + 1, ys[j - 1]!), at(i + 1, ys[j]!), at(i, ys[j]!), SILK); s.box([-w(2.85) - .02, 2.8, -.02], [w(2.85) + .02, 2.9, .2], GOLD, { bevel: .03 }); });
}
/** the mullions a curtain hangs at: not beside the door, and not behind the bar */
export const CURTAINS = [281.25, 303.75, 326.25, 348.75, 11.25, 33.75, 56.25, 123.75, 146.25, 168.75, 191.25, 258.75] as const;
/** After the Cut: the chair by the glass, where the dance ended (src/one/m17/ballroom.ts, HALL.chair). Nobody sits on it, and round its back there is a black ribbon */
export const RIBBON = { deg: 76, r: 14.9 } as const;
export function mourned(s: Shape): void {
  const { x, z } = round(RIBBON.deg, RIBBON.r), SILKEN: Paint = { scan: 'plain', tint: [.012, .011, .013], wet: .7, grime: .02 }; chair(s, x, z, RIBBON.deg + 180);
  s.at([x, A.ball + .014, z], RIBBON.deg + 180, () => {
    // (round the back's gold and velvet; its bow is on the hall's side, with two tails down over the seat)
    const y = .76, front = -.198, back = -.262, h = .035;
    for (const [a, b, c, d] of [[-.215, front, .215, front], [.215, front, .215, back], [.215, back, -.215, back], [-.215, back, -.215, front]] as const) { const p = (u: number, w: number, up: number): V3 => [u, y + up, w]; s.quad(p(a, b, -h), p(c, d, -h), p(c, d, h), p(a, b, h), SILKEN); }
    s.box([-.026, y - .03, front], [.026, y + .03, front + .028], SILKEN, { bevel: .01 });
    for (const e of [-1, 1]) {
      const at = (t: number, up: number, out: number): V3 => [e * t, y + up, front + out], two = (a: V3, b: V3, c: V3, d: V3): void => { s.quad(a, b, c, d, SILKEN); s.quad(d, c, b, a, SILKEN); };
      two(at(.02, -.015, .02), at(.12, -.045, .05), at(.12, .055, .05), at(.02, .015, .02)); two(at(.12, -.045, .05), at(.165, -.02, .03), at(.165, .035, .03), at(.12, .055, .05));
      two(at(.005, -.02, .02), at(.045, -.02, .02), at(.085, -.15, .034), at(.035, -.15, .034)); two(at(.035, -.15, .034), at(.085, -.15, .034), at(.1, -.3, .06), at(.055, -.265, .06));
    }
  });
}
export function party(s: Shape): void {
  floor(s); stage(s); bar(s); TABLES.forEach((d, i) => { table(s, d, i); }); for (const d of CURTAINS) curtain(s, d);
  for (const d of [319.75, 3.25, 46.75, 133.75]) s.lamp({ at: arc(d, R, A.ball + 1.75), colour: WARM, power: 30, reach: 7, kind: 'lamp' });
}
