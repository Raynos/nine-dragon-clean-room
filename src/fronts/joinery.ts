// The joinery stays in the existing 13 cm reveal. The wall backs all
// four jambs, the room pane backs every bar. Leave the balcony floor
// to the original railing, pots and washing.
import type { Paint, Shape, V3 } from '../look/parts/shape';
import { dyed, p } from '../look/things/make';
import type { Bay } from './form';
import { leafWidth, type Household } from './households';

const wet = { wet: .71, grime: .68 };
const iron = p('metal-flaking', [.79, .84, .86], wet);
const oak = p('wood-planks', [1.21, 1.06, .83]);
const chalk = p('plain', [.74, .637, .461]);
const flax = p('plain', [.43, .321, .197]);
const ink = p('plain', [.024, .039, .045]);
const brass = p('plain', [.62, .344, .111], wet);
const clay = p('tile-brown', [1.42, .98, .79], wet);
const slab = p('concrete-stained', [.96, .94, .9], wet);
const frames = [
  p('metal-green', [1.01, 1.61, 1.48], wet), p('metal-flaking', [.79, 1.07, 1.57], wet),
  p('metal-flaking', [1.63, .85, .58], wet), p('wood-planks', [1.37, 1.29, .96]),
  p('metal-green', [1.85, 1.78, 1.45], wet), p('wood-dark', [1.38, .98, .71]),
];
function face(s: Shape, x: number, y: number, X: number, Y: number, z: number, paint: Paint) {
  s.quad([x, y, z], [X, y, z], [X, Y, z], [x, Y, z], paint);
}

function partition(s: Shape, plan: Household, panel: Paint, phone: boolean) {
  const { left: a, right: b, foot, top, partition: use, side } = plan;
  const w = b - a, h = top - foot;
  const x = (u: number) => a + w * u, y = (v: number) => foot + h * v;
  const bands = (number: number, paint: Paint) => {
    for (let i = 0; i < number; i++) {
      const l = y((i + .12) / number), t = y((i + .81) / number);
      s.quad([x(.047), l, -.011], [x(.953), l, -.011], [x(.953), t, -.038], [x(.047), t, -.038], paint);
    }
  };
  // The edge facing the glass returns to its frame. Keep the black
  // behind each real slot, including when the assigned room is lit.
  const skip = use === 'vent' || use === 'blind' ? 'xXzY' :
    ['cane', 'screen', 'paper'].includes(use) ? (side > 0 ? 'XyYz' : 'xyYz') : 'xXzy';
  s.box([a, foot, -.073], [b, top, -.041], use === 'vent' ? ink : panel, { skip });
  if (use === 'vent') {
    bands(h > .28 ? 4 : 3, frames[plan.finish]!);
    const at = x(side === 1 ? .77 : .23);
    face(s, at - .019, foot, at + .019, top, -.007, iron);
  } else if (use === 'blind') {
    // Split bamboo is rolled onto the bottom stave, with one tie
    // hitched higher where the occupant draws the blind.
    const tie = x(side === 1 ? .7 : .3);
    s.box([a, foot, -.041], [b, foot + .052, -.003], oak, { skip: 'xXz' });
    face(s, tie - .016, foot, tie + .016, top, -.002, flax);
    const d = Math.min(.24, h * .77);
    s.quad([tie - .012, foot - d, -.01], [tie + .012, foot - d, -.01],
      [tie + .012, foot, -.001], [tie - .012, foot, -.001], chalk);
    if (!phone) face(s, a, y(.36), b, y(.4), -.036, flax);
  } else if (use === 'quilt') {
    const at = side === 1 ? .58 : .17;
    for (const u of [.089, .886]) face(s, x(u), foot, x(u + .034), top, -.035, chalk);
    face(s, x(at), y(.28), x(at + .214), y(.86), -.034, flax);
    if (!phone) face(s, x(at + .052), y(.41), x(at + .16), y(.73), -.031, panel);
    const edge = x(at + .124);
    s.quad([edge, y(.03), -.038], [edge + w * .1, y(.075), -.013], [edge + w * .1, top, -.013], [edge, top, -.038], panel);
  } else if (use === 'cane') {
    bands(Math.min(phone ? 6 : 9, Math.ceil(h / .17)), flax);
    face(s, x(.46), foot, x(.54), top, -.008, oak);
  } else if (use === 'screen') {
    // Short, uneven lattice panels inside the sliding leaf.
    for (const v of [.17, .6, .78]) face(s, a, y(v), b, y(v) + .029, -.032, oak);
    face(s, x(.34), foot, x(.34) + Math.min(.028, w * .2), top, -.027, oak);
    face(s, x(.48), y(.24), x(.9), y(.45), -.03, chalk);
  } else if (use === 'paper') {
    const start = y(.38);
    s.quad([x(.064), start, -.027], [x(.83), y(.35), -.036], [x(.95), y(.73), -.036], [x(.16), y(.76), -.036], chalk);
    face(s, x(.374), y(.68), x(.64), y(.815), -.024, flax);
    if (!phone) for (const v of [.51, .57]) face(s, x(.27), y(v), x(.65), y(v) + .018, -.022, ink);
  } else if (use === 'apron') {
    const u = side > 0 ? .65 : .13;
    face(s, a, y(.735), b, y(.877), -.034, chalk);
    face(s, x(u), y(.077), x(u + .174), y(.83), -.026, iron);
    face(s, x(u + .036), y(.31), x(u + .13), y(.58), -.015, brass);
    if (!phone) for (const k of [.04, .94]) face(s, x(k), y(.11), x(k + .03), y(.19), -.019, brass);
  } else {
    // A short shelf with a tin and its lid. The shelf is secured
    // through the screen. No vessel projects into the walking lane.
    const c = x(side === 1 ? .73 : .27), r = Math.min(.095, w * .101), base = top + .028;
    s.box([c - 2 * r, top, -.062], [c + 2 * r, base, .068], oak, { skip: 'z' });
    s.tube([[c, base, .003], [c, base + h * .75, .003]], Math.min(.063, r), clay, phone ? 4 : 6, true);
    face(s, c - r * .44, base + h * .74, c + r * .44, base + h * .91, .022, brass);
  }
}

/** A single solid screen in the distant mesh occupies the place of
 * one jamb. All the same returns are visible to a person at the sill. */
export function joinery(s: Shape, bay: Bay, home: Household, level: 0 | 1, phone: boolean, sill: boolean, n: number) {
  const { wide, high } = bay.hole!, l = -wide / 2, r = -l, t = home.transom;
  const frame = frames[home.finish]!, panel = dyed(home.paint, { wet: .28, grime: .62 });
  if (level) {
    for (let i = 0; i <= n; i++) {
      if (i === (home.side < 0 ? 0 : n)) continue;
      const x = l + wide * i / n;
      face(s, Math.max(l, x - .029), 0, Math.min(r, x + .029), high, -.086, frame);
    }
    face(s, l, t - .027, r, t + .027, -.079, frame);
    face(s, home.left, home.foot, home.right, home.top, -.041, panel);
    if (sill) s.box([l - .09, -.09, 0], [r + .09, 0, .13], slab, { skip: 'zxX' });
    return;
  }
  const k = .047;
  s.box([l, 0, -.132], [l + k, high, -.068], frame, { skip: 'xyYz' });
  s.box([r - k, 0, -.132], [r, high, -.068], frame, { skip: 'XyYz' });
  s.box([l + k, 0, -.132], [r - k, k, -.068], frame, { skip: 'xXyz' });
  s.box([l + k, high - k, -.132], [r - k, high, -.068], frame, { skip: 'xXYz' });
  for (let i = 1; i < n; i++) {
    const x = l + wide * i / n;
    s.box([x - .017, k, -.131], [x + .017, high - k, -.084], frame, { skip: 'yYz' });
  }
  s.box([l + k, t - .019, -.13], [r - k, t + .019, -.077], frame, { skip: 'xXz' });
  partition(s, home, panel, phone);
  if (sill) {
    // A single pitched cap runs from the jamb to the rain edge.
    // Close both ends too, for views looking along the wall.
    const a = l - .09, b = r + .09, z = .13;
    s.quad([a, -.09, z], [b, -.09, z], [b, -.018, z], [a, -.018, z], slab);
    s.quad([a, -.018, z], [b, -.018, z], [b, 0, 0], [a, 0, 0], slab);
    s.quad([a, -.09, 0], [b, -.09, 0], [b, -.09, z], [a, -.09, z], slab);
    s.quad([a, -.09, 0], [a, -.09, z], [a, -.018, z], [a, 0, 0], slab);
    s.quad([b, -.09, z], [b, -.09, 0], [b, 0, 0], [b, -.018, z], slab);
  }
}

export function openLeaves(s: Shape, bay: Bay, home: Household, level: 0 | 1) {
  const { wide, high } = bay.hole!, w = leafWidth(bay);
  if (w <= .1) return;
  const paint = dyed(home.paint, { wet: .43, grime: .72 });
  for (const side of [-1, 1]) {
    const x = side < 0 ? -wide / 2 - w - .02 : wide / 2 + .02;
    s.box([x, -.03, .009], [x + w, high + .03, .05], paint, { skip: 'z' });
    if (level) continue;
    // The continuous board behind the louvers carries their weight.
    // One pitched face per slat instead of ten hidden box faces.
    const count = Math.max(2, Math.round((high - .12) / .106));
    for (let i = 0; i < count; i++) {
      const bottom = .06 + i * (high - .12) / count;
      s.quad([x + .042, bottom, .083], [x + w - .042, bottom, .083],
        [x + w - .042, bottom + .066, .051], [x + .042, bottom + .066, .051], paint);
    }
    if (w > .25) for (const v of [.13, .85]) {
      const hinge: V3 = [side < 0 ? x + w * .38 : x, v * high, .051];
      s.box(hinge, [hinge[0] + w * .62, v * high + .046, .087], iron, { skip: 'z' });
    }
  }
}
