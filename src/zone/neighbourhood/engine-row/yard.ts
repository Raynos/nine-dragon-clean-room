// Three brass vanes share one measuring scale. The brass disappears under
// the dark shuttle while a blade shades it. The pale hem stays easy to find
// on the back of the rack, even under the forge awning.
import { ROAD } from '../../../districts/engine-row/where';
import { BLUE, INK, IRON, JADE, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, plain, wire } from '../../../look/things/make';
import jobs from '../../parts/jobs';
import type { Scenery } from '../scenery';
import { sight } from './beat';
import { GAPS } from './orders';
import { axle, posts, shades, stops } from './places';

const row = 'engine-row', salt = plain([.91, .88, .74]), saffron = plain([.98, .47, .045], { wet: .4 });
const shade = plain([.022, .032, .04], { wet: .42 });
const point = (r: number, a: number, z: number): V3 => [r * Math.sin(a), r * Math.cos(a), z];

export function hoop(s: Shape, r: number, z: number, paint: Paint, thickness = .018): void {
  s.tube(Array.from({ length: 25 }, (_, i) => point(r, i * Math.PI / 12, z)), thickness, paint, 6);
}

function sightPost(s: Shape, index: number): void {
  s.box([-.04, .16, -.035], [.04, 2.37, .04], IRON);
  for (const y of [.54, 1.05, 1.69, 2.24]) s.box([-.072, y, -.067], [.072, y + .055, .075], BRASS);
  s.box([-.427, 1.23, -.022], [.427, 1.7, .073], BLUE, { bevel: .025 });
  for (const y of [1.255, 1.66]) s.tube([[-.43, y, .084], [.43, y, .084]], .022, BRASS, 7, true);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .236;
    s.box([x - .106, 1.317, .072], [x + .106, 1.592, .09], i <= index ? saffron : JADE);
    if (i <= index) s.box([x - .037, 1.34, .09], [x + .037, 1.58, .097], salt);
  }
  s.tube([[-.403, 2.31, .025], [.407, 2.31, .025]], .023, WOOD, 7, true);
  for (let i = 0; i <= index; i++) {
    const x = (i - index * .5) * .203;
    s.box([x - .079, 1.84, .053], [x + .079, 2.323, .066], SILK);
    s.box([x - .08, 1.926, .046], [x + .08, 1.997, .072], salt);
  }
}

function measures(street: Scenery): void {
  for (const [index, id] of shades.entries()) {
    const home = posts[index];
    street.add(row, home, s => sightPost(s, index), { face: -90, range: 27 });
    street.add(row, home, s => {
      s.box([-.34, 1.303, .101], [.34, 1.62, .114], shade, { bevel: .006 });
      s.tube([[0, 1.477, .121], [0, 1.477, .19]], .041, BRASS, 8, true);
      s.tube([[0, 1.477, .181], [.116, 1.385, .205]], .024, SILK, 6, true);
    }, { face: -90, range: 23, change(g) {
      const q = street.life.read(GAPS), sample = sight(street.o.visit);
      const k = sample?.shade(index, !!q?.result) ?? -1;
      // Slide up into the red vanes, then drop back over the brass.
      g.position.y = ROAD + (k < 0 ? .45 : .45 * (1 - Math.min(1, 6 * k, 6 * (1 - k))));
      g.scale.x = q?.step === id ? 1.11 : .87;
    } }).name = 'shadow sight ' + id;
  }
}

function sail(s: Shape, dye: Paint, open: boolean): void {
  const p = (i: number, j: number): V3 =>
    [(i - 3) * .099, -j * .087, .038 * Math.cos(i * 2.18) + .009 * j];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) {
    if (open && j % 2 === 1 && j < 9 && (i === 1 || i === 4)) continue;
    const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1);
    const paint = j === 7 ? MILK : j === 9 ? SILK : dye;
    s.quad(a, b, c, d, paint); s.quad(d, c, b, a, paint);
  }
  for (const j of [0, 10]) s.tube(Array.from({ length: 7 }, (_, i) => p(i, j)), .014, WOOD, 5);
  for (const i of [0, 3, 6]) s.tube([p(i, 0), p(i, 10)], .009, salt, 5);
}

// A clamp on the face of the existing broken gear. No second drive on the engine.
function screw(s: Shape): void {
  hoop(s, .246, .138, SILK, .025);
  for (let i = 0; i < 4; i++) s.tube([[0, 0, .133], point(.247, i * Math.PI / 2, .133)], .019, BRASS, 6);
  s.tube([[0, 0, -.148], [0, 0, .148]], .068, BRASS, 8, true);
  s.tube([[0, .244, .132], [0, .244, .316]], .039, SILK, 8, true);
  s.tube([[0, .244, .3], [0, .244, .339]], .042, salt, 8, true);
}

export function yard(street: Scenery): void {
  measures(street);
  const read = () => street.life.read(GAPS);
  const rack = { x: -231.2, y: ROAD + 1.88, z: -120.62 };
  street.add(row, rack, s => {
    s.box([-.86, -.03, -.05], [.86, .036, .035], BRASS, { bevel: .009 });
    for (const x of [-.65, -.1, .1, .65]) s.box([x - .03, -.115, -.045], [x + .028, .056, .088], WOOD);
    wire(s, [-.83, .023, -.016], [-1.93, -.28, .081], .108, .013, MILK);
    wire(s, [.83, .023, -.016], [1.3, .87, -.506], .07, .015, INK);
    for (let j = 0; j < 9; j++) {
      const x = -.64 + j * .154;
      s.tube([[x, .038, 0], [x, .068 + .012 * (j % 3), 0]], .011, j === 4 ? SILK : MILK, 5);
    }
  });
  for (const side of [-1, 1]) {
    const at = { ...rack, x: rack.x + side * .375 };
    const change = (g: { rotation: { x: number } }, t: number) => {
      const dose = sight(street.o.visit)?.pull(read()?.choice) ?? 0;
      g.rotation.x = -.079 - .021 * Math.sin(t * 4 + side) - (read()?.choice === 'pair' ? .54 : .34) * dose;
    };
    if (side < 0) street.add(row, at, s => sail(s, BLUE, true), { change });
    else {
      street.add(row, at, s => sail(s, saffron, false), { change: () => !read()?.result });
      street.add(row, at, s => sail(s, BLUE, true), { change(g, t) {
        const q = read();
        if (!q?.result) return false;
        change(g, t);
        g.scale.y = q.choice === 'edge' ? 1.26 : 1;
      } });
    }
  }
  street.add(row, stops.second, s => {
    s.tube([[0, 0, 0], [0, 0, 1]], .009, MILK, 5);
  }, { range: 17, change(g) {
    const cord = sight(street.o.visit)?.cord;
    if (!cord) return false;
    const { from, to } = cord, x = to.x - from.x, y = to.y - from.y, z = to.z - from.z;
    g.position.set(from.x, from.y, from.z);
    g.rotation.set(-Math.atan2(y, Math.hypot(x, z)), Math.atan2(x, z), 0, 'YXZ');
    g.scale.z = Math.hypot(x, y, z);
  } }).name = 'sighting cord';
  street.add(row, axle, s => {
    hoop(s, .352, .077, JADE, .035);
    for (let n = 0; n < 12; n++) {
      const a = n * Math.PI / 6;
      s.tube([point(.317, a, .114), point(n % 3 ? .382 : .476, a, .114)], n % 3 ? .011 : .024, n === 6 ? saffron : salt, 5);
    }
    for (const x of [-.071, .071]) s.box([x - .024, .386, .031], [x + .024, .778, .087], BRASS);
  });
  street.add(row, axle, screw, { range: 25, change(g) {
    const q = read(), tool = street.hand(GAPS);
    const turns = q?.step === 'fit' ? 2 : tool?.value ?? q?.progress ?? 0;
    g.rotation.z = -turns * Math.PI / 2;
    g.position.z = axle.z - turns * .027;
  } }).name = 'tension screw';
  const pin = street.add(row, axle, s => {
    s.tube([[0, .391, .11], [0, .908, .11], [.17, .908, .11]], .038, BRASS, 7, true);
    s.tube([[.123, .908, .11], [.262, .908, .11]], .051, SILK, 8, true);
  }, { range: 23, change(g) {
    g.position.y = axle.y + (read()?.step === 'set' ? -.117 : .184);
  } });
  // A pin for number five is still the keeper's contract. Its freshly
  // forged bands keep their chalk witness marks after Oi tests the fit.
  street.add(row, axle, s => {
    for (const x of [.159, .229]) s.tube([[x, .908, .11], [x + .022, .908, .11]], .056, salt, 8);
    s.tube([[0, .642, .11], [0, .691, .11]], .047, saffron, 8);
  }, { range: 19, change(g) {
    if (street.o.visit.file.hero.get(jobs).paid['engine-row.pin'] === undefined) return false;
    g.position.y = pin.position.y;
  } }).name = 'tested forge pin';
}
