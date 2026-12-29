// The witness cuts point the same way on the trial leaf, the rubbing,
// the back of the mail arch and the fitted door. Read them by touch.
import { BLUE, FLAME, INK, IRON, JADE, MILK, PLANK, SILK, WOOD } from '../../../districts/meal-rail/kit';
import type { Shape, V3 } from '../../../look/parts/shape';
import { BRASS, p, plain } from '../../../look/things/make';

export const chalk = plain([.928, .84, .614], { wet: .45 });
export const wear = p('wood-planks', [1.44, 1.14, .77], { grime: .53, wet: .54 });
export const patina = plain([.336, .166, .064], { wet: .85, grime: .55 });
export const blue = plain([.054, .37, .49], { wet: .25 });
export function fitting(s: Shape, at: V3, angle = 0) {
  s.at(at, angle, () => {
    s.box([-.094, -.054, 0], [.094, .054, .012], BRASS, { bevel: .004 });
    s.box([-.094, -.054, .011], [.094, -.042, .014], patina);
    for (const x of [-.076, .076]) s.tube([[x, 0, .011], [x, 0, .017]], .009, IRON, 6, true);
    for (let i = 0; i < 3; i++) {
      const x = -.045 + i * .039;
      s.box([x, i === 2 ? -.036 : .002, .012], [x + .014, .054, .017], INK);
    }
  });
}

export const width = .82, length = 1.64;
export function leaf(s: Shape) {
  // Keep the faces plain enough to eat on. Only the tenons and
  // short end straps stand proud of the polished centre.
  for (let i = 0; i < 5; i++) {
    const x = -width + i * width / 5;
    s.box([x, .114, -.029], [x + width / 5, length - .114, .029], i === 1 ? wear : PLANK, { bevel: .003 });
  }
  for (const y of [0, length - .115]) {
    s.box([-width, y, -.034], [0, y + .115, .034], WOOD, { bevel: .005 });
    for (const x of [-.789, -.13]) {
      s.box([x, y + .031, -.036], [x + .08, y + .069, .036], wear);
      s.tube([[x + .052, y + .052, -.038], [x + .052, y + .052, .038]], .013, patina, 6, true);
    }
  }
  for (const side of [-1, 1]) {
    s.box([-.819, .114, side * .031 - .003], [-.771, length - .114, side * .031 + .003], BLUE);
    for (const y of [.258, length - .258]) {
      s.box([-.219, y - .031, side * .03 - .003], [0, y + .031, side * .03 + .003], JADE);
      for (const x of [-.181, -.08]) s.tube([[x, y, side * .032], [x, y, side * .036]], .013, BRASS, 6, true);
    }
    fitting(s, [-.167, .818, side * .03], side > 0 ? 0 : 180);
    for (let i = 0; i < 9; i++) {
      const x = -.793, y = .586 + .057 * i;
      s.box([x - .026, y, side * .035 - .002], [x + (i % 3 ? .014 : .05), y + .017, side * .035 + .002], i === 8 ? SILK : chalk);
    }
  }
}

export function shaving(s: Shape, start: V3, angle: number) {
  s.at(start, angle, () => {
    const point = (a: number, x: number): V3 => [x, .026 - .026 * Math.cos(a), Math.sin(a) * .026 - x * .37];
    for (let i = 0; i < 9; i++) {
      const a = i * .813, b = a + .813, x = i * .01;
      s.quad(point(a, x), point(a, x + .024), point(b, x + .034), point(b, x + .01), wear);
    }
  });
}

export const offset = .845, seated = .993, highLine = 2.04;
export function bench(s: Shape) {
  // The copper collar and dovetailed foot keep the hinge over the
  // public side of the rail. A single cheek carries both knuckles.
  s.box([.033, .018, -.064], [.158, 1.82, .056], JADE, { bevel: .006 });
  s.box([-.073, .002, -.112], [.245, .057, .113], IRON, { bevel: .011 });
  for (const y of [.061, .242, .82, 1.382, 1.751]) {
    s.box([.021, y, -.073], [.168, y + .055, .063], BRASS);
    s.tube([[.092, y + .027, -.074], [.092, y + .027, .067]], .014, IRON, 6, true);
  }
  for (const y of [.297, 1.421]) {
    s.tube([[0, y - .09, 0], [0, y + .09, 0]], .034, patina, 8, true);
    s.box([0, y - .041, -.023], [.045, y + .041, .023], BRASS);
    for (const u of [y - .083, y + .064]) s.tube([[0, u, 0], [0, u + .018, 0]], .039, BRASS, 8);
  }
  // Two sides of the gauge. The travelling half slides underneath.
  s.box([-.081, .859, -.077], [.207, 1.232, -.032], BLUE, { bevel: .01 });
  for (const z of [-.09, -.031]) {
    s.box([.045, .969, z], [.198, 1.017, z + .009], BRASS);
    for (let i = 0; i < 5; i++) {
      const y = .89 + .052 * i;
      s.box([i === 2 ? .074 : .112, y, z - .002], [.196, y + .008, z + .01], i === 2 ? MILK : patina);
    }
  }
  // The porter's load and Tao's hat can hide the low mark. Extend the
  // same sliding bar to a broad pair of lines above the door.
  s.box([.036, 1.809, -.061], [.151, highLine, .052], JADE);
  s.box([-.177, highLine - .089, -.096], [.357, highLine + .217, -.02], BLUE);
  s.box([.093, highLine - .029, -.157], [.341, highLine + .029, -.095], BRASS);
  s.box([.093, highLine - .007, -.165], [.341, highLine + .007, -.157], chalk);
  s.at([offset, 0, 0], 0, () => rack(s));
}

function rack(s: Shape) {
  // The existing bridge lamp rises through two open notches. The
  // bronze foot below the work surface is twice the post's width.
  const board = (low: number, high: number, gap: number) => {
    const skin = { top: PLANK, bevel: .006 };
    s.box([.179, low, -.427], [2.189, high, gap], WOOD, skin);
    for (const [a, b] of [[.179, .812], [1.078, 2.189]])
      s.box([a, low, gap], [b, high, .093], WOOD, skin);
  };
  board(.732, .797, -.244);
  for (const x of [.29, 2.031]) {
    for (const z of [-.316, .019]) {
      s.box([x - .035, 0, z - .04], [x + .034, .732, z + .042], JADE);
      s.box([x - .041, .022, z - .045], [x + .04, .066, z + .046], IRON);
    }
    s.tube([[x, .3, 0], [x, .719, -.317]], .021, IRON, 6);
    s.tube([[x, .208, -.309], [x, .208, .017]], .026, WOOD, 6);
  }
  // Rest blocks. The lower shelf and shavings show on the reverse.
  for (const x of [.507, 1.665]) {
    s.box([x - .124, .797, -.179], [x + .124, .886, .064], PLANK, { bevel: .008 });
    s.box([x - .124, .886, -.11], [x + .124, .934, -.053], FLAME);
    s.box([x - .124, .886, .043], [x + .124, .934, .064], WOOD);
  }
  board(.235, .286, -.283);
  for (let i = 0; i < 4; i++) s.box([.45 + .057 * i, .286 + .066 * i, -.418], [1.48, .351 + .066 * i, -.291], i % 2 ? WOOD : wear);
  const plank = .868;
  s.box([.396, .798, -.406], [1.53, plank, -.218], wear, { bevel: .006 });
  for (let i = 0; i < 6; i++) shaving(s, [.51 + .12 * i, plank, -.282], -23 + i * 27);
  for (let i = 0; i < 7; i++) shaving(s, [.601 + .166 * i, .006, -.622 - .113 * Math.cos(i)], i * 53);
  for (const x of [1.855, 1.914, 1.98]) s.tube([[x, .812, -.325], [x, .812, -.114]], .015, chalk, 6, true);
}

export function slider(s: Shape) {
  s.tube([[0, -.112, 0], [0, .128, 0]], .038, patina, 8, true);
  s.tube([[0, .104, 0], [0, .148, 0]], .05, BRASS, 8, true);
  s.box([-.062, -.031, -.044], [.046, .026, .043], BRASS);
  s.box([-.059, -.005, -.046], [.046, .005, -.044], chalk);
  s.box([-.059, .048, -.044], [.044, .085, -.032], FLAME);
  const y = highLine - seated;
  s.box([.027, -.018, -.026], [.084, .019, .006], patina);
  s.box([.057, 0, -.026], [.084, y, -.002], patina);
  s.box([-.159, y - .029, -.045], [.085, y + .029, -.001], BRASS);
  s.box([-.159, y - .007, -.053], [.085, y + .007, -.045], chalk);
}
