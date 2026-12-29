// A line on the child's shelf, three folds standing on the rail.
// Each paper has the same silhouette on the rail and at the counter.
import type { Bend } from '../../../crowd/poses';
import { at, EDGE, frame, PAPER, TEA } from '../../../districts/letter-walk/plan';
import { BLUE, INK, IRON, JADE, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS } from '../../../look/things/make';
import { visitRoute } from '../residents';
import type { Scenery } from '../scenery';
import { reach, shiftAt } from './crew';
import { closed, folds, RUN, taken } from './fitter';
import { chalk, patina, wear } from './joinery';
import { district, foot, stops } from './stops';
import { parcel } from './workshop';

type Fold = typeof folds[number];
const paper = PAPER + 1;
const tilt = frame(paper).turn;
const here = at(paper, -3.445, 4.999, .028);
const strip = at(paper, -3.445, 5.359, .831);
export const rail = {
  fan: { at: at(TEA, 1.6, EDGE, 1.13), angle: frame(TEA).turn + 180, on: district('tea') },
  beak: { at: foot(stops.table.x, 147.42, 251.08), angle: 180, on: district('table') },
  step: { at: foot(stops.shelf.x, 139.76, 251.08), angle: 0, on: district('shelf') },
};
function paperFold(s: Shape, kind: Fold) {
  // The railing has no back wall. Even the thin creases have two sides.
  const pleat = (a: V3, b: V3, c: V3, d: V3, paint: Paint) => {
    s.quad(a, b, c, d, paint);
    s.quad(d, c, b, a, paint);
  };
  const colour = kind === 'fan' ? JADE : kind === 'beak' ? SILK : BLUE;
  s.box([-.164, 0, -.024], [.164, .235, .017], MILK, { bevel: .004 });
  for (const x of [-.162, .118]) s.box([x, .002, -.025], [x + .044, .234, .018], colour);
  s.box([-.071, .047, -.026], [.068, .056, .019], INK);
  s.box([-.071, .021, -.026], [.024, .031, .019], INK);
  if (kind === 'fan') {
    for (let i = 0; i < 6; i++) {
      const p = (n: number, r: number): V3 => {
        const a = (n - 3) * .327;
        return [r * Math.sin(a), .097 + r * Math.cos(a), n % 2 ? .026 : .065];
      };
      pleat(p(i, .011), p(i + 1, .011), p(i + 1, .271), p(i, .271), i % 2 ? JADE : chalk);
      s.tube([p(i, .01), p(i, .271)], .005, WOOD, 4);
    }
  } else if (kind === 'beak') {
    pleat([-.128, .129, .029], [-.056, .085, .029], [.213, .192, .069], [.052, .155, .052], patina);
    pleat([-.119, .132, .023], [.048, .217, .053], [.233, .373, .059], [-.097, .294, .027], SILK);
    s.tube([[-.049, .225, .025], [-.049, .225, .049]], .019, INK, 9);
  } else {
    for (let i = 0; i < 3; i++) {
      const x = -.164 + i * .111;
      s.box([x, .111, -.021], [x + .111, .169 + i * .119, .036], i === 1 ? JADE : BLUE);
      s.box([x, .152 + i * .119, -.023], [x + .112, .17 + i * .119, .039], chalk);
    }
  }
  s.tube([[-.119, .018, .03], [-.044, .018, .03]], .011, BRASS, 5);
}
function tag(s: Shape, kind: Fold) {
  s.box([-.181, -.018, -.089], [.181, .024, .089], IRON, { bevel: .007 });
  s.box([-.016, .024, -.024], [.016, .511, .024], BRASS);
  for (const y of [.054, .213]) s.box([-.036, y, -.019], [.036, y + .041, .032], WOOD);
  s.at([0, .287, .048], 0, () => paperFold(s, kind));
}

// A folded route with two landings. The fingertip follows these actual
// ink marks, in the same order as the child explains them.
const strokes = [[-.224, -.048], [-.042, -.048], [-.042, .072], [.131, .072]];
function shelf(s: Shape) {
  s.box([-.322, -.038, -.149], [.322, 0, .172], wear, { bevel: .007 });
  for (const x of [-.243, .243]) {
    s.box([x - .019, -.064, -.091], [x + .019, -.025, .545], JADE);
    s.tube([[x, -.267, .54], [x, -.063, -.067]], .018, BRASS, 5);
    s.box([x - .058, -.296, .514], [x + .052, .241, .558], WOOD);
  }
  s.box([-.292, .002, -.122], [.279, .011, .121], MILK, { top: chalk });
  for (let i = 1; i < strokes.length; i++) {
    const [x, z] = strokes[i - 1], [a, b] = strokes[i];
    s.box([x - .008, .012, z - .008], [a + .008, .014, b + .008], INK);
    s.tube([[a, .013, b], [a, .016, b]], .021, i === 3 ? SILK : JADE, 8, true);
  }
  s.tube([[.141, .018, -.077], [.274, .018, .043]], .014, BLUE, 5, true);
}

export function tracing(street: Scenery) {
  for (const kind of folds) {
    const q = rail[kind];
    street.add(q.on, q.at, s => tag(s, kind), {
      face: q.angle, range: 22, change: () => !taken(street.o.visit.quests),
    });
  }
  const walk = district('trace');
  street.add(walk, strip, shelf, { face: tilt, range: 21, change: () => !taken(street.o.visit.quests) });
  const board = at(paper, -2.982, EDGE, 1.13);
  for (const [i, f] of folds.entries()) street.add(walk, board, s => tag(s, f), {
    face: tilt + 180, range: 20, change(g, time, hour) {
      if (closed(hour) || taken(street.o.visit.quests)) return false;
      const last = street.life.read(RUN);
      const due = last?.result && !last.pending && !last.news && time - last.updated >= (parcel.again ?? Infinity);
      const n = last ? last.occurrence + (due ? 1 : 0) : 1;
      return (n - 1) % folds.length === i;
    },
  });
  const child = visitRoute({
    id: 'tracing', coat: [.611, .262, .112], voice: 'bun', child: true, pace: .87, arrives: () => true,
    path: [{ at: here, wait: 1, pose: 'points', facing: tilt * Math.PI / 180 }],
  })(0, 0)!;
  let time = 0;
  const trace: Bend = d => {
    const u = Math.min(3, (time % 5.4) / 1.27);
    const i = Math.min(2, Math.floor(u)), a = strokes[i], b = strokes[i + 1];
    reach(d, 'R', a[0] + (b[0] - a[0]) * (u - i), .882, .305 + a[1] + (b[1] - a[1]) * (u - i));
    reach(d, 'L', .204, .844, .308);
  };
  child.pose = trace;
  shiftAt(street, walk, here, here, t => { time = t; return child; });
}
