// What the bend has over and beside it: a front that was bricked up and painted with the street's sign, cables from roof to roof with hooks and a hoist on
// them, and behind the railing the bank where sixty years of slag were tipped against the rock. It still glows in its cracks, and that lights the rock.
import * as THREE from 'three';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { DEEP, FLOOR, OPEN, SHOPS, south, spot } from './where';
import { BRICK, IRON, RUST, STEEL } from './works';

/** the same bricks with old paint on them, and the hoist's yellow, chipped */
const IVORY: Paint = { ...BRICK, tint: [1.5, 1.3, 1], grime: .75 }, RED: Paint = { ...BRICK, tint: [.95, .13, .09], grime: .7 }, SOOTY: Paint = { ...BRICK, tint: [.5, .34, .28] }, YELLOW: Paint = { scan: 'metal-flaking', tint: [1.1, .5, .07], grime: .6, wet: .2 };
/** The rack before it: its middle to the side, half as wide, how far out, how high. Solid as well */
export const RACK = { x: -1.95, half: .85, out: .42, high: 1.05 } as const;

/** Bricks where the shutter was, `w` to both sides and `high`: on them, faded, a red hammer over an anvil. No word: everybody here knows whose street it is */
export function bricked(s: Shape, w: number, high: number): void {
  const z = -.1, flat = (paint: Paint, up: number, ...p: [number, number][]): void => { const [a, b, c, d] = p.map(([x, y]): V3 => [x, y, z + up]) as [V3, V3, V3, V3]; s.quad(a, b, c, d, paint, { normal: [0, 0, 1], /* (no soot at the edges of each: it is one wall) */ top: 9, base: 9, uv: [a, b, c, d].map(([x, y]): [number, number] => [x + w, y]) }); };
  flat(SOOTY, 0, [-w, 0], [w, 0], [w, high], [-w, high]); const x = .55;
  // (its edge has come off in steps, as bricks do)
  flat(IVORY, .004, [x - 1.12, .5], [x + 1.12, .5], [x + 1.12, 2.5], [x - 1.12, 2.5]); flat(IVORY, .004, [x - .96, 2.5], [x + 1.04, 2.5], [x + 1.04, 2.72], [x - .96, 2.72]); flat(IVORY, .004, [x - 1.04, .34], [x + .7, .34], [x + .7, .5], [x - 1.04, .5]);
  // the anvil: its face with the horn to the left, waist and foot
  flat(RED, .008, [x - .5, 1.12], [x + .72, 1.12], [x + .72, 1.36], [x - .5, 1.36]); flat(RED, .008, [x - .92, 1.34], [x - .5, 1.14], [x - .5, 1.36], [x - .92, 1.36]); flat(RED, .008, [x - .24, .82], [x + .34, .82], [x + .46, 1.12], [x - .36, 1.12]); flat(RED, .008, [x - .52, .62], [x + .62, .62], [x + .4, .82], [x - .3, .82]);
  // the hammer over it, leaning: a handle and a head across it
  const c = Math.cos(.62), n = Math.sin(.62), at = (a: number, b: number): [number, number] => [x - .02 + a * c - b * n, 2.02 + a * n + b * c], bar = (a0: number, b0: number, a1: number, b1: number): void => flat(RED, .008, at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)); bar(-.72, -.05, .42, .05); bar(.3, -.3, .6, .32);
  // a rack of bars, their cut ends to the street
  const { x: r, half: h, out, high: top } = RACK; for (const k of [-1, 1]) for (const d of [.08, out]) s.box([r + k * h - .04, 0, d - .04], [r + k * h + .04, top, d + .04], IRON, { bevel: .01, skip: 'y' });
  for (const y of [.14, .5, .86]) { for (const k of [-1, 1]) s.box([r + k * h - .03, y - .05, .06], [r + k * h + .03, y, out], IRON); for (let i = 0; i < 8; i++) { const d = .1 + (i % 5) * .066, up = y + .028 + (i > 4 ? .056 : 0); s.tube([[r - h - .16 - (i * 5 % 4) * .05, up, d + (i > 4 ? .033 : 0)], [r + h + .1 + (i * 7 % 4) * .06, up, d + (i > 4 ? .033 : 0)]], .028, i % 3 ? RUST : i % 2 ? STEEL : IRON, 6, true); } }
}

/** the middle of a workshop's front, at its roof's edge */
const eaves = (i: number): V3 => { const { x, z, turn, high } = SHOPS[i]!, a = turn * Math.PI / 180, d = DEEP / 2 - .2; return [x + Math.sin(a) * d, FLOOR + high + .1, z + Math.cos(a) * d]; };
/** from roof to roof across the street, how far each sags, and what hangs from it, where and how far down */
const CABLES: readonly { from: number; to: number; sag: number; hangs?: readonly (readonly [part: number, down: number, what: 'hook' | 'hoist'])[] }[] = [
  { from: 16, to: 10, sag: .7, hangs: [[.5, .7, 'hook']] }, { from: 13, to: 8, sag: .7, hangs: [[.6, .9, 'hook']] }, { from: 14, to: 8, sag: .6 }, { from: 14, to: 9, sag: .8, hangs: [[.45, .5, 'hoist'], [.78, 1.1, 'hook']] }, { from: 15, to: 9, sag: 1.1 }, { from: 15, to: 10, sag: .9, hangs: [[.42, .8, 'hook']] }, { from: 15, to: 12, sag: .5 },
];
/** a hook as a crane has it: its block, an eye and the bow */
function hook(s: Shape, [x, y, z]: V3): void { s.box([x - .1, y - .26, z - .06], [x + .1, y, z + .06], YELLOW, { bevel: .03 }); const bow: V3[] = [[x, y - .26, z], [x, y - .36, z]]; for (let i = 0; i <= 7; i++) { const a = Math.PI / 2 - i * .56; bow.push([x + Math.cos(a) * .1, y - .47 + Math.sin(a) * .1, z]); } s.tube(bow, .022, IRON, 6, true); }
export function overhead(s: Shape): void {
  for (const { from, to, sag, hangs = [] } of CABLES) {
    const a = eaves(from), b = eaves(to), on = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    s.tube(Array.from({ length: 13 }, (_, i) => on(i / 12)), .024, IRON, 5); for (const p of [a, b]) s.box([p[0] - .09, p[1] - .16, p[2] - .09], [p[0] + .09, p[1] + .08, p[2] + .09], IRON, { bevel: .02 });
    for (const [part, down, what] of hangs) {
      const [x, y, z] = on(part); s.box([x - .07, y - .12, z - .07], [x + .07, y + .05, z + .07], IRON, { bevel: .02 }); if (what === 'hook') { s.tube([[x, y, z], [x, y - down, z]], .012, IRON, 5); hook(s, [x, y - down, z]); continue; }
      // the hoist: a drum between two cheeks, its motor, and a chain that comes down in a loop beside the hook's
      const top = y - down; for (const k of [-1, 1]) s.tube([[x + k * .2, y - .06, z], [x + k * .2, top, z]], .014, IRON, 5); s.tube([[x - .3, top - .24, z], [x + .3, top - .24, z]], .2, STEEL, 12); for (const k of [-1, 1]) s.box([x + k * .32 - .03, top - .5, z - .25], [x + k * .32 + .03, top + .02, z + .25], YELLOW, { bevel: .012 }); s.box([x + .35, top - .44, z - .18], [x + .82, top - .06, z + .18], YELLOW, { bevel: .05 }); s.box([x - .3, top - .02, z - .1], [x + .3, top + .04, z + .1], YELLOW, { bevel: .01 });
      s.tube([[x - .08, top - .4, z], [x - .08, top - 1.35, z]], .016, IRON, 5); hook(s, [x - .08, top - 1.35, z]); s.tube([[x + .14, top - .42, z], [x + .16, top - 1, z], [x + .2, top - 1.12, z], [x + .24, top - 1, z], [x + .24, top - .42, z]], .012, IRON, 5);
    }
  }
}

/** where the last pots were tipped, along the street and out, and how far the heat reaches: there the cracks are bright */
const TIPPED = [[62.4, 15.8, 4.2], [71.6, 16.6, 3.4], [66.8, 18.4, 2.2]] as const, CRUST: Paint = { scan: 'rock-dark', tint: [.34, .3, .3], grime: .7, wet: .05 }, LUMP = .92;
/** 0 cold to 1 fresh */
const fresh = (s: number, q: number): number => Math.max(...TIPPED.map(([a, b, r]) => Math.max(0, 1 - Math.hypot(s - a, (q - b) * 1.15) / r)));
/** how high the bank lies: level behind the railing, and up against the rock */
const lies = (s: number, q: number): number => .06 + Math.max(0, q - 15) ** 1.35 * .17 * (1 + .3 * Math.sin(s * .83) + .15 * Math.sin(s * 1.9 + q));
export function slag(s: Shape): void {
  const r = dice(4_117), from = OPEN.from - 1.6, to = OPEN.to + 1.4, q0 = OPEN.q + .25, q1 = 20.8;
  for (let u = from; u < to; u += LUMP) for (let q = q0; q < q1; q += LUMP) {
    const heat = fresh(u, q), n = LUMP, at = (a: number, b: number): V3 => spot(a, b, lies(a, b)); if (heat > .04) s.quad(at(u + n, q), at(u + n, q + n), at(u, q + n), at(u, q), { scan: 'plain', tint: [1, .07 + .2 * heat * heat, .008 + .04 * heat ** 3], glow: .08 + .5 * heat * heat }, { normal: [0, 1, 0] });
    else s.quad(at(u + n, q), at(u + n, q + n), at(u, q + n), at(u, q), CRUST);
    // a plate of crust on it, a little askew: the fresher, the wider the cracks round it
    const [x, y, z] = at(u + n / 2 + (r() - .5) * .2, q + n / 2 + (r() - .5) * .2), h = n * (.6 - .15 * heat) * (.88 + .24 * r()), thick = .06 + r() * .12, rise = Math.atan((lies(u, q + n) - lies(u, q)) / n);
    // (it lies as the bank does: raised on the side toward the rock)
    s.at([x, y, z], south(u) + (r() - .5) * 60, () => s.box([-h, -.16, -h * (.8 + .3 * r())], [h, thick, h], CRUST, { bevel: .05, skip: 'y' }), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rise).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .3, 0, (r() - .5) * .3))));
    // and now and then a lump as it came out of the pot
    if (r() < .07 + Math.max(0, q - 17) * .05) { const w = .22 + r() * .34; s.at([x, y + thick, z], r() * 90, () => { s.box([-w, -.05, -w * .8], [w, w * .7, w * .8], CRUST, { bevel: w * .25, skip: 'y' }); s.box([-w * .7, w * .62, -w * .5], [w * .6, w * 1.15, w * .55], CRUST, { bevel: w * .2, skip: 'y' }); }); }
  }
  TIPPED.forEach(([a, b, reach], i) => { if (i < 2) s.lamp({ at: spot(a, b, 1.25), colour: [1, .3, .07], power: 34 * reach, reach: 15, kind: 'lamp' }); });
}

/** The founders' kitchen: broth for whoever is hungry, kept hot on a casting that has to cool anyway. Its middle, out of which its cook looks to the street */
export const KITCHEN = { s: 57.4, q: 9.6, half: 1.1, deep: .52, high: .98 } as const;
export function kitchen(s: Shape): void {
  const wood: Paint = { scan: 'wood-dark', tint: [.62, .5, .42], grime: .9 }, tin: Paint = { scan: 'roof-tin', tint: [.62, .5, .42], grime: 1, wet: .2 }, bowl: Paint = { scan: 'plain', tint: [.55, .56, .54], wet: .5 }, { half: h, high } = KITCHEN;
  s.at(spot(KITCHEN.s, KITCHEN.q), south(KITCHEN.s) - 90, () => {
    // the board he eats at, and behind it on two trestles the casting, red in its middle, with the pot on it
    s.box([-h, high - .06, .14], [h, high, .5], wood, { bevel: .015 }); s.box([-h + .08, .1, .2], [h - .08, high - .06, .24], RUST); for (const k of [-1, 1]) s.box([k * (h - .06) - .04, 0, .16], [k * (h - .06) + .04, high - .06, .46], wood, { skip: 'yY' });
    for (const x of [-.6, .6]) s.box([x - .07, 0, -.46], [x + .07, .5, .04], IRON, { bevel: .015, skip: 'y' }); s.box([-.98, .5, -.44], [.98, .66, .02], IRON, { bevel: .03 }); s.box([-.62, .5, -.446], [.62, .655, .026], { scan: 'plain', tint: [1, .13, .015], glow: .34 }); s.box([-.5, .655, -.36], [.5, .664, -.06], { scan: 'plain', tint: [1, .18, .02], glow: .42 }, { skip: 'y' });
    const pot = (x: number, r: number, tall: number): void => { const z = -.21, y = .66; s.tube([[x, y, z], [x, y + tall, z]], r, IRON, 16, true); s.tube([[x, y + tall - .02, z], [x, y + tall + .015, z]], r + .015, STEEL, 16); s.tube([[x, y + tall, z], [x, y + tall + .004, z]], r - .02, { scan: 'plain', tint: [.24, .11, .035], wet: .9 }, 16, true); }; pot(-.36, .24, .36); pot(.3, .17, .24);
    s.tube([[-.28, .9, -.2], [-.12, 1.4, -.06]], .011, STEEL, 6, true); for (let i = 0; i < 7; i++) { const x = .42 + (i % 2) * .2 + (i > 3 ? .12 : 0), y = high + (i >> 1) % 2 * .05; s.tube([[x, y, .32], [x, y + .055, .32]], .066, bowl, 12, true); }
    // a sheet of tin over it on four posts, and a lamp under that
    for (const x of [-h, h]) { s.tube([[x, 0, .6], [x, 2.5, .6]], .03, RUST, 6); s.tube([[x, 0, -1.5], [x, 2.2, -1.5]], .03, RUST, 6); } s.quad([-h - .2, 2.52, .95], [h + .2, 2.52, .95], [h + .2, 2.18, -1.7], [-h - .2, 2.18, -1.7], tin); s.quad([h + .2, 2.5, .95], [-h - .2, 2.5, .95], [-h - .2, 2.16, -1.7], [h + .2, 2.16, -1.7], tin); s.box([-h - .2, 2.44, .93], [h + .2, 2.54, .98], RUST);
    s.tube([[.1, 2.42, .1], [.1, 2.08, .1]], .006, IRON, 4); s.tube([[.1, 2.08, .1], [.1, 1.98, .1]], .05, { scan: 'plain', tint: [1, .62, .26], glow: 1 }, 10, true); s.lamp({ at: [.1, 1.95, .2], colour: [1, .62, .3], power: 22, reach: 7, kind: 'lamp' });
  });
}
