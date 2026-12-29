// A spoke on Tam's sight and polished mirrors on the outside turns of the public stair.
// The Governor's rooms have no part in the climb. At the top the stoker owns the vent.
import { BLUE, IRON, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import { F1, WHEEL } from '../../../districts/wheel-makers/where';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, plain, wire } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { SPOKE } from './orders';
import { stops } from './places';
import { hoop } from './yard';

const glass = plain([.72, .877, .956], { wet: 1 });
const gate = { x: WHEEL.x + .908, y: stops.hoop.y + 1.404, z: WHEEL.z + 1.754 };

function disk(s: Shape): void {
  hoop(s, .113, .033, BRASS);
  s.tube([[0, 0, -.025], [0, 0, .049]], .102, glass, 12, true);
  s.tube([[-.042, -.03, .054], [.02, .051, .054]], .01, MILK, 4);
}

function sight(street: Scenery): void {
  const seen = () => {
    const q = street.life.read(SPOKE);
    return !!q && q.step !== 'turn';
  };
  street.add('wheel-makers', gate, s => {
    hoop(s, .512, 0, BRASS, .024);
    hoop(s, .445, -.024, WOOD);
    s.tube([[0, -.52, 0], [0, -1.414, 0]], .041, IRON, 6);
    for (const x of [-.188, .188]) s.tube([[0, -.927, 0], [x, -1.411, -.078]], .029, BRASS, 6);
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * i / 4;
      s.tube([[0, 0, -.031], [.441 * Math.sin(a), .441 * Math.cos(a), -.031]], .013, WOOD, 5);
    }
    s.tube([[-.054, .616, 0], [0, .523, 0], [.054, .616, 0]], .021, SILK, 6);
  });
  street.add('wheel-makers', gate, s => {
    s.tube([[0, 0, .048], [0, .352, .048]], .028, SILK, 7);
    s.at([0, .341, .068], 0, () => disk(s));
  }, { range: 25, change(g, t) {
    const hand = street.hand(SPOKE);
    g.rotation.z = seen() ? 0 : hand ? (hand.value - 2) * Math.PI / 2 : t * .661;
  } });
  // A line of hand-polished targets. One, two and three red ties decode the turns.
  const targets = [
    ['rise', -186.911, -130.941, 0, 1], ['outside', -214.32, -130.53, 90, 2],
    ['high', -184.133, -125.824, -90, 3], ['top', -209.84, -125.52, 180, 4],
  ] as const;
  for (const [site, x, z, face, n] of targets) {
    const p = { x, y: stops[site].y + 1.312, z };
    const district = site === 'rise' ? 'wheel-makers' : 'last-roof';
    street.add(district, p, s => {
      s.tube([[0, -1.36, -.062], [0, .232, -.062]], .027, IRON, 6);
      for (let i = 0; i < n; i++) s.tube([[0, -.341 + i * .073, -.062], [0, -.39 + i * .073, -.062]], .044, SILK, 6);
      s.tube([[-.182, .163, -.028], [-.182, .251, -.025], [.181, .251, -.025], [.181, .163, -.028]], .025, BRASS, 6);
      hoop(s, .159, 0, BLUE, .024);
      disk(s);
    }, { face, range: 28 }).name = 'Tam reflector ' + site;
    street.add(district, p, s => {
      for (const x of [-.139, .139]) s.tube([[.021, .023, .071], [x, .138, .066]], .014, MILK, 5);
      s.tube([[0, .019, .071], [0, .44, .066]], .01, MILK, 5);
    }, { face, range: 26, change(g, t) {
      if (!seen()) return false;
      g.rotation.z = .32 * Math.sin(t * 2.35);
      g.scale.y = .72 + .41 * Math.cos(t * 3.12);
    } });
  }
}

// The offcuts return to the end of the table on a two-strand cable. The
// moving clip and the catenary use the same coordinates at every height.
function loft(street: Scenery): void {
  const left = { x: -193.287, y: F1 + 2.24, z: -113.72 };
  const length = 5.61;
  street.add('wheel-makers', left, s => {
    for (const z of [0, length]) s.tube([[0, -1.48, z], [0, .064, z]], .024, IRON, 6, true);
    for (const x of [-.048, .048]) wire(s, [x, 0, 0], [x, 0, length], .294, .009, BRASS, 14);
    for (let i = 0; i < 6; i++) {
      const y = -1.441 + i * .036;
      s.box([-.186, y, 4.41], [.421, y + .036, 4.89], i % 2 ? MILK : BLUE);
    }
  }, { range: 20 });
  street.add('wheel-makers', left, s => {
    s.tube([[-.093, .031, 0], [.096, .031, 0]], .042, BRASS, 7);
    for (let i = 0; i < 3; i++) {
      const x = -.135 + i * .094;
      s.box([x, -.441 + i * .061, -.015], [x + .091, -.008, .008], [SILK, MILK, BLUE][i]);
    }
  }, { range: 20, change(g, t, hour) {
    const cutting = hour >= 5 && hour < 11 || hour >= 17 && hour < 21;
    const u = cutting ? .5 + .455 * Math.sin(.46 * t) : .955;
    g.position.z = left.z + u * length;
    g.position.y = left.y - .294 * Math.sin(u * Math.PI);
  } });
}

export function mirrors(street: Scenery): void { sight(street); loft(street); }
