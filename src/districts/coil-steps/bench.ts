import { Shape } from '../../look/parts/shape';
import { BRASS, DARK, STEEL, WOOD, ENAMEL, painted, plain, can } from '../../look/things/make';
import type { Frame } from '../../zone/rooms/street/build';
import { bench, FORK } from './where';

const jacket = painted([.05, .27, .24], { grime: .43, wet: .55 });
const copper = plain([.78, .29, .082], { metal: .8, wet: .48 });
export const gauge = [-.28, 1.964, .286] as const;

// The shaft end is visible from the side. Above the keeper's side of
// the table, a second dial shows the same turn over a visitor's shoulder.
function repeater(s: Shape): void {
  s.at(gauge, 0, () => {
    s.tube([[.11, -1.105, 0], [.11, 0, 0], [.044, 0, 0]], .034, STEEL, 6);
    s.box([.066, -.494, -.059], [.156, -.406, .059], BRASS);
    s.tube([[.008, 0, 0], [.088, 0, 0]], .22, jacket, 18, true);
    s.tube([[0, 0, 0], [.009, 0, 0]], .193, DARK, 18, true);
    s.tube(Array.from({ length: 13 }, (_, i) => {
      const a = (i - 6) * FORK * Math.PI / 3;
      return [-.013, .208 * Math.cos(a), .208 * Math.sin(a)];
    }), .018, BRASS, 5);
    s.box([-.036, .184, -.017], [.054, .247, .017], ENAMEL);
    for (const z of [-.186, .186])
      s.box([-.007, -.018, z - .016], [.019, .018, z + .016], BRASS);
  });
}

export function needle(): Shape {
  const s = new Shape();
  s.box([-.028, -.059, -.023], [-.009, .163, .023], { ...ENAMEL, glow: .17 });
  s.tube([[-.045, 0, 0], [-.002, 0, 0]], .042, BRASS, 8, true);
  return s;
}

export function windingTable(f: Frame): void {
  const { x, y, z } = bench, { s, phone } = f;
  f.solid([x - .43, y, z - .69], [x + .43, y + 1.31, z + .53], false, true);
  s.at([x, y, z], 0, () => {
    repeater(s);
    for (const a of [-.35, .35]) for (const b of [-.58, .43])
      s.box([a - .04, 0, b - .04], [a + .04, .82, b + .04], DARK);
    s.box([-.39, .15, -.63], [.39, .2, .46], WOOD);
    s.box([-.43, .77, -.69], [.43, .864, .53], jacket, { top: WOOD });
    for (const a of [-.32, .32]) {
      s.box([a - .04, .86, -.17], [a + .04, 1.22, .15], jacket);
      s.box([a - .075, 1.14, -.07], [a + .075, 1.21, .07], BRASS);
    }
    s.tube([[-.428, 1.17, 0], [.42, 1.17, 0]], .045, STEEL, 8, true);
    // A brass fork stays on the housing when the barrel turns.
    for (const b of [-.073, .073]) s.tube([[-.317, 1.205, b], [-.317, 1.471, b], [-.47, 1.471, b], [-.47, 1.397, b]], .021, BRASS, 6);
    s.box([.25, .864, -.6], [.34, 1.33, -.36], jacket, { top: BRASS });
    s.tube([[.09, 1.283, -.431], [.33, 1.283, -.431]], .053, DARK, 6);
    s.tube(Array.from({ length: 25 }, (_, j) => [.12, 1.283 + .194 * Math.cos(j * Math.PI / 12), -.431 + .194 * Math.sin(j * Math.PI / 12)]), .012, BRASS, 6);
    for (const a of [-.25, .02, .26]) {
      can(s, [a, .2, .23], .113, .27, a > 0 ? copper : jacket, 12, WOOD);
      can(s, [a, .47, .23], .05, .04, WOOD, 12);
    }
    s.tube([[.36, .865, -.59], [.36, 1.81, -.59], [-.13, 1.81, -.59]], .022, STEEL, 6);
    can(s, [-.13, 1.62, -.59], .102, .14, plain([1, .67, .33], { glow: .55 }), 10);
    can(s, [-.13, 1.76, -.59], .16, .05, jacket, 10);
    s.lamp({ at: [-.13, 1.65, -.59], power: 2.2, reach: 3.3, kind: 'lamp', colour: [1, .67, .33], inside: true });
  });
}

export function spool(phone: boolean): Shape {
  const s = new Shape(), n = phone ? 12 : 20;
  for (const a of [-.24, .24]) s.tube([[a - .015, 0, 0], [a + .015, 0, 0]], .213, DARK, n, true);
  s.tube([[-.227, 0, 0], [.227, 0, 0]], .161, copper, n, true);
  for (let i = 0; i < 8; i++) {
    const a = -.204 + i * .056;
    s.tube([[a, 0, 0], [a + .025, 0, 0]], .166, i === 2 ? BRASS : copper, n);
  }
  s.tube([[-.439, 0, 0], [-.402, 0, 0]], .227, jacket, n, true);
  s.tube([[-.465, 0, 0], [-.439, 0, 0]], .057, BRASS, 8, true);
  s.box([-.448, .061, -.037], [-.402, .246, .037], { ...ENAMEL, glow: .16 });
  s.box([-.203, .162, -.016], [.205, .175, .016], ENAMEL);
  return s;
}

export function fan(): Shape {
  const s = new Shape();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, b = a + .19;
    s.tube([[0, .025 * Math.cos(a), .025 * Math.sin(a)], [0, .126 * Math.cos(b), .126 * Math.sin(b)]],
      .039, i ? jacket : ENAMEL, 7, true);
  }
  s.tube([[-.061, 0, 0], [.048, 0, 0]], .046, BRASS, 9, true);
  return s;
}
