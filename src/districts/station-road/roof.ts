// The flat roof 8 m under Station Road's railing. It is the top of Red Door's theatre, but one sees it only from up here: tar, a low wall round it, the hut
// over its stair, tanks, aerials and washing. When the theatre has fallen (mission 6) the city's roof is gone, and so is this.
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import { can, CLOTHS, dyed, hung, painted, plain, turned, wire } from '../../look/things/make';
import type { Card } from '../../zone/city/district';
import { cityNow } from '../../zone/city/now';

/** its middle and turn, half its length and width, and the hut's, as the city has them (metres) */
const AT: V3 = [172.7, 242.09, 38.9], TURN = 132.813, LONG = 11.95, WIDE = 6.7, HUT = { x: 3.13, z: 2.78, high: 2.72 } as const;
const TAR: Paint = { scan: 'concrete-stained', tint: [.6, .58, .56], wet: .9, grime: .9 }, COPING: Paint = { scan: 'concrete-cast', tint: [.74, .7, .64], wet: .8, grime: .9 }, PLASTER: Paint = { scan: 'plaster-mossy', tint: [1, .92, .78], wet: .5, grime: 1 }, FOOT: Paint = { scan: 'concrete-dark', tint: [.9, .9, .9], wet: .8, grime: 1 };
const TIN: Paint = { scan: 'roof-tin', tint: [.8, .62, .5], wet: .7, grime: 1 }, RUST: Paint = { scan: 'metal-flaking', tint: [.9, .52, .36], wet: .6, grime: 1 }, DOOR = painted([.05, .16, .13], { wet: .5, grime: .9 }), IRON = painted([.04, .06, .055], { wet: .5 }), STEEL = plain([.36, .37, .38], { metal: 1, wet: .45 }), GLASS = plain([1, .72, .4], { glow: .32 });
/** does the roof still stand? */
export const stands = (cards: readonly Card[]): boolean => !cards.some((c) => c.id === 'red-door' && c.gone?.length);

/** It is a piece by itself, and isn't there while the city's hut under it is out (CityGround.clears): somebody has something else on that roof then, or the house has just fallen */
export const roofPiece = (): { shape: Shape; at(now: number, m: { makeScale(x: number, y: number, z: number): unknown }): void } => { const s = new Shape(), hutAt = { x: AT[0], y: AT[1] + 1.3, z: AT[2] }; roof(s); return { shape: s, at(_, m) { const k = cityNow()?.isOut(hutAt) ? 0 : 1; m.makeScale(k, k, k); } }; };
/** the bulb over the hut's door burns all the same: every shader is written again when a lamp goes */
export const roofLamp = (s: Shape): void => { s.at(AT, TURN, () => { s.lamp({ at: [0, 2.25, HUT.z + .4], colour: [1, .74, .44], power: 34, reach: 9, kind: 'lamp' }); }); };
function roof(s: Shape): void {
  s.at(AT, TURN, () => { // (9 cm over the city's slabs, which are not all as high)
    s.box([-LONG, -1.4, -WIDE], [LONG, 0, WIDE], TAR, { skip: 'y' });
    for (const [a, b, c, d] of [[-LONG, LONG, -WIDE, -WIDE + .2], [-LONG, LONG, WIDE - .2, WIDE], [-LONG, -LONG + .2, -WIDE + .2, WIDE - .2], [LONG - .2, LONG, -WIDE + .2, WIDE - .2]] as const) { s.box([a, .03, c], [b, .56, d], TAR, { skip: 'yY' }); s.box([a - .05, .56, c - .05], [b + .05, .65, d + .05], COPING, { bevel: .02 }); }
    // seams where the tar was laid, and two patches
    for (let i = 1; i < 8; i++) s.box([-LONG + i * 3 - .05, .03, -WIDE + .2], [-LONG + i * 3 + .05, .045, WIDE - .2], FOOT, { skip: 'y' });
    s.box([-8.4, .03, 2.1], [-6.2, .055, 4.4], FOOT, { skip: 'y' }); s.box([6.9, .03, -4.9], [9.3, .055, -3.3], COPING, { skip: 'y' });
    hut(s); tanks(s); washing(s); aerials(s);
  });
}
function hut(s: Shape): void {
  const { x, z, high } = HUT;
  s.box([-x, .03, -z], [x, high, z], PLASTER, { skip: 'yY' }); s.box([-x - .04, .03, -z - .04], [x + .04, .4, z + .04], FOOT, { skip: 'yY' });
  s.box([-x - .45, high, -z - .4], [x + .45, high + .1, z + .75], TIN); for (let i = -4; i <= 4; i++) s.box([i * .86 - .04, high + .1, -z - .4], [i * .86 + .04, high + .15, z + .75], RUST, { skip: 'y' });
  // its door to the road's side, a window with bars, a bulb
  s.box([-.72, .03, z], [.72, 2.24, z + .05], RUST); s.box([-.6, .05, z + .05], [.6, 2.12, z + .09], DOOR, { bevel: .01 }); s.box([.4, 1.02, z + .09], [.5, 1.1, z + .16], STEEL);
  s.box([1.35, 1.05, z], [2.55, 1.95, z + .04], RUST); s.box([1.42, 1.12, z + .04], [2.48, 1.88, z + .05], GLASS); for (let i = 0; i < 6; i++) s.tube([[1.5 + i * .18, 1.06, z + .09], [1.5 + i * .18, 1.94, z + .09]], .012, IRON, 5);
  turned(s, [0, 2.4, z + .32], [[.17, 0], [.18, .01], [.12, .07], [.04, .12], [0, .13]], IRON, 12); s.tube([[0, 2.5, z], [0, 2.54, z + .32]], .014, IRON, 5); turned(s, [0, 2.34, z + .32], [[0, 0], [.04, .03], [.03, .08], [0, .09]], plain([1, .74, .42], { glow: .7 }), 8);
  // two pipes up its side
  for (const e of [-2.2, -2.42]) s.tube([[e, .03, z + .08], [e, high, z + .08]], .035, RUST, 7);
}
function tanks(s: Shape): void {
  // the city's tank: concrete with iron hoops, a lid, a ladder and its pipe. A small steel one beside it on a frame
  turned(s, [7, .03, 2], [[1.12, 0], [1.12, .3], [1, .34], [1, 3.2], [1.08, 3.24], [1.08, 3.42], [.4, 3.5], [.4, 3.62], [0, 3.62]], PLASTER, 22, { paints: [FOOT, FOOT, PLASTER, COPING, COPING, COPING, RUST, RUST] });
  for (const y of [.9, 1.7, 2.5]) turned(s, [7, y, 2], [[1, 0], [1.025, .01], [1.025, .07], [1, .08]], RUST, 22);
  for (const e of [-.2, .2]) s.tube([[7 + e, .03, 3.12], [7 + e, 3.7, 3.12]], .02, IRON, 5); for (let i = 1; i < 11; i++) s.tube([[6.8, i * .32, 3.12], [7.2, i * .32, 3.12]], .013, IRON, 4);
  for (const a of [-.45, .45]) for (const b of [-.45, .45]) s.box([9.6 + a - .04, .03, 3.6 + b - .04], [9.6 + a + .04, .85, 3.6 + b + .04], RUST, { skip: 'yY' }); s.box([9.05, .85, 3.05], [10.15, .93, 4.15], RUST); turned(s, [9.6, .93, 3.6], [[.5, 0], [.5, 1.2], [.45, 1.27], [.15, 1.4], [.15, 1.46], [0, 1.46]], STEEL, 18);
  s.tube([[8, .5, 2.4], [9.6, .5, 3.1], [9.6, .12, 3.05], [11.6, .12, 3.05]], .03, RUST, 6);
  s.box([8.6, .03, -5.6], [9.5, 1.5, -4.9], PLASTER, { skip: 'yY' }); s.box([8.52, 1.5, -5.68], [9.58, 1.6, -4.82], COPING); for (const x of [8.82, 9.28]) can(s, [x, 1.6, -5.25], .11, .36, RUST, 10);
}
function washing(s: Shape): void {
  // two poles, two lines, and what hangs on them
  for (const x of [-10.6, -4.6]) { s.tube([[x, .03, 0], [x, 2.35, 0]], .03, IRON, 6); s.tube([[x, 2.25, -.8], [x, 2.25, .8]], .022, IRON, 5); }
  for (const z of [-.75, .75]) wire(s, [-10.6, 2.25, z], [-4.6, 2.25, z], .08, .008);
  let x = -10.2; for (const [i, w] of [1.5, .7, .9, 1.7].entries()) { hung(s, [x, x + w], 2.2, 1 + (i % 2) * .35, .75, dyed(CLOTHS[(i * 3 + 2) % CLOTHS.length]!), { folds: 3, deep: .05, seed: i + 5 }); x += w + .18; }
  x = -9.6; for (const [i, w] of [.7, 1.4, .8].entries()) { hung(s, [x, x + w], 2.2, .9 + (i % 2) * .4, -.75, dyed(CLOTHS[(i * 3 + 3) % CLOTHS.length]!), { folds: 3, deep: .05, seed: i + 21 }); x += w + .5; }
}
function aerials(s: Shape): void {
  for (const [x, z, high, lean] of [[2.6, -5.9, 2.9, .5], [-11.2, -5.8, 2.4, -.4], [4.6, 5.9, 2.2, .8]] as const) { s.tube([[x, .03, z], [x, high, z]], .02, STEEL, 5); for (let i = 0; i < 5; i++) { const w = .5 - i * .07, y = high - .12 - i * .001, k = i * .17; s.tube([[x + k * Math.cos(lean) - w * Math.sin(lean), y, z + k * Math.sin(lean) + w * Math.cos(lean)], [x + k * Math.cos(lean) + w * Math.sin(lean), y, z + k * Math.sin(lean) - w * Math.cos(lean)]], .008, STEEL, 4); } s.tube([[x, high - .12, z], [x + .75 * Math.cos(lean), high - .12, z + .75 * Math.sin(lean)]], .011, STEEL, 4); }
}
