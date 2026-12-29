// The scale over the flood slot and the brass treadle below it share a
// spring. At night the clerk locks the slot with a pair of sliding slats.
import { Matrix4 } from 'three/webgpu';
import type { Mover } from '../../../pages/parts/stage';
import { Shape } from '../../look/parts/shape';
import { BARE, CHINA, DARK, ENAMEL, RED_WOOD, STEEL, WOOD, dyed, painted } from '../../look/things/make';
import { imprint, tarnished } from '../../things/potters-shade';
import { here, pivot, plate, potter, TURN, yaw, type Balance } from './potters-shade-hours';

const ink = painted([.026, .14, .15], { wet: .44 });
const wax = dyed([.56, .047, .014], { wet: .39 });
// Keep the left jamb inboard of the return past the tied curtain.
const wide = .55;

export function fulcrum(s: Shape, phone: boolean): void {
  s.at([potter.x, potter.y, potter.z], TURN, () => {
    // Forked foot, pivot and face of the post box. Its back rests against
    // the counter. Keep the rods behind the beam through its entire swing.
    s.box([-.267, .811, .934], [.267, 1.17, 1.113], ink, { top: tarnished });
    s.box([-.21, .997, 1.11], [.21, 1.093, 1.122], tarnished);
    s.box([-.188, 1.021, 1.12], [.188, 1.066, 1.13], DARK);
    for (const k of [-1, 1]) {
      s.tube([[.198*k, 1.134, .951], [0, 1.569, .96]], .032, STEEL, 6);
      const x = k * (wide + .018);
      s.box([x - .027, .811, 1.126], [x + .027, 2.49, 1.17], WOOD);
      s.box([x - .031, 2.449, 1.08], [x + .031, 2.5, 1.168], STEEL);
      for (const y of [.95, 1.755, 2.408]) {
        s.box([x - .036, y, 1.114], [x + .036, y + .079, 1.18], tarnished);
        if (!phone) s.tube([[x, y + .038, 1.177], [x, y + .038, 1.188]], .012, STEEL, 6, true);
      }
    }
    s.tube([[0, 1.562, .951], [0, 1.562, 1.104]], .049, tarnished, 10, true);
    // The wire runs under the shoe. The two worn rails stop flush with
    // the plate. Their exposed tops never rise more than 15 mm.
    for (const k of [-1, 1]) {
      const edge = k * (plate.half + .02), z = plate.z + k * (plate.deep + .02);
      s.box([edge - .017, -.003, 1.548], [edge + .017, .015, 2.492], STEEL);
      s.box([-.666, -.003, z - .016], [.666, .015, z + .016], tarnished);
      s.box([k * .116 - .022, 0, 1.122], [k * .116 + .022, .012, 1.547], DARK);
    }
  });
}

function beam(): Shape {
  const s = new Shape();
  s.box([-.51, -.032, -.032], [.51, .032, .032], RED_WOOD, { top: tarnished });
  // Slip one clay weight out of the tie. A sealed letter balances it.
  imprint(s, [-.346, -.037, .052], 0, .131);
  s.box([.206, -.143, .03], [.495, .079, .061], CHINA, { bevel: .007 });
  s.tube([[.212, .071, .063], [.348, -.062, .063], [.49, .071, .063]], .01, ink, 5);
  s.tube([[.348, -.055, .063], [.348, -.055, .079]], .03, wax, 8, true);
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * .045;
    s.box([x - .004, i % 2 ? 0 : -.013, .032], [x + .004, .032, .036], ENAMEL);
  }
  return s;
}

function treadle(): Shape {
  const s = new Shape(), { half, deep } = plate;
  s.box([-half, -.004, -deep], [half, .011, deep], DARK, { bevel: .003 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = side * (.31 + i * .058), end = i % 3 ? .355 : .29;
      s.box([x - .015, .01, -end], [x + .015, .014, end], i % 3 ? STEEL : tarnished);
    }
  }
  s.tube([[-.244, .013, .091], [-.165, .013, .211], [.191, .013, .211], [.254, .013, .091],
    [-.244, .013, .091]], .006, tarnished, 4);
  s.tube([[-.168, .013, .021], [.027, .013, -.263], [.027, .013, .093]], .006, CHINA, 4);
  s.tube([[.031, .013, -.18], [.178, .013, .003], [.031, .013, .003]], .006, tarnished, 4);
  return s;
}

function slat(bottom: boolean): Shape {
  const s = new Shape();
  s.box([-wide, -.174, -.01], [wide, .174, .01], ink, { bevel: .006 });
  for (const y of [-.15, .15]) s.box([-wide, y - .014, .009], [wide, y + .014, .021], BARE);
  if (bottom) {
    s.box([-.11, -.126, .011], [.11, .146, .024], tarnished);
    s.box([-.028, -.065, .024], [.028, .056, .03], DARK);
  } else s.box([-.095, -.145, .011], [.095, -.084, .029], tarnished);
  return s;
}

export function levers(balance: Balance): Mover[] {
  const a = here(plate.x, 0, plate.z), slope = new Matrix4();
  const shutter = (bottom: boolean): Mover => {
    const p = here(0, 2.267, bottom ? 1.167 : 1.13);
    return { shape: slat(bottom), at(_, m) {
      const y = p.y - balance.shut * (bottom ? .889 : .538);
      m.makeRotationY(yaw).setPosition(p.x, y, p.z);
    } };
  };
  return [
    { shape: beam(), at(_, m) {
      m.makeRotationY(yaw).multiply(slope.makeRotationZ(balance.angle)).setPosition(pivot.x, pivot.y, pivot.z);
    } },
    { shape: treadle(), at(_, m) { m.makeRotationY(yaw).setPosition(a.x, a.y - balance.drop, a.z); } },
    shutter(false), shutter(true),
  ];
}
