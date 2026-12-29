// A raised board on the end of the tea stall, and five blue shelves built
// into stalls and the railing. No shelf takes a foot of walking space.
import { END } from '../../../districts/engine-row/keepers';
import { ROAD } from '../../../districts/engine-row/where';
import { BLUE, INK, IRON, JADE, MILK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Paint, Shape } from '../../../look/parts/shape';
import { BRASS, can, plain, turned } from '../../../look/things/make';
import { visitors } from '../residents';
import type { Scenery } from '../scenery';
import { sight } from './beat';
import { GAPS, meal, MEAL } from './orders';
import { guests, racks, stations } from './places';

const row = 'engine-row', amber = plain([.48, .129, .018], { wet: 1 }), celadon = plain([.33, .648, .493], { wet: .91 });
const enamel = plain([.045, .312, .62], { wet: .72 });

function cup(s: Shape, x: number, z: number, h: number, glaze: Paint): void {
  turned(s, [x, 0, z], [[.053, 0], [.05, .024], [.084, .052], [.083, h], [.074, h], [.071, h - .025]], glaze, 16);
  turned(s, [x, 0, z], [[.072, h - .013], [0, h - .013]], amber, 16);
  s.tube([[x + .065, .035, z], [x + .119, .047, z], [x + .119, h - .038, z], [x + .07, h - .027, z]], .013, glaze, 6);
}

function lid(s: Shape, x: number, z: number, h: number): void {
  turned(s, [x, h, z], [[.08, 0], [.091, .009], [.057, .033], [.018, .037], [.024, .052], [.013, .061], [0, .061]], celadon, 16);
}

function supper(street: Scenery): void {
  const { life } = street;
  const board = { x: END.x + .481, y: ROAD + END.high + .236, z: END.z + .458 };
  const breakfast = [[-.112, -.303], [-.112, -.045], [-.112, .188]] as const;
  const company = (hour: number) => life.read(GAPS)?.choice === 'edge' && hour >= 17 && hour < 21;
  street.add(row, board, s => {
    for (const z of [-.371, .351]) {
      s.tube([[-.252, -.028, z], [-.264, -.452, z]], .029, IRON, 6);
      s.tube([[-.257, -.376, z], [.168, -.028, z]], .022, BRASS, 6);
    }
    for (let i = 0; i < 3; i++) {
      const x = -.262 + i * .171;
      s.box([x, -.048, -.453], [x + .169, 0, .482], WOOD, { bevel: .007 });
    }
    s.box([.237, -.079, -.458], [.258, .029, .489], SILK, { bevel: .006 });
    for (const [x, z] of breakfast) cup(s, x, z, .127, MILK);
    cup(s, .091, .354, .206, BLUE);
  }, { range: 25 });
  street.add(row, board, s => {
    for (const [x, z] of breakfast) lid(s, x, z, .127);
  }, { range: 19, change(g) {
    const q = life.read(GAPS);
    if (q?.result) return false;
    const k = sight(street.o.visit)?.shade(2) ?? -1;
    g.position.y = board.y + .047 * Math.max(0, Math.sin(Math.PI * k));
  } });
  street.add(row, board, s => {
    turned(s, [.091, 0, .354], [[.085, .137], [.085, .16]], MILK, 16);
    s.tube([[.176, .148, .354], [.191, .091, .359]], .011, MILK, 5);
  }, { range: 19, change: () => {
    const q = life.read(GAPS);
    return !!q && q.step !== 'chalk';
  } });
  street.add(row, board, s => {
    for (let n = 0; n < 4; n++) {
      const y = .193 - .054 * n;
      s.tube([[.173, y, .354], [.179 + n * .015, y - .044, .359]], .013, amber, 6);
    }
    can(s, [.184, .003, .374], .055, .004, amber, 12);
  }, { range: 17, change: () => !life.read(GAPS)?.result && (sight(street.o.visit)?.shade(2) ?? -1) > .29 });
  street.add(row, board, s => {
    for (const [x, z] of breakfast) cup(s, x + .209, z, .115, celadon);
  }, { range: 21, change: (_, __, hour) => company(hour) }).name = 'family tea';

  visitors(street, row, [
    { id: 'tea-aunt', pace: .78, coat: [.334, .112, .052], voice: 'granny', arrives: (_, hour) => company(hour),
      path: [{ at: guests.aunt, wait: 7, facing: -1.13, pose: 'bowl', hands: ['bowl', 'sticks'] }] },
    { id: 'tea-child', child: true, pace: .76, coat: [.541, .243, .055], voice: 'bun', arrives: (_, hour) => company(hour),
      path: [{ at: guests.child, wait: 9, facing: -1.71, pose: 'points' },
        { at: guests.points, wait: 4, facing: -2.76, pose: 'up' }] },
  ]);
}

// One thing travels. The same saved stop places it on its straps, or on the
// shelf where it was set down, through an unloaded district and a title return.
function lunch(s: Shape): void {
  s.box([-.205, -.029, -.157], [.205, .004, .157], WOOD, { bevel: .008 });
  turned(s, [0, 0, 0], [[.073, .003], [.122, .09], [.13, .106], [.118, .12], [0, .12]], MILK, 16);
  for (const x of [-.158, .158]) {
    s.tube([[x, 0, -.139], [x, .188, -.056], [x, .188, .056], [x, 0, .139]], .012, BRASS, 5);
  }
  s.tube([[-.165, .19, 0], [.165, .19, 0]], .021, SILK, 6, true);
}

function shelves(street: Scenery): void {
  const { life, o } = street;
  for (const station of stations) {
    const [x, z, h, face] = racks[station];
    street.add(row, { x, y: ROAD + h, z }, s => {
      s.box([-.344, -.064, -.214], [.344, 0, .201], enamel, { bevel: .009 });
      s.box([-.341, -.068, .197], [.34, -.034, .218], MILK);
      s.box([-.057, -.072, .191], [.057, .018, .227], enamel);
      for (const dx of [-.288, .288]) {
        s.tube([[dx, .067, -.209], [dx, -.36, -.209], [dx, -.056, .169]], .022, BRASS, 6);
        s.box([dx - .025, -.208, -.241], [dx + .025, .17, -.184], JADE);
        if (station === 'door') {
          s.box([dx - .031, -h, -.234], [dx + .031, -.049, -.176], WOOD);
          s.tube([[dx, -h + .037, -.271], [dx, -h + .037, .167]], .04, IRON, 6, true);
        }
      }
    }, { face, range: 22 });
  }
  const { hero } = o.game;
  const anchor = { x: -225.5, y: ROAD, z: -139 };
  const state = () => life.read(MEAL);
  const carrying = () => state()?.step === 'carry' && !state()?.result;
  const served = (time: number) => {
    const q = state();
    return q?.result && time < q.updated + 48 ? q.choice : undefined;
  };
  const tray = street.add(row, anchor, lunch, { range: 34, change(g, time) {
    const q = state();
    if (carrying()) {
      const grip = sight(o.visit)?.serving;
      if ((!grip && !o.calm && !o.asks) || !o.near(anchor, 31)) return false;
      const a = hero.facing;
      if (grip) g.position.set(grip.x, grip.y, grip.z);
      else g.position.set(hero.pos.x - .391 * Math.cos(a), hero.pos.y + .728 + .015 * Math.sin(time * 5), hero.pos.z + .391 * Math.sin(a));
      g.rotation.y = a;
    } else {
      const open = served(time);
      if (!open && q?.result && (q.pending || time < q.updated + meal.again!)) return false;
      const rest = stations.find(s => s === open || s === q?.where && !q.result);
      const [x, z, h, face] = racks[rest ?? 'kitchen'];
      g.position.set(x, ROAD + h + .03, z);
      g.rotation.y = face * Math.PI / 180;
      if (open) {
        g.position.x -= .074 * Math.cos(g.rotation.y);
        g.position.z += .074 * Math.sin(g.rotation.y);
      }
    }
  } });
  tray.name = 'covered shift meal';
  street.add(row, anchor, s => {
    turned(s, [0, 0, 0], [[.12, .119], [.121, .13], [.061, .149], [.019, .15], [.024, .162], [0, .164]], enamel, 16);
  }, { range: 34, change(g, time) {
    if (!tray.visible) return false;
    g.position.copy(tray.position);
    if (served(time)) {
      g.position.x += .291 * Math.cos(tray.rotation.y);
      g.position.z -= .291 * Math.sin(tray.rotation.y);
      g.position.y -= .148;
    }
    const loose = carrying() ? state()?.progress ?? 0 : 0;
    g.position.y += loose * (.009 + .004 * Math.cos(time * 21));
    g.rotation.z = loose * .052 * Math.sin(time * 21);
  } }).name = 'shift meal lid';
  street.add(row, anchor, s => {
    for (const z of [-.097, .097]) {
      s.tube([[0, .192, 0], [.099, .492, z], [.174, .642, z], [.259, .649, z]], .017, INK, 5);
      s.tube([[.14, .567, z], [.18, .645, z]], .024, BRASS, 6);
    }
  }, { range: 34, change(g) {
    if (!tray.visible || !carrying() || sight(o.visit)?.serving) return false;
    g.position.copy(tray.position);
    g.rotation.y = tray.rotation.y;
  } });
}

export function counter(street: Scenery): void {
  supper(street);
  shelves(street);
}
