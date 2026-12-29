// A short tension weight, driven by the last two metres of cage travel.
// The bell shares the existing arrival gong. It cannot ring on a clock of its own.
import { CAGE, FOOT, GATE, HIGH, LOW } from '../../../districts/gorge-lift/where';
import { BLUE, FLAME, IRON, JADE, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import { BRASS, can, turned } from '../../../look/things/make';
import type { Shape } from '../../../look/parts/shape';
import type { Scenery } from '../scenery';
import { RINSE } from './orders';

const side = CAGE.half + .45, upright = FOOT.x - GATE;
export const scale = { x: upright - .515, y: LOW + 1.49, z: FOOT.z - side };
const bell = { x: upright - .7, y: LOW + 3.28, z: FOOT.z + side };
export const fall = (y: number): number => Math.min(1, Math.max(0, (y - LOW) / 2.22));

/** The two slings must meet the beam and the pans even when the counterweight is wrong. */
function beam(s: Shape): void {
  s.box([-.547, -.035, -.036], [.547, .037, .036], WOOD);
  for (const x of [-.486, .486]) {
    s.tube([[x, -.262, -.15], [x, .023, 0], [x, -.262, .15]], .012, BRASS, 5);
    can(s, [x, -.292, 0], .21, .035, BRASS, 9);
  }
  s.tube([[0, 0, 0], [0, .32, 0]], .021, SILK, 5);
  s.tube([[0, .315, 0], [0, .36, 0]], .032, FLAME, 5);
}

function weight(s: Shape, towels: boolean): void {
  if (towels) for (let i = 0; i < 3; i++) s.box([.346, -.257 + .056 * i, -.107], [.62, -.201 + .056 * i, .103], i === 1 ? MILK : BLUE);
  else for (const z of [-.063, .063]) s.tube([[.39, -.202, z], [.583, -.202, z]], .056, MILK, 8, true);
  can(s, [-.486, -.257, 0], towels ? .093 : .062, towels ? .155 : .083, IRON, 8, WOOD);
}

export function hoist(street: Scenery): void {
  const quay = 'gorge-lift', read = () => street.life.read(RINSE);
  const towels = () => ((read()?.occurrence ?? 1) % 2) !== 0;
  const tilt = (t: number) => {
    const hand = street.hand(RINSE), job = read();
    if (hand?.tool.kind === 'dial') return (hand.value - (towels() ? 3 : 1)) * .166;
    return job?.step === 'weigh' ? (towels() ? -.32 : .22) : .023 * Math.sin(t);
  };
  // The pan nearest the opening reaches z 107.346. The gate starts at 107.45.
  street.add(quay, scale, s => {
    s.tube([[0, -.09, -.42], [0, .11, -.17], [0, .47, -.17], [0, .64, -.42]], .038, JADE, 7);
    s.tube([[0, 0, -.4], [0, 0, .073]], .047, BRASS, 9, true);
    s.box([-.21, .25, -.123], [.21, .414, -.088], IRON, { bevel: .015 });
    for (const i of [-.16, -.11, -.055, 0, .055, .11, .16]) {
      s.box([i - .011, i === 0 ? .266 : .32, -.089], [i + .011, .384, -.071], i === 0 ? MILK : BRASS);
    }
  }, { face: -90 });
  street.add(quay, scale, beam, { face: -90, change(g, t) { g.rotation.z = tilt(t); } }).name = 'quay balance';
  for (const wet of [true, false]) street.add(quay, scale, s => weight(s, wet), {
    face: -90, change(g, t) { g.rotation.z = tilt(t); return wet === towels(); },
  }).name = wet ? 'towel pan' : 'string pan';

  street.add(quay, bell, s => {
    s.tube([[.57, .47, 0], [-.079, .47, 0], [-.079, .059, 0], [0, 0, 0]], .036, IRON, 8);
    s.tube([[.608, .085, 0], [.26, .436, 0]], .028, JADE, 6);
    s.box([-.163, .34, -.232], [.68, .387, .39], JADE, { bevel: .013 });
    s.box([-.163, .142, -.232], [-.126, .363, .39], JADE);
    for (const i of [-.166, .135, .325]) s.box([-.176, .373, i], [.648, .404, i + .038], IRON);
    s.tube([[.31, .351, .208], [.31, -1.08, .208]], .016, IRON, 6);
    s.tube([[.31, .252, .208], [0, .252, .208], [0, .04, 0]], .014, BRASS, 5);
  });
  const ride = () => street.o.game.rides?.get(quay);
  street.add(quay, bell, s => {
    can(s, [.31, 0, .208], .084, .142, BRASS, 8, IRON);
  }, { change(g) { g.position.y = bell.y + .17 - 1.223 * fall(ride()?.cars[0]?.pose.y ?? HIGH); } }).name = 'lift weight';
  let home: boolean | undefined, rang = -Infinity;
  street.add(quay, bell, s => {
    turned(s, [0, 0, 0], [[0, 0], [.112, -.03], [.161, -.215], [.214, -.245], [.219, -.268], [.144, -.266], [.11, -.076], [0, -.064]], BRASS, 12);
    s.tube([[0, -.053, 0], [0, -.33, 0]], .023, IRON, 6);
    can(s, [0, -.36, 0], .048, .068, IRON, 7);
  }, { change(g, t) {
    const at = ride()?.at === 0;
    if (at && home === false) rang = t;
    home = at;
    const elapsed = t - rang;
    g.rotation.x = elapsed >= 0 && elapsed < 1.64 ? .55 * Math.sin(elapsed * 12) * (1 - elapsed / 1.64) ** 2 : 0;
  } }).name = 'arrival bell';

  // The same locking bar at the upper mouth, on the north post and outside the sill.
  const bar = { x: -30.49, y: HIGH + 1.32, z: FOOT.z - side + .237 };
  street.add(quay, bar, s => {
    s.tube([[0, 0, -.115], [0, 0, .086]], .087, IRON, 9, true);
    for (let i = 0; i < 4; i++) {
      const a = (i - 1.5) * .41, x = -.402 * Math.sin(a), y = .402 * Math.cos(a);
      s.box([x - .026, y - .043, -.009], [x + .026, y + .043, .044], i === 2 ? MILK : BRASS);
    }
    s.tube([[-.261, .317, .014], [0, .413, .014], [.261, .317, .014]], .021, JADE, 5);
    s.tube([[0, .395, .014], [0, .394, -.14]], .022, JADE, 5);
  });
  street.add(quay, bar, s => {
    s.tube([[0, -.134, .061], [0, .415, .061]], .029, FLAME, 7, true);
    s.tube([[0, .275, .061], [0, .275, .202]], .034, WOOD, 7, true);
  }, { change(g) {
    const tool = street.hand(RINSE);
    g.rotation.z = ((tool?.tool.kind === 'bell' ? tool.value : read()?.step === 'weigh' ? 2 : 0) - 1.5) * .41;
  } });
}
