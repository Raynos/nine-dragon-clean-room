// The hall's upper half, from 9 m up to under ring 1: people live between the great piers. Low fronts of boards hang in the bays, one over the other, some
// with a gallery before them, and in a third of their windows somebody is at home. Over the water high lines run from side to side with lamps and old nets.
// So whoever looks up sees a drowned building with a life in it, and no grey shaft. All of it in the hall's metres; nobody gets up there.
import { hash2 } from '../../core/rng';
import { WARM } from '../../look/parts/parts';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { round } from './where';

/** the bays between the 32 piers: their fronts stand so far out, half as wide as this, and one storey is so high */
const R = 30.9, HALF = 1.82, STOREY = 2.9, LOW = 9.4, TOP = 31;
const BOARDS: readonly Paint[] = [{ scan: 'wood-planks', tint: [.34, .25, .18], grime: 1, wet: .3 }, { scan: 'roof-tin', tint: [.3, .27, .25], grime: 1, wet: .3 }, { ...P.teal, tint: [.26, .33, .31], grime: 1 }];
const LIT: readonly Paint[] = [{ scan: 'plain', tint: [1, .5, .17], glow: .3 }, { scan: 'plain', tint: [1, .38, .1], glow: .2 }, { scan: 'plain', tint: [.95, .66, .34], glow: .24 }], DARK: Paint = { scan: 'plain', tint: [.018, .022, .026], wet: 1 };
/** what hangs over a gallery's rail to dry, nearly in vain */
const CLOTH = [[.62, .3, .2], [.6, .55, .42], [.2, .38, .4]] as const;
const NET: Paint = { scan: 'plain', tint: [.3, .24, .15], glow: .016 }, ROPE: Paint = { scan: 'plain', tint: [.12, .1, .07] };

export function heights(s: Set4): void {
  const { shape } = s; let lamps = 0;
  for (let k = 0; k < 32; k++) {
    const deg = 5.625 + k * 11.25, r = (i: number): number => hash2(k + 640, i), [x, z] = round(deg, R);
    for (let n = 0, y = LOW + r(0) * 2.4; y + STOREY < TOP; n++, y += STOREY + (r(n + 1) < .4 ? 2.6 + r(n + 20) * 3 : 0)) {
      if (r(n + 40) < .3) continue; const homes = [0, 1].map((i) => r(n * 7 + i + 120) < .36), lit = homes.includes(true), board: Paint = { ...BOARDS[Math.floor(r(n + 60) * 3)]!, ...(lit && { glow: .005 }) }, wood: Paint = { ...P.wood, ...(lit && { tint: [.62, .4, .22], glow: .007 }) }, out = r(n + 80) * .5;
      shape.at([x, y, z], deg + 180, () => {
        // the front, its floor and its roof; the piers hold it on both sides
        shape.box([-HALF, 0, out - .12], [HALF, STOREY - .12, out], board, { skip: 'xXyYz' }); shape.box([-HALF, -.12, -1], [HALF, .02, out + .1], P.dark); shape.quad([-HALF, STOREY - .1, out - .1], [HALF, STOREY - .1, out - .1], [HALF, STOREY - .34, out + .5], [-HALF, STOREY - .34, out + .5], { ...P.roof, tint: [.4, .33, .28], ...(lit && { glow: .004 }) });
        for (const [i, u] of [-.88, .88].entries()) {
          const w = .42 + r(n * 7 + i + 100) * .16, home = homes[i]!, pane = home ? LIT[Math.floor(r(n * 7 + i + 140) * 3)]! : DARK; shape.box([u - w - .06, .84, out], [u + w + .06, 2.06, out + .03], wood);
          shape.box([u - w, .9, out + .02], [u + w, 2, out + .045], pane, { skip: 'xXyYz' }); shape.box([u - .02, .9, out + .04], [u + .02, 2, out + .07], P.wood); shape.box([u - w, 1.5, out + .04], [u + w, 1.54, out + .07], P.wood);
          // (a curtain half drawn: no two windows shine alike)
          if (home && r(n * 7 + i + 160) < .6) shape.box([u - w, .9, out + .046], [u - w + w * (.5 + r(n * 7 + i + 180)), 2, out + .056], { scan: 'plain', tint: [.32, .13, .05], glow: .16 }, { skip: 'xXyYz' });
        }
        if (r(n + 200) < .45) { for (const h of [.02, .55, 1.0]) shape.tube([[-HALF, h, out + 1.05], [HALF, h, out + 1.05]], h ? .03 : .06, wood, 5); shape.box([-HALF, -.08, out], [HALF, 0, out + 1.08], { ...P.planks, ...(lit && { glow: .004 }) }); for (let i = 0; i < 5; i++) { const u = -HALF + .1 + i * (HALF - .1) / 2; shape.tube([[u, 0, out + 1.05], [u, 1, out + 1.05]], .024, wood, 4); } if (r(n + 220) < .6) for (let i = 0; i < 4; i++) { const u = -1.4 + i * .8 + r(n * 5 + i + 240) * .3; shape.box([u - .24, .5 - r(n * 5 + i + 260) * .25, out + 1.03], [u + .24, 1.02, out + 1.05], { scan: 'plain', tint: CLOTH[i % 3]!, ...(lit && { glow: .012 }) }); } }
        if (lamps < 7 && k % 5 === 2 && n === 1) { lamps++; shape.tube([[1.3, 2.5, out + .3], [1.3, 2.1, out + .7]], .015, P.iron, 4); shape.box([1.2, 1.86, out + .6], [1.4, 2.12, out + .8], LIT[0]!, { bevel: .04 }); shape.lamp({ at: [1.1, 1.9, out + 1.3], colour: WARM, power: 26, reach: 9, kind: 'lamp' }); }
      });
    }
  }
  // the lines over the water, none through the middle, each from one pier to another: lamps on long cables, a net let down to dry
  for (const [i, [a, b, y]] of ([[22.5, 135, 19.5], [78.75, 202.5, 23.5], [157.5, 270, 18.2], [236.25, 348.75, 21.5], [292.5, 56.25, 25.5]] as const).entries()) {
    const [ax, az] = round(a, 29.9), [bx, bz] = round(b, 29.9), at = (t: number): V3 => [ax + (bx - ax) * t, y - 2.2 * (1 - (2 * t - 1) ** 2), az + (bz - az) * t]; shape.tube(Array.from({ length: 13 }, (_, j) => at(j / 12)), .022, ROPE, 5);
    for (const t of [.24, .42, .6, .78]) { const [x, h, z] = at(t), long = .7 + hash2(i * 9 + t * 50, 5) * 1.6; shape.tube([[x, h, z], [x, h - long, z]], .009, P.black, 4); shape.box([x - .2, h - long - .06, z - .2], [x + .2, h - long, z + .2], P.black, { bevel: .03 }); shape.box([x - .13, h - long - .3, z - .13], [x + .13, h - long - .06, z + .13], LIT[0]!, { bevel: .07 }); }
    // (threads with air between them, from the line down)
    const t0 = .29 + (i % 2) * .34, wide = .1; for (let j = 0; j <= 9; j++) { const [x, h, z] = at(t0 + wide * j / 9); shape.tube([[x, h, z], [x, h - 2.6 - Math.sin(j / 9 * Math.PI) * 1.5, z]], .016, NET, 3); }
    for (let q = 1; q <= 7; q++) shape.tube(Array.from({ length: 6 }, (_, j): V3 => { const [x, h, z] = at(t0 + wide * j / 5); return [x, h - q * .4 - Math.sin(j / 5 * Math.PI) * q * .21, z]; }), .016, NET, 3);
  }
}
