import type { Paint } from '../../look/parts/shape';
import { BRASS, DARK, STEEL, WOOD, p, painted } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import { HEMP, IRON, lashing, slack } from '../hanging-village/houses';
import { rockAt } from '../hanging-village/rock';
import { BELOW, BOARDS, LOFT_TURN } from '../hanging-village/below';

const rim = painted([.121, .244, .189], { grime: .64, wet: .621 });
const edge = painted([.522, .16, .041], { grime: .46, wet: .487 });
const boards = p('wood-planks', [1.43, 1.15, .876], { grime: .68, wet: .531 });
const dark = p('wood-dark', [1.267, 1.176, .911], { grime: .49, wet: .641 });
const tin = p('metal-sheet', [.582, .632, .701], { wet: .71, grime: .41 });
const W = -173.17, E = -166.98, far = -166.56, end = -168.121;
const [top, bottom] = LOFT_TURN, heel = -172.265, foot = -170.645;
const joint = -134.59, bend = -119.04, tail = -109.13;
const a = BOARDS[0]!, b = BOARDS[1]!;

/** Boards have a single solid floor. The visible split seams and end
 * grain face both the villages, including the yard four metres below. */
function deck(f: Frame, x: number, z: number, X: number, Z: number, timber: Paint) {
  f.block([x, -.162, z], [X, 0, Z], dark, true, true, timber);
  const n = Math.ceil((Z - z) / .37), span = (Z - z) / n;
  for (let i = 1; i < n; i++) {
    const y = z + span * i;
    f.s.box([x, -.002, y - .006], [X, .003, y + .006], DARK, { skip: 'xXy' });
  }
  for (const side of [x + .08, X - .08])
    f.s.box([side - .058, -.269, z], [side + .058, -.15, Z], WOOD);
}

function stairs(f: Frame) {
  const rise = .76 / 4, tread = (foot - heel) / 4;
  for (let i = 0; i < 4; i++) {
    const x = heel + tread * i, y = (3 - i) * rise;
    f.block([x, y - .183, top], [x + tread, y, bottom], dark, true, true, boards);
    f.s.box([x + tread - .053, y - .032, top], [x + tread, y + .005, bottom], BRASS);
    for (const z of [top, bottom - .08])
      f.rail([i ? x : heel - .09, y, z], [x + tread, y + 1.06, z + .08], edge, z === top ? 'z' : 'Z');
  }
  for (const z of [top + .04, bottom - .04]) {
    f.s.tube([[heel, 1.81, z], [foot, 1.06, z]], .045, HEMP, 6);
    f.s.tube([[heel - .16, .546, z], [foot + .114, -.147, z]], .119, WOOD, 7);
  }
}

export function pavement(f: Frame) {
  stairs(f);
  deck(f, foot, top, E, joint, boards);
  deck(f, W, joint, E, bend, boards);
  deck(f, W, bend, far, a.from, boards);
  deck(f, a.front, a.from, far, a.to, boards);
  deck(f, b.front, b.from, far, tail, boards);
  deck(f, b.front, tail, end, b.to, boards);
  const along = (x: number, z: number, Z: number, side: 'x' | 'X', guard = 8) =>
    f.rail([x - .04, 0, z], [x + .04, 1.06, Z], rim, side, guard);
  const across = (x: number, X: number, z: number, side: 'z' | 'Z') =>
    f.rail([x, 0, z - .04], [X, 1.06, z + .04], rim, side);
  across(foot, E, top + .04, 'z');
  along(foot + .04, bottom, joint, 'x');
  across(W, foot + .08, joint + .04, 'z');
  // The original street runs above the western shoulder. End its jump
  // catch just underneath that floor so the first iron stays usable.
  along(W + .04, joint, a.from, 'x', 1.762);
  along(E - .04, top, bend, 'X');
  across(E - .08, far, bend + .04, 'z');
  along(far - .04, bend, tail, 'X');
  across(end - .068, far, tail - .04, 'Z');
  along(end - .04, tail, b.to, 'X');
  across(b.front, end, b.to - .04, 'Z');
  under(f);
}

// At the end of each span a shear knee transfers the weight to rock.
// The shorter lashings pick up the older beams at the first row and the
// side of the house on the opposite wall at the widest part of the gap.
function under(f: Frame) {
  const { s, phone } = f;
  const ends = [-137.79, -134.17, -130.06, -126.817, -123.249, -120.635,
    -117.537, -114.165, -112.361, -109.69, -106.49];
  for (const [i, z] of ends.entries()) {
    const inner = rockAt(BELOW - 1.606, z) - .21;
    const outer = (z < bend ? E : z < tail ? far : end) - .104;
    const x = z < joint ? foot + .2 : z < a.from ? W + .06 : z < b.from ? a.front : b.front;
    s.box([inner, -.41, z - .105], [outer + .133, -.162, z + .105], WOOD);
    s.tube([[inner, -1.708, z], [outer, -.312, z]], .092, dark, phone ? 5 : 7);
    s.box([x - .061, -.578, z - .139], [x + .061, -.157, z + .139], IRON);
    s.box([outer - .132, -.433, z - .135], [outer + .14, -.169, z + .135], i % 3 ? IRON : edge);
    s.tube([[x, -.34, z], [x, -.34 - 1.368 * (outer - x) / (outer - inner), z]], .068, STEEL, 5);
    if (z > -133 && z < a.from) {
      s.tube([[x, -.451, z], [x, 1.655, z], [-173.63, 2.714, z]], .052, HEMP, 6);
      lashing(s, [x, .888, z], .067, phone ? 1 : 3, edge);
      // One end on a socket in the tower east of the cleft.
      s.box([outer - .139, -.421, z - .087], [-165.997, -.238, z + .087], STEEL);
    }
    if (!i) continue;
    const last = ends[i - 1]!;
    const side = (last < bend ? E : last < tail ? far : end) - .104;
    slack(s, [side, -.316, last], [outer, -.316, z], .17, .03, HEMP, phone ? 4 : 7);
    if (!phone) slack(s, [side - .081, -.316, last], [outer - .081, -.316, z], .207, .015, DARK, 6);
  }
  // A long, patched copper gutter carries water from the third roof
  // out over the household below. Its two joints mark the dry shelves.
  const x = -168.114;
  s.box([x - .149, -.4, -121.74], [x + .149, -.275, -111.16], tin);
  for (const z of [-121.69, -119.62, -115.58, -113.25, -111.21]) {
    s.box([x - .165, -.425, z - .04], [x + .165, -.156, z + .04], BRASS);
    s.tube([[x, -.413, z], [x, -.664, z], [x + .192, -.77, z]], .064, IRON, 6);
  }
}
