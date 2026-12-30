// The two cabins of the old cable line that runs down over the city from the heights. In the file each is a bare red box, 4.4 by 2.8 by 2.6 m, and one of them hangs
// before the New Tower for whoever rides the cable car of mission 1. Here each has a hull with a row of lit windows, a roof, a door and the arm it hangs by. They stand still, and one bumps into the plain box as ever: the hull lies a hand's breadth round it.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import type { Box } from './district';

/** the middle of each box, and how it is turned (degrees): drawn.rows 2992 and 2991 */ export const CABINS: readonly (readonly [V3, number])[] = [[[63.7, 295.8, 77.8], 30], [[134.9, 339.9, 4.8], 30]];
/** half as large as the box in the file */ export const BOX = [2.2, 1.4, 1.3] as const;
/** The bare red box itself isn't drawn any more, or one would see it through the open windows. It is as solid as ever (what a look covers is only not drawn, stream.ts) */
export const COVERS: readonly Box[] = CABINS.map(([[x, y, z]]) => ({ min: { x: x - 2.75, y: y - 1.5, z: z - 2.75 }, max: { x: x + 2.75, y: y + 1.5, z: z + 2.75 } }));
const HULL: Paint = { scan: 'plain', tint: [.5, .055, .035], glow: .016, grime: .95, wet: .5 }, CREAM: Paint = { scan: 'plain', tint: [.7, .55, .33], glow: .012, grime: .9, wet: .4 }, SOOT: Paint = { scan: 'plain', tint: [.17, .028, .02], grime: .9, wet: .3 }, RUST: Paint = { scan: 'plain', tint: [.16, .06, .03], grime: .9 }, INK: Paint = { scan: 'plain', tint: [.05, .03, .025] }, ROOF: Paint = { scan: 'metal-sheet', tint: [.42, .4, .38], grime: .6, wet: .5 }, IRON: Paint = { scan: 'plain', tint: [.05, .045, .045], wet: .3 };
const glows = (tint: V3, glow: number): Paint => ({ scan: 'plain', tint, glow });
/** from the sill to the ceiling */ const ROOM: readonly Paint[] = Array.from({ length: 12 }, (_, i) => { const k = 1 - i / 11, d = .3 + .7 * k; return glows([d, d * (.42 + .16 * k), d * (.17 + .08 * k)], .014 + .076 * k * k); }), LAMP = glows([1, .84, .56], .5), BENCH: Paint = { scan: 'plain', tint: [.2, .06, .035], glow: .006 };
const RED: Paint = { scan: 'plain', tint: [1, .08, .04], glow: 1 }, HEAD: Paint = { scan: 'plain', tint: [1, .8, .52], glow: .16 };
/** m from the windows in to the lit middle */ const DEEP = .62, COATS: readonly Paint[] = [[.06, .035, .03], [.03, .045, .055], [.075, .05, .02]].map((t) => ({ scan: 'plain', tint: t as unknown as V3 })), SKIN: Paint = { scan: 'plain', tint: [.24, .12, .075] };
/** 7 and 4, as strokes from the middle of the plate (m) */ const DIGITS = [[[-.13, .19, .13, .19], [.13, .2, -.04, -.2]], [[.05, .21, -.14, -.06], [-.15, -.06, .14, -.06], [.06, .08, .06, -.2]]] as const;
/** somebody who sits there, eight-sided: the body, and the head on it */
function rider(s: Shape, x: number, z: number, coat: Paint, step: number): void {
  const round = [[.19, -.2], [.215, .06], [.18, .22], [.07, .29], [.06, .34], [.095, .38], [.115, .47], [.085, .56], [.02, .6]] as const, at = (r: number, y: number, i: number): V3 => { const a = i * Math.PI / 4; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
  for (let k = 0; k + 1 < round.length; k++) for (let i = 0; i < 8; i += step) { const [r0, y0] = round[k]!, [r1, y1] = round[k + 1]!; s.quad(at(r0, y0, i + step), at(r0, y0, i), at(r1, y1, i), at(r1, y1, i + step), k > 2 && k < 6 ? SKIN : k > 5 ? INK : coat); }
}
// Only a few sections of the ropes remain in drawn.bars. Those are
// near pieces and vanish from Station Road. Match the two terminal
// houses and the 13 m sag of the city's line, including both saddles.
const RUN = 250.55, ACROSS = 243.37, DROP = 147, BOW = 52;
function ropes(s: Shape, phone: boolean): void {
  for (const dx of [-2, 2]) {
    const path: V3[] = [];
    for (let i = 0; i <= 20; i++) {
      if (phone && i % 2 && i !== 7 && i !== 13) continue;
      const t = i / 20;
      path.push([224.55 + dx - RUN * t, 406 - DROP * t - BOW * t * (1 - t), -80.37 + ACROSS * t]);
    }
    s.tube(path, phone ? .14 : .115, IRON, phone ? 3 : 6);
  }
}

/** Fade the light from sill to ceiling. Three spans follow the curve,
 * one on a phone, in place of twelve hard bands behind the riders. */
function cabinLight(s: Shape, w: number, z: number, steps: number): void {
  const corner = (x: number, t: number) => {
    const y = -.2 + t * 1.12;
    return s.point([x, y, z], [0, 0, 1], x, y, ROOM[Math.round(t * 11)]!);
  };
  let a = corner(-w, 0), b = corner(w, 0);
  for (let i = 1; i <= steps; i++) {
    const c = corner(w, i / steps), d = corner(-w, i / steps);
    s.tri(a, b, c); s.tri(a, c, d); a = d; b = c;
  }
}

/** `phone`: a light one, without ribs, soot and round edges, and with one who rides in it */
export function cabins(phone = false): Shape {
  const s = new Shape(), [hx, hy, hz] = [BOX[0] + .05, BOX[1] + .05, BOX[2] + .05];
  ropes(s, phone);
  for (const [no, [at, turn]] of CABINS.entries()) s.at(at, turn, () => {
    // Under the windows red, a cream line, over them red again. The windows are open: behind them lies a gangway round the lit middle of the cabin, and who rides in it sits there
    s.box([-hx, -hy, -hz], [hx, -.22, hz], HULL, { skip: 'Y' }); s.box([-hx - .03, -.3, -hz - .03], [hx + .03, -.2, hz + .03], CREAM); s.box([-hx, .92, -hz], [hx, hy, hz], HULL, { skip: 'Y' });
    for (const [turn, half, z] of [[0, hx, hz], [180, hx, hz], [90, hz, hx], [270, hz, hx]] as const) s.at([0, 0, 0], turn, () => {
      const flat = (x0: number, y0: number, x1: number, y1: number, at: number, by: Paint): void => s.quad([x0, y0, at], [x1, y0, at], [x1, y1, at], [x0, y1, at], by), w = half - DEEP, back = z - DEEP;
      cabinLight(s, w, back, phone ? 1 : 3);
      s.box([-w - .2, -.22, back], [w + .2, .02, back + .3], BENCH, { skip: 'zy' }); if (!phone) s.box([-w, .02, back], [w, .3, back + .05], BENCH, { skip: 'zy' }); s.box([-w * .6, .85, back + .1], [w * .6, .9, back + .18], LAMP, { skip: phone ? 'YzxX' : 'Y' });
      // its sheets: ribs pressed into them, soot that ran down from the sill, rust along the lower edge
      if (!phone) for (let x = -half + .45; x < half - .3; x += .56) s.box([x, -hy + .1, z], [x + .045, -.32, z + .022], HULL, { skip: 'z' }); flat(-half, -hy, half, -hy + .09, z + .012, RUST);
      if (!phone) for (let i = 0; i < half * 5; i++) { const x = -half + .12 + i * .39 + (i * 7 % 5) * .03, long = .14 + (i * 5 % 7) * .085; s.quad([x + .02, -.31 - long, z + .012], [x + .045, -.31 - long, z + .012], [x + .075, -.31, z + .012], [x, -.31, z + .012], SOOT); }
      // its number on a plate
      const px = half > 2 ? -1.45 : .72; flat(px - .24, -1.06, px + .24, -.5, z + .035, CREAM); for (const [x0, y0, x1, y1] of DIGITS[no]!) { const d = [x1 - x0, y1 - y0], l = Math.hypot(d[0]!, d[1]!) / .035, nx = -d[1]! / l, ny = d[0]! / l; s.quad([px + x0 + nx, -.78 + y0 + ny, z + .05], [px + x0 - nx, -.78 + y0 - ny, z + .05], [px + x1 - nx, -.78 + y1 - ny, z + .05], [px + x1 + nx, -.78 + y1 + ny, z + .05], INK); }
    });
    for (const [x, z, coat] of [[-1.15, hz - .36, 0], [.95, hz - .36, 1], [-.5, .36 - hz, 1], [1.3, .36 - hz, 2], [hx - .36, .3, 2], [.36 - hx, -.25, 0]].slice(0, phone ? 1 : 6) as [number, number, number][]) rider(s, x, z, COATS[coat]!, phone ? 2 : 1);
    for (const e of [-1, 1]) {
      for (let i = 0; i <= 5; i += phone ? 5 : 1) { const x = -hx + (i === 5 ? 2 * hx - .07 : i * .87); s.box([x, -.22, e * hz - .035], [x + .07, .95, e * hz + .035], HULL, { skip: 'yY' }); }
      s.box([e * hx - .03, -.22, -.05], [e * hx + .03, .95, .05], HULL, { skip: 'yY' }); s.box([e * (hx + .02) - .03, -.85, -.16], [e * (hx + .02) + .03, -.6, .16], e < 0 ? HEAD : RED, { skip: e < 0 ? 'X' : 'x' }); }
    // the door on the side of the valley, and its step
    s.box([-.5, -1.32, hz], [.5, .92, hz + .05], CREAM, { skip: 'z', bevel: phone ? 0 : .02 }); s.quad([-.37, .1, hz + .062], [.37, .1, hz + .062], [.37, .5, hz + .062], [-.37, .5, hz + .062], ROOM[4]!); s.quad([-.37, .5, hz + .062], [.37, .5, hz + .062], [.37, .8, hz + .062], [-.37, .8, hz + .062], ROOM[8]!); s.box([-.6, -hy - .06, hz - .1], [.6, -hy + .02, hz + .32], IRON); s.box([-1.7, -hy - .12, -.75], [1.7, -hy, .75], IRON, { skip: 'Y' });
    // its roof with the eaves, and the arm up to the rope 2.8 m over its middle, with two wheels on it
    s.box([-hx - .18, hy, -hz - .18], [hx + .18, hy + .09, hz + .18], ROOF, { bevel: phone ? 0 : .03 }); s.box([-hx + .25, hy + .09, -hz + .3], [hx - .25, hy + .2, hz - .3], ROOF, { bevel: phone ? 0 : .04, skip: 'y' });
    // The rollers follow the local slope while the floor stays level.
    const t = no === 0 ? .65 : .35, slope = (DROP + BOW * (1 - 2 * t)) / Math.hypot(RUN, ACROSS);
    s.at([0, 0, 0], Math.atan2(ACROSS, RUN) * 180 / Math.PI - turn, () => {
      // The steel runs up one side of the cable. The axles reach across
      // from it, with 2 cm of cable seated in each groove.
      const offset = phone ? 0 : .24, high = phone ? 2.82 : 2.8 + (.2 + .115 - .02) * Math.hypot(1, slope);
      const saddle = (x: number, z: number): V3 => [x, high + x * slope, z];
      for (const e of [-1, 1]) s.tube([[e * 1.1, hy + .15, offset], [e * .3, 2.3, offset], saddle(e * .3, offset)], .07, IRON, phone ? 3 : 6);
      s.tube([saddle(-.7, offset), saddle(.7, offset)], .1, IRON, 4, true);
      if (!phone) for (const x of [-.5, .5]) {
        s.tube([saddle(x, -.095), saddle(x, .095)], .2, IRON, 10, true);
        s.tube([saddle(x, -.143), saddle(x, .35)], .088, RUST, 6, true);
        s.tube([saddle(x, -.174), saddle(x, .375)], .042, ROOF, 6, true);
      }
    });
  });
  s.lamps.length = 0; return s;
}
