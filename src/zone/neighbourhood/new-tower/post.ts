// The runner goes out through the rail opening. The short trip saves
// a crossing on ordinary rounds. A posted letter is taken past the
// sample even when all the bulky work now goes on the shelf.
import type { Vec } from '../../../core/hook';
import type { Bend } from '../../../crowd/poses';
import { at, frame, ROOM } from '../../../districts/letter-walk/plan';
import { BLUE, JADE, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Shape } from '../../../look/parts/shape';
import { BRASS } from '../../../look/things/make';
import { stands } from '../../city/now';
import jobs from '../../parts/jobs';
import { visitRoute, type Stop } from '../residents';
import type { Scenery } from '../scenery';
import { held, reach, shiftAt } from './crew';
import { HINGE } from './fitter';
import { chalk, wear } from './joinery';
import { district, foot, stops } from './stops';

const pace = 1.57;
const origin = at(ROOM, -1.434, 4.65, .035);
const west = [
  at(ROOM, -.48, 2.37, .035), at(21, 0, 2.24, .035), at(20, 0, 2.42, .035),
  at(19, 0, 2.35, .035), at(18, 0, 2.67, .035), at(17, 0, 2.95, .035),
  foot(71.94, 134.71), foot(74.98, 136.3), foot(75.02, 141.3),
];
const rack = foot(stops.shelf.x, 141.345);
const sample = foot(61.16, 145.497), table = foot(stops.table.x, 145.961);
const stop = (at: Vec, wait = 0, facing = 0): Stop => ({ at, wait, facing, pose: 'crate' });
const home = stop(origin, 3.2, frame(ROOM).turn * Math.PI / 180);
const distance = (a: Vec, b: Vec) => Math.hypot(b.x - a.x, b.z - a.z);
const length = (path: Stop[]) => path.reduce((t, s, i) =>
  t + s.wait + (i ? distance(path[i - 1].at, s.at) / pace : 0), 0);

export function circuit(shelf: boolean, post: boolean) {
  const path: Stop[] = [home, ...west.map(p => stop(p))];
  if (shelf) path.push(stop(rack, 2.25, Math.PI));
  if (!shelf || post) {
    path.push(stop(foot(66.47, 143.81)), stop(foot(63.2, 145.45)), stop(sample, post ? 2.1 : 0));
    if (!shelf) path.push(stop(table, 3.36));
  }
  const unload = length(path) - 1.19;
  const back = path.slice(1, -1).reverse().map(p => stop(p.at));
  const round = [...path, ...back];
  const loop = length([...round, stop(origin)]);
  const visit = visitRoute({ id: 'saan', coat: [.161, .267, .432], pace, voice: 'shop',
    arrives: () => true, path: round, carrying: { pose: 'crate', hands: [] } });
  return { visit, loop, unload, path };
}

function bundle(s: Shape, sent: boolean) {
  s.box([-.202, -.028, -.157], [.202, .192, .133], wear, { bevel: .016, top: chalk });
  s.box([-.031, -.031, -.159], [-.01, .196, .137], SILK);
  s.box([-.205, -.031, -.054], [.205, .196, -.033], JADE);
  s.box([.033, .194, -.128], [.155, .198, -.063], MILK);
  if (sent) {
    s.at([-.046, .2, .016], -11, () => {
      s.box([-.127, 0, -.086], [.127, .008, .084], SILK);
      s.tube([[-.109, .01, -.078], [0, .01, .019], [.108, .01, -.078]], .006, chalk, 5);
      s.tube([[0, .01, .017], [0, .017, .017]], .018, BRASS, 7);
    });
  }
}
function returns(s: Shape) {
  s.tube([[0, -.051, 0], [0, .111, .034]], .012, WOOD, 6);
  for (let i = 0; i < 4; i++) s.at([0, .031 + i * .022, 0], -33 + i * 21, () => {
    s.box([-.042, -.024, -.014], [.039, .019, .143], i % 2 ? BLUE : MILK);
    s.box([-.042, .019, .105], [.039, .024, .127], SILK);
  });
}
const parcels: Bend = d => {
  reach(d, 'L', .206, .917, .324);
  reach(d, 'R', -.206, .917, .324);
};
const tags: Bend = d => reach(d, 'R', -.198, 1.024, .228);

export function rounds(street: Scenery) {
  const on = district('chute');
  const parcel = held(street, on, stops.tea, 'Tied parcel', s => bundle(s, false), .412, 77);
  const letter = held(street, on, stops.tea, 'Red letter', s => bundle(s, true), .412, 77);
  const tag = held(street, on, stops.tea, 'Returned tags', returns, 0, 77);
  const full = circuit(false, false), writing = circuit(false, true);
  const shelf = circuit(true, false), delivery = circuit(true, true);
  shiftAt(street, on, foot(55, 90), foot(109, 147), (now, hour) => {
    const fitting = street.life.read(HINGE);
    const posted = street.o.visit.file.hero.get(jobs).paid['letter-walk.letter'] !== undefined;
    // Change the route at the sorting desk. A shelf put up under her
    // nose must not displace her across the crossing on the same tick.
    let change = Infinity;
    if (fitting?.choice === 'shelf') {
      const end = 2 * full.loop + writing.loop;
      const t = fitting.updated % end;
      const left = !posted ? full.loop - fitting.updated % full.loop :
        t < writing.loop ? writing.loop - t : full.loop - (t - writing.loop) % full.loop;
      change = fitting.updated + left;
    }
    const shorter = now >= change, clock = shorter ? now - change : now;
    const ordinary = shorter ? shelf : full, express = shorter ? delivery : writing;
    // One in three trips has the red letter. All meet at the same desk.
    const age = clock % (2 * ordinary.loop + express.loop);
    const sent = posted && age < express.loop;
    const route = sent ? express : ordinary;
    const t = (posted && !sent ? age - express.loop : sent ? age : clock) % route.loop;
    const p = route.visit(t, hour)!;
    if (p.pos.z > 136 && !stands(district('bench'))) return null;
    p.who.role = 'porter';
    const outward = t > 1.3 && t < route.unload;
    p.pose = outward ? parcels : tags;
    p.inHands = outward ? sent ? letter : parcel : tag;
    return p;
  });
}
