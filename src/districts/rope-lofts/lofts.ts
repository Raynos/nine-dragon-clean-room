import { BRASS, DARK, STEEL, WOOD, p, painted, type RGB } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import type { BuiltRoom } from '../../zone/rooms/open/sites';
import { depthOf, type StreetSite } from '../../zone/rooms/street/plan';
import { streetRooms } from '../../zone/rooms/street/rooms';
import { hemp, sample, type Trade } from '../../zone/rooms/street/village-ware';
import { clad } from '../../zone/rooms/street/walls';
import { HEMP, lashing, slack } from '../hanging-village/houses';
import { rooms, street } from './site';

const doors: readonly [Trade, RGB, RGB][] = [
  ['slats', [.39, .198, .059], [.85, .728, .47]],
  ['bell', [.275, .069, .025], [.925, .676, .494]],
  ['filigree', [.067, .217, .161], [.86, .88, .644]],
  ['weights', [.21, .157, .264], [.925, .791, .545]],
  ['brace', [.158, .121, .064], [.955, .815, .502]],
  ['loom', [.031, .148, .254], [.611, .855, .972]],
  ['rush', [.414, .152, .051], [.776, .804, .475]],
];
const wick: RGB = [1, .73, .338];
const red = painted([.401, .074, .027], { wet: .412, grime: .574 });
const skin = p('wood-planks', [1.29, .861, .52], { wet: .459, grime: .66 });
const blue = p('metal-green', [.911, 1.214, 1.341], { wet: .648, grime: .63 });
const roof = p('roof-tin', [1.128, 1.089, .975], { wet: .745, grime: .437 });

let built: BuiltRoom[] | undefined;
export function houses() {
  if (!built) built = streetRooms(street.card.id, rooms, q => {
    const [, trim, cloth] = doors[rooms.indexOf(q)]!;
    return { trade: street.trades[q.id] ?? 'home', cloth, trim, warm: wick, footway: true };
  });
  return built;
}

// A worn ring offered against its round replacement. The brass shoe
// stays with the shop when the northern family carries its crate away.
function eyes(f: Frame) {
  for (const k of [-1, 1]) {
    const x = k * .148, r = .107;
    f.s.tube([[x, .17, -.01], [x, .17, .134]], .018, STEEL, 5);
    f.s.tube(Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI * i / 5;
      return [x + r * Math.cos(a), .04 + r * (k > 0 ? 1 : 1.48) * Math.sin(a), .109];
    }), .023, k < 0 ? DARK : BRASS, 5);
  }
}

export function dress(f: Frame, room: BuiltRoom, q: StreetSite, i: number) {
  const { s } = f, [example, colour] = doors[i]!, trim = painted(colour, { grime: .36 });
  const { line: { seed } } = room.made;
  clad(f, room, q, { front: i === 4 || i === 2 ? blue : skin, rear: i % 2 ? blue : skin,
    trim, roof, lamp: wick, lampSide: 1 });
  const post = (q.wide + q.hole.wide) / 4, edge = q.wide / 2 - .022, d = depthOf(q);
  // The spindle, the worn rings and the darn are on the lit jamb at
  // hand height. A narrow crossing has its work hanging on a side wall.
  if (!q.rear) {
    s.at([-post, 1.047, .002], 0, () => {
      if (i === 2) eyes(f);
      else sample(s, f.near, example, seed, trim, f.phone);
    });
    if (i === 1) {
      // The two bell pulls are cut to different pitches.
      for (const k of [-1, 1]) {
        const y = 1.256 + k * .091;
        s.tube([[post, 2.07, .124], [post + k * .133, y, .096]], .015, HEMP, 5);
        lashing(s, [post + k * .133, y, .096], .026, 1, k > 0 ? red : blue);
      }
    } else if (i === 5) {
      // A fish made with one stitch through the two pieces of cloth.
      s.box([post - .302, .931, .005], [post + .305, 1.505, .061], hemp);
      s.box([post - .168, 1.035, .061], [post + .214, 1.401, .078], blue);
      s.tube([[post - .234, 1.32, .08], [post + .081, 1.132, .08], [post + .198, 1.224, .08],
        [post + .074, 1.297, .08], [post - .238, 1.127, .08]], .014, trim, 4);
    }
    return;
  }
  const side = i < 3 ? 1 : -1;
  s.at([side * edge, 1.047, -1.48], -90 * side, () => sample(s, f.near, example, seed, trim, f.phone));
  const reach = edge - .041;
  for (const z of [-.55, -d + .395])
    s.box([-reach, 2.358, z - .061], [reach, 2.483, z + .061], WOOD);
  if (i === 4) {
    // A half round pipe rolls past both lintels to a dented receiving
    // cup. The air under the arch belongs to the low grapple line.
    const x = -post;
    s.tube([[x, 2.393, -d - .134], [x, 2.337, .134], [x, 1.76, .134]], .057, BRASS, 7);
    s.tube([[x, 1.51, .118], [x, 1.649, .118]], .085, STEEL, 7, true);
    return;
  }
  const end = i === 3 ? 1 : -1;
  for (let j = 0; j < (f.phone ? 2 : 4); j++) {
    const x = end * (post + (j - 1.5) * .057);
    slack(s, [x, 2.368, -.55], [x, 2.368, -d + .395], .079 + j * .063, .021, j % 2 ? HEMP : trim, 5);
  }
  if (i === 6) {
    // The last workroom displays a completed eye in its own line.
    const x = post;
    s.tube([[x, .77, .071], [x, 1.46, .071], [x - .147, 1.674, .071], [x, 1.81, .071],
      [x + .137, 1.674, .071], [x, 1.46, .071], [x, 1.281, .071]], .033, HEMP, 6);
    lashing(s, [x, 1.283, .071], .047, 3, red);
  }
}
