import type { Anchor } from '../../../core/hook';
import { brass, chalk, ink, linen, metal, paper, red, slate, teak } from '../../../districts/bell-school/ink';
import { DECK, mark, wireAt } from '../../../districts/the-well-west/where';
import { on, TERRACE, toCity } from '../../../districts/the-well/where';
import type { Shape, V3 } from '../../../look/parts/shape';
import { BRASS } from '../../../look/things/make';
import { stands } from '../../city/now';
import type { Scenery } from '../scenery';
import { WINDOW, WAX } from './orders';
import { point } from './workers';

function marks(s: Shape): void {
  s.tube([[-.096, .073, .009], [-.096, -.023, .009]], .016, chalk, 5);
  s.tube([[-.021, .073, .009], [-.021, -.092, .009]], .016, chalk, 5);
  s.tube([[.068, .073, .009], [.068, -.023, .009], [.108, -.023, .009], [.119, .012, .009]], .016, chalk, 5);
}
function shoes(street: Scenery): void {
  const west = 'the-well-west';
  for (const [i, m] of [18.94, 20, 20.81].entries()) {
    const at = mark(m, DECK.aside, 0, wireAt(m)).at;
    street.add(west, at, s => {
      for (const side of [-1, 1]) {
        const drop = -.46 - i * .132 + side * .044;
        s.tube([[0, 0, 0], [side * .043, -.088, -.03], [side * .089, drop, -.046]], .009, paper, 5);
        s.at([side * .092, drop, 0], side * 16, () => {
          s.box([-.061, -.069, -.103], [.059, .054, .012], i === 1 ? red : slate, { bevel: .022 });
          s.box([-.058, -.245, -.102], [.058, -.061, -.029], i === 1 ? red : slate, { bevel: .024 });
          s.box([-.063, -.252, -.037], [.064, .053, -.014], chalk, { bevel: .012 });
          for (let k = 0; k < 3; k++) s.box([-.043, -.097 - k * .032, -.108], [.045, -.09 - k * .032, -.095], linen);
        });
      }
    }, { change(g, t) {
      const n = Math.sin(t * 2.81 + i * .12);
      g.rotation.z = n * .105 + (i === 1 ? .328 : -.172);
      g.rotation.x = .097 * Math.sin(t * 2.51);
    } });
  }
  const seat = mark(6.85, 3.42, 0, .011).at;
  street.add(west, seat, s => {
    for (const x of [-.231, .231]) for (const z of [-.138, .13]) {
      s.tube([[x, 0, z], [x * .88, z < 0 ? .994 : .447, z]], .028, metal, 6);
      s.tube([[x, .054, z], [0, .411, 0]], .016, brass, 5);
    }
    s.box([-.279, .401, -.155], [.279, .46, .19], teak, { bevel: .012 });
    for (let i = 0; i < 2; i++) s.box([-.258, .681 + .153 * i, -.166], [.258, .82 + .153 * i, -.114], i ? red : ink);
    s.at([0, .804, -.105], 0, () => marks(s));
    s.tube([[.111, .432, .061], [0, .29, .105], [-.359, .207, .175], [-.706, .116, .141]], .014, red, 6);
  }, { face: 0 });
  street.add(west, seat, s => {
    s.box([-.149, .47, -.051], [.149, .49, .179], paper);
    s.tube([[-.091, .497, .128], [.032, .497, .017], [.097, .497, .043]], .014, brass, 6);
  }, { change: () => ['melt'].includes(street.life.read(WAX)?.step ?? '') });
  const wax = point(-16.2, 38.39, 211);
  street.add('the-well', wax, s => {
    s.tube([[-.305, 2.65, -.365], [-.305, 2.65, .195]], .033, metal, 6);
    s.box([-.492, 2.161, .065], [-.133, 2.64, .118], ink, { bevel: .014 });
    s.at([-.309, 2.381, .121], 0, () => marks(s));
    for (let i = 0; i < 4; i++) {
      const x = -.46 + .058 * i;
      s.tube([[x, 2.24, .139], [x, 2.136 - i % 2 * .065, .143]], .024, paper, 6);
    }
  }, { face: 163.8 });
}

// On the opposite end from the fixed near iron. See the-well/hooks.ts.
// Use a separate building key so a closing line never removes a neighbour.
const rail = TERRACE, end = rail.half + .1, distance = 36.15;
export const carrier: Anchor = {
  ...toCity(...on(rail.deg, distance, rail.y + 1.63, -end)),
  land: toCity(...on(rail.deg, distance, rail.y + .073, -end + 1.5)),
  id: 'the-well/carrier', of: 'the-well/carrier', clears: 1.16,
};
export const betweenLoads = (t: number): boolean => t % 60 < 33;
export function west(street: Scenery): void {
  shoes(street);
  let open = false;
  const end = () => {
    if (open) street.o.fight.place.anchors.removeBuilding(carrier.of!);
    open = false;
  };
  street.onEnd(end);
  street.each(t => {
    const wanted = street.life.read(WINDOW)?.choice === 'loop' && betweenLoads(t)
      && stands('the-well') && street.o.near(carrier, 34);
    if (wanted !== open) {
      if (wanted) { street.o.fight.place.anchors.add([carrier]); open = true; }
      else end();
    }
  });
  const face = rail.deg - 90;
  street.add('the-well', carrier, s => {
    s.box([-.108, -1.668, -.199], [.108, .373, -.057], metal, { bevel: .015 });
    s.tube([[-.286, .301, -.087], [.819, .301, -.087]], .033, brass, 6);
    for (const y of [-.185, .213]) s.tube([[0, y, -.128], [0, y, .008]], .047, ink, 7);
  }, { face, change: () => street.life.read(WINDOW)?.choice === 'loop' });
  street.add('the-well', carrier, s => {
    const circle: V3[] = Array.from({ length: 17 }, (_, i) => [.194 * Math.sin(i * Math.PI / 8), .194 * Math.cos(i * Math.PI / 8), 0]);
    s.tube(circle, .041, BRASS, 8);
    s.tube([[-.179, .072, .004], [-.19, .011, .006], [-.162, -.099, .004]], .043, red, 8);
  }, { face, change: () => open }).name = 'carrier loop';
  street.add('the-well', carrier, s => {
    for (let i = 0; i < 6; i++) {
      const x = .193 + i * .097;
      const z = -.088 + .034 * Math.sin(i);
      s.box([x, .302 - .447 + i % 2 * .045, z - .026], [x + .098, .313, z + .008], i === 1 ? linen : red);
    }
  }, { face, change(g, t) {
    g.scale.x = open ? 1 + .039 * Math.sin(t * 5) : .093;
    return street.life.read(WINDOW)?.choice === 'loop';
  } }).name = 'carrier pennant';
}
