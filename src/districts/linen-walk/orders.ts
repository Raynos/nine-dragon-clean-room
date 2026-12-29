// A household leaves the sample seen in front above its own hatch as
// well. The bowed bracket and the whole order fit inside a 27 cm ledge.
import type { Paint, Shape } from '../../look/parts/shape';
import { BRASS, CHINA, DARK, PAPER, RED_WOOD, WOOD } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import { depthOf, type StreetSite } from '../../zone/rooms/street/plan';
import { goods, sample } from './samples';
import { bronze, china, jade, trim } from './silk';

function crossing(s: Shape, q: StreetSite, order: ReturnType<typeof sample>, hand: number): void {
  // Opposite-handed as seen from behind, so that the signs identify
  // the same jamb. The long white selvedge points to the stair end.
  const { colour, food, row, bay } = order;
  for (const back of [false, true]) {
    s.at([0, 0, back ? -depthOf(q) : 0], back ? 180 : 0, () => {
      const x = (back ? -hand : hand) * (q.hole.wide / 2 + .27), end = .68 + (bay % 3) * .073;
      const base = 2.379 + (row - 1) * .019;
      s.box([x - .033, 2.74, 0], [x + .033, 2.78, end + .03], trim, { skip: 'z' });
      for (const depth of [.23, end - .09]) s.tube([[x, 2.64, depth], [x, 2.74, depth]], .013, BRASS, 4);
      s.box([x - .028, base, .134], [x + .028, 2.65, end], colour);
      s.box([x - .034, base - .028, .131], [x + .034, base, end + .003], food ? bronze : jade);
      for (const side of [-1, 1]) {
        const a = x + .03 * side;
        // Rows of taps in the metal repeat the number of the storey.
        const marks: [number, number][] = [[.154, .213], [end - .086, end - .023]];
        for (let k = 0; k < row; k++) marks.push([.259 + k * .06, .283 + k * .06]);
        for (const [low, high] of marks) {
          const p = side > 0 ? high : low, r = side > 0 ? low : high;
          const tap = low > .25 && low < end - .09, bottom = tap ? base + .047 : base, top = tap ? 2.589 : 2.648;
          s.quad([a, bottom, p], [a, bottom, r], [a, top, r], [a, top, p], tap ? BRASS : food ? china : trim);
        }
      }
    });
  }
}

function blind(s: Shape, q: StreetSite, w: number, edge: Paint, panel: Paint, hand: number): void {
  const h = q.purpose === 'fight' ? 1.294 : 1.416;
  s.box([-w, .475, 0], [w, h, .029], trim, { skip: 'z' });
  if (q.purpose === 'home') {
    // A drawn curtain. Each fold has a slightly different hem. The
    // opaque recess remains behind it, including behind the low points.
    const pitch = (2 * w - .06) / 8;
    for (let i = 0; i < 8; i++) {
      const x = -w + .03 + pitch * i, a = i % 2 ? .073 : .03, b = i % 2 ? .03 : .073;
      const y = .52 + .009 * i;
      s.quad([x, y, a], [x + pitch, y + .009, b], [x + pitch, h - .029, b], [x, h - .029, a], panel);
    }
    s.box([-w, h - .078, .029], [w, h - .023, .083], edge, { skip: 'z' });
  } else if (q.purpose === 'trade') {
    for (const k of [-1, 1]) {
      const a = k < 0 ? -w + .025 : .014, b = k < 0 ? -.014 : w - .025;
      s.box([a, .51, .029], [b, h - .038, .069], panel, { skip: 'z' });
      s.box([k * .103 - .018, .762, .069], [k * .103 + .018, .931, .098], BRASS, { skip: 'z' });
    }
  } else {
    // Sliders, with the brass catch on the leading edge.
    const split = hand * .174;
    s.box([split - .026, .494, .029], [w - .022, h - .029, .052], edge, { skip: 'z' });
    s.box([.022 - w, .494, .029], [split + .026, h - .029, .076], panel, { skip: 'z' });
    s.box([split - .119, .73, .076], [split - .082, .931, .104], BRASS, { skip: 'z' });
  }
}

export function orders({ s, phone }: Frame, q: StreetSite, seed: number): void {
  const order = sample(q);
  // Keep the right-hand shelf free to receive goods made inside.
  const hand = q.purpose === 'secret' || seed % 2 ? -1 : 1;
  if (q.rear) return crossing(s, q, order, hand);
  const { food, row, bay } = order, edge = food ? bronze : jade;
  const v = hand * (q.wide + q.hole.wide) / 4, height = 1.16 + .061 * ((row + bay) % 4);
  s.box([v - .238, height - .048, 0], [v + .238, height, .221], edge, { skip: 'z' });
  s.tube([[v, height - .201, 0], [v, height - .046, .185]], .017, BRASS, 4);
  s.at([v, height, .034], 0, () => goods(s, order, phone));
  if (!phone) {
    s.box([v - .239, height - .039, .22], [v + .239, height - .02, .226], BRASS, { skip: 'z' });
    for (const k of [-1, 1]) {
      const x = v + k * .224;
      s.box([x - .012, height, 0], [x + .012, height + .066, .218], edge, { skip: 'yz' });
    }
  }
  if (q.purpose === 'trade' || q.purpose === 'home') {
    s.box([v - .034, 2.36, 0], [v + .034, 2.417, .229], trim, { skip: 'z' });
    if (food && q.purpose === 'trade') {
      s.tube([[v, 2.37, .153], [v, 2.266, .153]], .012, DARK, 4);
      s.box([v - .093, 1.962, .049], [v + .093, 2.27, .249], RED_WOOD);
      s.box([v - .096, 2.011, .047], [v + .096, 2.213, .252], china, { skip: 'z' });
    } else {
      for (const z of [.052, .129]) {
        s.box([v - .01, 1.94 + z, z], [v + .01, 2.36, z + .059], z > .1 ? PAPER : order.colour, { skip: 'Y' });
      }
    }
  }
  s.at([0, 0, -depthOf(q)], 180, () => {
    const w = q.purpose === 'secret' ? .59 : q.purpose === 'fight' ? .722 : .92;
    const panel = q.purpose === 'home' ? (food ? RED_WOOD : CHINA) : food ? WOOD : jade;
    blind(s, q, w, edge, panel, hand);
    s.box([-w, .997, .072], [w, 1.052, .27], edge);
    for (const k of [-1, 1])
      s.tube([[k * (w - .082), .846, 0], [k * (w - .082), 1, .231]], .019, BRASS, 4);
    s.at([-hand * (w - .328), 1.052, .1], 0, () => goods(s, order, phone));

    if (!phone) {
      for (const k of [-1, 1]) {
        const x = k * (w - .072);
        s.box([x - .031, 1.052, .073], [x + .031, 1.084, .268], BRASS, { skip: 'y' });
      }
    }
    // Signed stub pinned shut on the opposite panel. A practice room
    // hangs a short belt here in place of a food order.
    const x = hand * (w - .157);
    if (q.purpose === 'fight') {
      s.box([x - .047, .564, .071], [x + .047, .999, .114], order.colour, { skip: 'Yz' });
      s.box([x - .049, .626, .114], [x + .049, .68, .12], DARK, { skip: 'z' });
    } else {
      s.quad([x - .091, 1.079, .086], [x + .083, 1.091, .086], [x + .063, 1.327, .086], [x - .111, 1.315, .086], PAPER);
      s.box([x - .053, 1.25, .026], [x + .013, 1.313, .093], RED_WOOD, { skip: 'z' });
    }
  });
}
