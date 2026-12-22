// The back of Luk's yard: the carriers' house. The street kit makes its upper floors (plan.ts, 'porters lodge'); this is the ground floor before
// them, of brick and timber, with the gates the loads go through, the carriers' board over them, a hoist beam, and the lamp he fights under.
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { p } from '../../look/things/make';
import { dice } from '../../look/stand/street';
import { lamp, load, roofBoard } from './made';
import { east, spot } from './where';

const BRICK: Paint = p('paving-blocks', [1.35, .66, .48], { wet: .35, grime: .75 }), CAP: Paint = p('concrete-stained', [.92, .86, .76], { grime: .7, wet: .3 }), BEAM: Paint = p('wood-dark', [.95, .72, .5], { grime: .5, wet: .3 }), LEAF: Paint = p('wood-planks', [.24, .52, .44], { grime: .7, wet: .3, turn: true }), IRON: Paint = p('metal-flaking', [.42, .36, .32], { grime: .8, wet: .3 }), POLE: Paint = p('wood-planks', [1.15, .85, .5], { grime: .4, wet: .3 }), DARK: Paint = { scan: 'plain', tint: [.02, .017, .014] };
/** where it stands, and half its length */
const AT = { s: 48.7, q: -16.28 } as const, HALF_LONG = 7.35, HIGH = 3.9, THICK = .3;
/** the holes in it from south to north: middle, width, height */
const HOLES = [[-4.3, 3.2, 3.2, 'gate'], [-.1, 1.2, 2.4, 'door'], [4.2, 3, 3.1, 'shutter']] as const;
export function lodge(b: Block): void {
  const s = b.walls, r = dice(58);
  b.at(spot(AT.s, AT.q, .03), east(AT.s), () => {
    let x = -HALF_LONG;
    for (const [mid, wide, high, what] of HOLES) {
      const a = mid - wide / 2, z = mid + wide / 2; s.box([x, 0, 0], [a, HIGH, THICK], BRICK); s.box([a, high, 0], [z, HIGH, THICK], BRICK); x = z;
      s.box([a - .22, high, -.02], [z + .22, high + .26, THICK + .07], CAP, { bevel: .02 }); for (const k of [a, z]) s.box([k - .11, 0, -.02], [k + .11, .9, THICK + .05], CAP, { bevel: .02 }); s.box([a, 0, -.06], [z, high, -.03], DARK);
      if (what === 'gate') for (const k of [-1, 1]) { const w = wide / 2, n = 8; // two leaves of planks, with straps, a bar across, and what decades of poles have knocked off them
        for (let i = 0; i < n; i++) { const e = mid + k * (.02 + i * (w - .02) / n), f = mid + k * ((i + 1) * (w - .02) / n - .012), low = .05 + r() * .06; s.box([Math.min(e, f), low, .06], [Math.max(e, f), high - .04, .11 + r() * .012], { ...LEAF, tint: LEAF.tint!.map((v) => v * (.8 + r() * .4)) as [number, number, number] }); }
        for (const y of [.5, 1.6, 2.7]) s.box([Math.min(mid + k * .04, mid + k * (w - .04)), y, .11], [Math.max(mid + k * .04, mid + k * (w - .04)), y + .09, .145], IRON, { bevel: .008 }); s.tube([[mid + k * .16, 1.28, .14], [mid + k * .16, 1.2, .2], [mid + k * .16, 1.08, .14]], .012, IRON, 6); }
      if (what === 'shutter') b.draw('shutter', [mid, 0, .05], 0, { seed: 46, wide, high }); if (what === 'door') b.draw('door', [mid, 0, .04], 0, { seed: 23, wide, high });
      s.lamp({ at: [mid, high + .5, THICK + .5], colour: [1, .74, .44], power: 30, reach: 6, kind: 'lamp' }); s.tube([[mid, high + .55, THICK], [mid, high + .72, THICK + .25], [mid, high + .6, THICK + .42]], .016, IRON, 5); s.tube([[mid, high + .5, THICK + .42], [mid, high + .6, THICK + .42]], .1, { scan: 'metal-green', tint: [.9, 1, .9], grime: .5 }, 10, true);
    }
    s.box([x, 0, 0], [HALF_LONG, HIGH, THICK], BRICK);
    // the beam the upper floor rests on, and the ends of its joists
    s.box([-HALF_LONG - .05, HIGH, -.05], [HALF_LONG + .05, HIGH + .3, THICK + .1], BEAM, { bevel: .02 }); for (let k = -HALF_LONG + .4; k < HALF_LONG; k += 1.18) s.box([k - .08, HIGH + .04, THICK], [k + .08, HIGH + .24, THICK + .42], BEAM, { bevel: .015 });
    // the carriers' board
    b.at([-.3, HIGH + .2, THICK + .5], 0, () => roofBoard(b, 'carter', 7.6, 1.35, 71));
    // carrying poles on pegs, their hooks beside them
    for (const [k, y] of [[0, 1.2], [1, 1.45], [2, 1.7], [3, 1.95]] as const) s.tube([[1, y, THICK + .11], [1.8, y + .02 + k * .004, THICK + .115], [2.55, y - .01, THICK + .11]], .024 + k * .001, POLE, 7, true);
    for (const k of [1.15, 2.4]) { s.box([k - .035, 1.05, THICK], [k + .035, 2.1, THICK + .05], BEAM); for (const y of [1.17, 1.42, 1.67, 1.92]) s.tube([[k, y - .03, THICK + .04], [k, y - .035, THICK + .17], [k, y + .03, THICK + .18]], .011, IRON, 5); }
    for (const k of [-1.9, -1.55, -1.2]) s.tube([[k, 1.95, THICK + .02], [k, 1.93, THICK + .09], [k, 1.5, THICK + .09], [k + .06, 1.42, THICK + .09], [k + .1, 1.5, THICK + .09]], .012, IRON, 5);
    // a beam out of the top floor, and a bale on its rope, over everybody's head
    { const h = 8.5, X = 5.1, far = 1.75; s.box([X - .1, h, -.6], [X + .1, h + .24, far + .25], BEAM, { bevel: .02 }); s.tube([[X, h - 1.1, 0], [X, h, far - .5]], .045, IRON, 6); s.tube([[X - .05, h - .16, far], [X + .05, h - .16, far]], .17, IRON, 14, true); s.tube([[X, h, far], [X, h - .1, far]], .02, IRON, 5); s.tube([[X, h - .2, far + .16], [X, 6.75, far + .16]], .013, POLE, 5); s.tube([[X, h - .2, far - .16], [X + .1, 5, .5], [X + .12, 1.5, THICK + .08]], .011, POLE, 5); load(b, 'bale', [X, 6.05, far + .16], 24, 12); }
  });
  // the work lamp: over the yard's middle, on a rope from the house to the railing's posts
  const from = spot(AT.s, -16, 7.1), to = spot(48.4, 3.7, 4.6), mid = spot(AT.s, -10, 6.05), at = spot(AT.s, -10, 4.6) as V3; s.tube([from, [(from[0] + mid[0]) / 2, (from[1] + mid[1]) / 2 - .06, (from[2] + mid[2]) / 2], mid, [(to[0] + mid[0]) / 2, (to[1] + mid[1]) / 2 - .12, (to[2] + mid[2]) / 2], to], .014, IRON, 5); s.tube([mid, [at[0], at[1] + .28, at[2]]], .009, IRON, 4);
  s.tube([[at[0], at[1] + .02, at[2]], [at[0], at[1] + .1, at[2]], [at[0], at[1] + .28, at[2]]], .3, { scan: 'metal-green', tint: [.8, .95, .85], grime: .5 }, 16, true); s.tube([[at[0], at[1] - .06, at[2]], [at[0], at[1] + .02, at[2]]], .11, { scan: 'plain', tint: [1, .78, .46], glow: 1 }, 12, true); s.lamp({ at: [at[0], at[1] - .25, at[2]], colour: [1, .79, .5], power: 210, reach: 13, kind: 'lamp' });
  // and a small one where the sacks lie, at the dark northern end
  { const v = spot(54.2, -15.2, 3.4); lamp(s, v, .2); s.tube([[v[0], v[1] + .4, v[2]], spot(54.2, -16, 4.3)], .012, IRON, 4); s.lamp({ at: [v[0], v[1] - .2, v[2]], colour: [1, .66, .36], power: 60, reach: 8, kind: 'lamp' }); }
}
