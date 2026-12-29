// A return fits the narrow ledge outside a service door, even on the
// smallest bay. Its origin is the top of the shelf under its own weight.
import type { Shape } from '../../../look/parts/shape';
import { BRASS, CHINA, DARK, PAPER, RED_WOOD, WOOD, can, painted, plain } from '../../../look/things/make';
import type { Delivery } from './actions';

const red = painted([.56, .081, .031]), blue = plain([.056, .231, .22]), rice = plain([.64, .45, .25]);
export function parcel(s: Shape, item: Delivery): void {
  switch (item) {
    case 'tea':
      s.box([-.226, 0, -.087], [.226, .02, .087], RED_WOOD);
      for (const x of [-.14, 0, .14]) {
        can(s, [x, .02, 0], .053, .069, CHINA, 10, WOOD);
        can(s, [x, .065, 0], .055, .008, blue, 10);
      }
      break;
    case 'cake':
      for (const x of [-.115, .115]) {
        can(s, [x, 0, 0], .102, .025, PAPER, 12);
        can(s, [x, .025, 0], .089, .042, rice, 12);
        can(s, [x, .067, 0], .069, .009, red, 8);
      }
      break;
    case 'scales':
      for (const x of [-.14, 0, .14]) {
        s.box([x - .066, 0, -.089], [x + .066, .165, .089], x ? rice : PAPER);
        s.box([x - .014, 0, -.092], [x + .014, .171, .093], x ? red : blue);
      }
      break;
    case 'drawers':
      s.box([-.157, 0, -.105], [.157, .119, .105], WOOD);
      s.box([-.162, .119, -.109], [.162, .143, .109], RED_WOOD);
      s.box([-.064, .05, .105], [.064, .097, .116], BRASS);
      s.tube([[0, .075, .116], [.049, .039, .118], [.032, .007, .119]], .007, red, 5);
      break;
    case 'paper':
      for (const x of [-.11, .11]) {
        const y = x < 0 ? .14 : .092;
        s.box([x - .032, 0, -.068], [x + .032, .055, .068], red);
        for (const k of [-1, 1]) s.tube([[x, .031, -.057], [x + k * .057, y, .009], [x + k * .084, y + .024, .055]],
          .027, PAPER, 4, true);
      }
      break;
    case 'song':
      for (const x of [-.104, .104]) {
        can(s, [x, 0, 0], .086, .185, rice, 10, DARK);
        for (let j = 0; j < 5; j++) can(s, [x, .025 + j * .034, 0], .09, .012, WOOD, 10);
        can(s, [x, .19, 0], .084, .02, jade, 10);
      }
      break;
    case 'dice':
      s.box([-.196, 0, -.093], [.196, .023, .093], blue);
      can(s, [-.096, .023, 0], .071, .161, RED_WOOD, 10, BRASS);
      for (const x of [.03, .109]) {
        s.box([x, .023, -.023], [x + .064, .087, .041], CHINA);
        s.box([x + .025, .049, .041], [x + .041, .064, .043], red);
      }
      break;
    case 'plate':
      s.box([-.173, 0, -.079], [.173, .044, .079], DARK);
      s.box([-.148, .044, -.034], [.148, .248, -.026], PAPER);
      s.box([-.135, .055, -.026], [.135, .232, -.023], blue);
      for (const x of [-.055, 0, .055]) s.box([x - .018, .062, -.023], [x + .018, x ? .152 : .13, -.019], CHINA);
      break;
  }
}
const jade = painted([.136, .247, .214]);
