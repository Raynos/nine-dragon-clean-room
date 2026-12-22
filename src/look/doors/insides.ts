// What stands inside a shop that somebody works in, drawn, where a front hangs a painted room else (fronts.ts). The room runs from the wall's own
// line back to `back`, `w` to each side and `h` high; the man stands .86 m behind that line in the middle, so nothing hangs beside his face.
import * as THREE from 'three/webgpu';
import type { Paint, Shape, V3 } from '../parts/shape';
import { BARE, BLACK, BRASS, DARK, PALE, PLANK, RED_WOOD, RUB, STEEL, WOOD, ball, between, can, dye, dyed, least, p, plain, soft, turned, worn, type Dice, type RGB } from '../things/make';

export interface Room { w: number; h: number; back: number; /** the end where one walks in: -1 or 1 */ left: number }
const EDGE = plain([.34, .36, .39], { metal: 1, wet: .78 }), SIDE = plain([.13, .14, .16], { metal: 1, wet: .6 }), PLATE = plain([.03, .032, .038], { wet: .18 }), SOOT = plain([.035, .034, .036], { metal: .3, wet: .35 }), GRIPS: readonly RGB[] = [[.3, .03, .025], [.03, .06, .14], [.02, .02, .022], [.16, .08, .03]];
const laid = (x: number, y: number, z: number): THREE.Quaternion => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

/** A straight sword with two edges, its guard at the origin, its point `long` below. */
export function sword(s: Shape, long: number, grip: RGB, o: { broad?: boolean } = {}): void {
  const b = o.broad ? .032 : .019, t = .005, tip = long - .1;
  for (const f of [1, -1]) for (const a of [1, -1]) { // four faces: the ridge in the middle catches another light than the edge
    const m = [f * .5 * a, 0, f * .87] as V3, q = (y: number, k: number): [V3, V3] => [[0, -y, f * t], [a * b * k, -y, 0]], [c0, e0] = q(.01, 1), [c1, e1] = q(tip, .82), end: V3 = [0, -long, 0], paint = a > 0 ? EDGE : SIDE;
    if (a * f > 0) { s.quad(c1, e1, e0, c0, paint, { normal: m }); s.quad(end, end, e1, c1, paint, { normal: m }); } else { s.quad(e1, c1, c0, e0, paint, { normal: m }); s.quad(end, end, c1, e1, paint, { normal: m }); }
  }
  s.box([-.055, -.012, -.014], [.055, .016, .014], BRASS, { bevel: .006 }); s.tube([[0, .016, 0], [0, .2, 0]], .0135, dyed(grip, { wet: .3 }), 7); for (let i = 0; i < 4; i++) s.tube([[0, .04 + i * .04, 0], [0, .047 + i * .04, 0]], .0155, BRASS, 7); ball(s, [0, .218, 0], .021, BRASS, 8);
}
/** Two boots side by side, 24 cm long, their toes to +z. */
export function boots(s: Shape, c: RGB): void { const leather = dyed(c, { wet: .7 }), sole = BLACK; for (const x of [-.07, .07]) { s.box([x - .045, 0, -.1], [x + .045, .022, .15], sole, { bevel: .01 }); soft(s, [x, .02, .06], [.088, .075, .17], leather, 0, 9); turned(s, [x, .03, -.045], [[.045, 0], [.047, .1], [.053, .19], [.049, .195]], leather, 10); s.box([x - .047, .08, .0], [x + .047, .095, .012], BRASS); } }
/** A wide hat of split reed, flat against what it hangs on, its top to +z. */
const reed = (s: Shape, at: V3, r: number): void => s.at(at, 0, () => turned(s, [0, 0, 0], [[r, 0], [r * .97, .012], [r * .55, .065], [.02, .14], [0, .142]], plain([.42, .31, .14]), 18, { paints: [dyed([.2, .13, .05]), plain([.44, .33, .15]), plain([.36, .26, .11]), dyed([.25, .07, .03])] }), laid(Math.PI / 2, 0, 0));
/** Plates laced on a coat, hung from a bar: the fronts of it, 62 cm wide. */
function plated(s: Shape, x: number, y: number, z: number): void {
  const cl = dyed([.13, .035, .025], { wet: .2 }); s.box([x - .24, y - .62, z], [x + .24, y - .02, z + .05], cl, { bevel: .02 }); for (const a of [-1, 1]) s.box([x + a * .27 - .07, y - .24, z], [x + a * .27 + .07, y - .02, z + .055], cl, { bevel: .025 });
  for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const X = x - .2 + i * .08 + (j % 2) * .0, Y = y - .56 + j * .072; s.box([X - .036, Y - .04, z + .05], [X + .036, Y + .04, z + .058 + j * .0015], dye(PLATE, (i * 3 + j * 5) % 7 ? 1 : 1.7), { bevel: .004, skip: 'z' }); }
  s.box([x - .25, y - .36, z + .055], [x + .25, y - .32, z + .075], dyed([.07, .035, .015]), { bevel: .006 }); s.box([x - .03, y - .37, z + .07], [x + .03, y - .31, z + .084], BRASS, { bevel: .006 });
}

/** A smith who makes and mends what one fights with: blades in rows, a plated coat, boots and hats, a fire at the end where one walks in, an anvil before it. */
export function smithy(s: Shape, r: Dice, { w, h, back, left }: Room): void {
  const board = dye(PLANK, .62), z = back + .035, near = !least(s), far = -left; // `far`: the closed end
  s.quad([-w, 0, back], [w, 0, back], [w, h, back], [-w, h, back], dye(p('concrete-stained', [1, .98, .95], { grime: .8 }), .8));
  const side = dye(board, .8); s.quad([-w + .004, 0, -.14], [-w + .004, 0, back], [-w + .004, h, back], [-w + .004, h, -.14], side); s.quad([w - .004, 0, back], [w - .004, 0, -.14], [w - .004, h, -.14], [w - .004, h, back], side);
  for (let i = 0, n = 5; i < n; i++) s.box([-w + .04, .98 + i * .235, back], [w - .04, .98 + (i + 1) * .235 - .008, z], dye(board, .85 + (i * 7 % 3) * .12), { skip: 'zxX' }); for (const y of [.95, 2.16]) s.box([-w + .02, y, back], [w - .02, y + .03, z + .03], RED_WOOD, { bevel: .006, skip: 'z' });
  s.box([-w + .1, h - .3, back + .05], [w - .1, h - .26, back + .09], plain([1, .95, .88], { glow: .4 }), { skip: 'Yz' }); s.box([-w + .08, h - .26, back], [w - .08, h - .23, back + .16], STEEL); // a shaded tube: the light falls on the wall, nearly white
  s.lamp({ at: [0, h - .42, back + .55], colour: [1, .93, .84], power: 12, reach: 4.5, kind: 'room' });
  // the closed end: blades side by side on a rail; a plated coat; over his head, flat on the wall, a long one and two hats
  const from = .42, to = w - .14, W = to - from, at = (k: number): number => far * (from + W * k);
  if (near) { const rail = (y: number, a: number, b: number): void => { s.tube([[at(a), y, z + .03], [at(b), y, z + .03]], .009, BRASS, 6, true); }, coat = W > 1.1 ? .42 : 0, n = Math.max(3, Math.round((W - coat * W) / .15)); rail(1.96, coat, 1);
    for (let i = 0; i < n; i++) { const x = at(coat + (1 - coat) * (i + .5) / n), long = [.86, .74, .8][i % 3]!; s.at([x, 1.93, z + .035], 0, () => sword(s, long, GRIPS[(i * 3) % 4]!, { broad: i % 4 === 2 })); s.box([x - .012, 1.45, z], [x + .012, 1.465, z + .05], BRASS); }
    if (coat) { rail(2.0, .04, coat - .06); plated(s, at(coat * .45), 1.99, z + .02); }
    s.at([0, 2.06, z + .02], 0, () => sword(s, 1.0, GRIPS[1]!), laid(0, 0, left * Math.PI / 2)); }
  // the end where one walks in: the fire, a hood over it, the anvil
  const c = left * (w - .46), hot = plain([1, .3, .05], { glow: 1 }), brick = p('tile-brown', [.75, .6, .5], { grime: 1 }), fire = back + .52;
  s.box([c - .4, .03, back], [c + .4, .82, fire], brick, { bevel: .012, skip: 'zy' }); s.box([c - .43, .82, back], [c + .43, .89, fire + .03], dye(p('concrete-dark', [.9, .85, .8]), .8), { bevel: .015, skip: 'z' }); s.box([c - .27, .885, back + .1], [c + .27, .895, fire - .06], BLACK, { skip: 'y' });
  if (near) for (let i = 0; i < 22; i++) { const X = c + between(r, -.22, .22), Z = back + between(r, .15, .4), k = Math.hypot((X - c) / .22, (Z - back - .28) / .15); ball(s, [X, .905 + .055 * Math.max(0, 1 - k) + between(r, 0, .015), Z], between(r, .026, .042), k < .75 ? dye(hot, between(r, .55, 1.1)) : dyed([.03, .028, .03]), 5); } else s.box([c - .16, .9, back + .16], [c + .16, .93, back + .4], hot);
  s.quad([c - .42, 1.62, fire], [c + .42, 1.62, fire], [c + .15, 2.05, back + .24], [c - .15, 2.05, back + .24], SOOT); s.quad([c + .42, 1.62, fire], [c + .42, 1.62, back], [c + .15, 2.05, back], [c + .15, 2.05, back + .24], SOOT); s.quad([c - .42, 1.62, back], [c - .42, 1.62, fire], [c - .15, 2.05, back + .24], [c - .15, 2.05, back], SOOT); s.box([c - .43, 1.58, back], [c + .43, 1.625, fire + .012], STEEL, { bevel: .008, skip: 'z' }); s.box([c - .14, 2.05, back], [c + .14, h, back + .24], SOOT, { skip: 'yYz' });
  s.lamp({ at: [c, 1.12, back + .5], colour: [1, .4, .12], power: 12, reach: 2.6, kind: 'lamp' });
  if (!near) return;
  s.at([c, .92, back + .2], left * -24, () => s.box([-.03, 0, -.02], [.03, .014, .5], dye(hot, .8)), laid(-.05, 0, 0)); // a blade in the making, its end in the coals
  const X = left * (w - 1.13), Z = back + .3; can(s, [X, .03, Z], .17, .56, WOOD, 12, BARE); // the anvil on its block, beside the fire, clear of the way in
  s.box([X - .1, .59, Z - .07], [X + .1, .64, Z + .07], STEEL, { bevel: .012 }); s.box([X - .055, .64, Z - .05], [X + .055, .7, Z + .05], STEEL); worn(s, [X - .15, .7, Z - .065], [X + .13, .79, Z + .065], STEEL, RUB, .01); turned(s, [0, 0, 0], [[0, 0]], RUB, 3);
  s.at([X + left * .13, .752, Z], 0, () => turned(s, [0, 0, 0], [[.045, 0], [.03, .1], [.004, .19]], RUB, 9), laid(0, 0, -left * Math.PI / 2));
  s.box([X - .03, .79, Z - .02], [X + .05, .85, Z + .04], STEEL, { bevel: .008 }); s.tube([[X + .01, .82, Z + .03], [X + .02, .83, Z + .3]], .013, PALE, 6, true); // his hammer lies on it
  for (let i = 0; i < 4; i++) { const x = c - .28 + i * .19; s.tube([[x, 1.56, fire + .03], [x + .01, 1.12 + (i % 2) * .08, fire + .035]], .008, i % 2 ? RUB : DARK, 5); s.tube([[x + .01, 1.14 + (i % 2) * .08, fire + .035], [x + .035, 1.06 + (i % 2) * .08, fire + .03]], .007, DARK, 5); } // tongs along the hood
}
/** What lies on his counter between a and b: blades on red cloth, a whetstone in its water, boots, a hat. */
export function smithsGoods(s: Shape, r: Dice, a: number, b: number, y: number): void {
  const w = b - a, red = dyed([.3, .025, .02], { wet: .15 }), long = Math.min(1.15, w * .42), x0 = a + .06;
  // the blades lie on a board that leans towards the street, so that one sees them from there
  s.at([x0, y + .005, .03], 0, () => { s.box([0, 0, -.44], [long, .02, 0], red, { bevel: .006 }); s.box([0, .02, -.02], [long, .035, 0], WOOD, { bevel: .005 }); for (let i = 0; i < 3; i++) s.at([.27, .034, -.35 + i * .13], 0, () => sword(s, Math.min(.84, long - .32), GRIPS[(i * 2 + 1) % 4]!, { broad: i === 1 }), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2, 'YXZ'))); }, laid(.38, 0, 0));
  const X = x0 + long + .2; s.box([X - .15, y, -.32], [X + .15, y + .05, -.1], WOOD, { bevel: .008 }); s.box([X - .13, y + .045, -.3], [X + .13, y + .054, -.12], plain([.02, .03, .034], { wet: 1 })); s.box([X - .1, y + .05, -.25], [X + .1, y + .085, -.17], plain([.2, .22, .23], { wet: .8 }), { bevel: .005 });
  const more = b - X - .22; if (more > .2) s.at([X + .38, y, -.24], between(r, -14, 14), () => boots(s, [.09, .04, .02])); if (more > .75) { s.at([X + .8, y + .112, -.24], 0, () => reed(s, [0, 0, 0], .17), laid(-.87, 0, 0)); s.box([X + .77, y, -.34], [X + .83, y + .15, -.3], WOOD); } // the hat leans on a small stand if (more > 1.35) s.at([X + 1.3, y, -.24], between(r, -14, 14), () => boots(s, [.02, .02, .022]));
}
