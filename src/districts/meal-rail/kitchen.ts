// The scullery is a through counter, facing the grate where the lid comes back.
// A blue thumb stripe and a brass staple identify a bowl, even with the lamps out.
import type { Shape, V3 } from '../../look/parts/shape';
import { ball, bowl, BRASS, can, dye, INOX, p, plain, turned, wire } from '../../look/things/make';
import { BLUE, BRICK, FLAME, Frame, INK, IRON, JADE, MILK, PLANK, PLASTER, SHEET, SILK, WARM, WOOD } from './kit';
import { HIGH } from './site';

const CELADON = plain([.53, .76, .65], { wet: .85 });
const BROTH = plain([.59, .24, .054], { wet: .96 });
const TILE = p('tile-white', [1, .92, .76], { grime: .83, wet: .78 });
const DISH = plain([.83, .78, .63], { wet: .82 });

export function china(s: Shape, at: V3, full: boolean, sides = 12, rim = BLUE): void {
  const [x, y, z] = at;
  turned(s, at, [[.071, 0], [.076, .023], [.132, .066], [.165, .117], [.167, .139], [.151, .139],
    [.109, .066], [0, .025]], DISH, sides, { paints: [rim, DISH, DISH, rim, BRASS, CELADON, CELADON] });
  if (full) {
    can(s, [x, y + .103, z], .143, .006, BROTH, sides);
    s.tube([[x - .049, y + .11, z + .053], [x + .145, y + .174, z - .124]], .014, DISH, 6, true);
    ball(s, [x - .055, y + .113, z + .05], .045, DISH, 6, .31);
    for (let i = 0; i < 3; i++) s.box([x - .072 + .024 * i, y + .109, z - .097 + .025 * i], [x - .017 + .024 * i, y + .118, z - .072 + .025 * i], JADE);
  }
  // Staple through the cracked lip, its ends turned under.
  s.tube([[x - .023, y + .08, z + .145], [x - .023, y + .125, z + .166], [x + .023, y + .125, z + .166], [x + .023, y + .08, z + .145]], .007, BRASS, 4);
}

export function lamp(s: Shape, at: V3, big = false, spare = false): void {
  s.at(at, 0, () => {
    const radius = big ? .29 : .178, k = big ? 12 : 8;
    const shell = plain([.96, .51, .19], { glow: spare ? .16 : .31 }), low = plain([.68, .19, .049], { glow: .13 });
    turned(s, [0, 0, 0], [[0, -.18], [radius * .69, -.15], [radius, -.043], [radius, .125], [radius * .64, .226], [0, .235]], shell, k,
      { paints: [IRON, low, shell, low, IRON] });
    can(s, [0, .202, 0], radius * .72, .046, IRON, k);
    can(s, [0, -.18, 0], radius * .71, .032, BRASS, k);
    for (let j = 0; j < 4; j++) s.at([0, 0, 0], j * 90, () =>
      s.tube([[0, -.17, radius * .69], [0, -.042, radius + .007], [0, .12, radius + .007], [0, .216, radius * .69]], .011, IRON, 5));
    s.lamp({ at: [0, -.2, 0], kind: 'lamp', colour: WARM, power: big ? 38 : spare ? 6 : 21, reach: big ? 9.5 : spare ? 4 : 6.1, ...(spare && { spare: true }) });
  });
}

export function scullery(f: Frame): void {
  const { s, phone } = f, h = HIGH;
  // Wall, sill and a short opening to walk through at the west side.
  f.block([57.7, h, -4.54], [66.7, h + 3.2, -4.33], PLASTER, false, true);
  f.block([59, h, -3.63], [65.94, h + .88, -2.81], BRICK, false, true, WOOD);
  f.block([57.7, h + 3.16, -4.65], [66.7, h + 3.31, -1.85], SHEET, true, true);
  for (const x of [57.86, 66.5]) f.block([x - .069, h, -2.59], [x + .069, h + 3.16, -2.45], JADE);
  s.at([57.7, h, -4.33], 0, () => {
    s.box([.16, .07, .004], [8.82, 2.17, .067], TILE);
    for (const i of [0, 1, 2]) {
      const x = .34 + i * 2.9;
      s.box([x, 1.58, .085], [x + 2.54, 2.85, .18], WOOD);
      s.box([x + .065, 1.62, .18], [x + 2.475, 2.79, .193], i === 1 ? BLUE : IRON);
      for (let j = 0; j < 6; j++) {
        const a = x + .107 + .396 * j;
        s.box([a, 1.7, .192], [a + .355, 2.747, .2], plain(j % 3 === i ? [.4, .21, .09] : [.153, .123, .085], { glow: j % 3 === i ? .095 : .034 }));
        if (j % 2 && !phone) s.box([a + .08, 1.65, .207], [a + .21, 1.93, .239], MILK);
      }
      s.box([x - .045, 1.53, .012], [x + 2.595, 1.61, .45], PLANK, { top: BRASS });
    }
    // Pairs of bowls separated by a single hanging sample.
    s.box([1.15, .88, .61], [8.36, .943, 1.596], WOOD, { top: PLANK });
    s.box([1.133, .884, 1.596], [8.377, .933, 1.616], BRASS);
    for (let i = 0; i < 5; i++) {
      const x = 3.73 + i * .41;
      china(s, [x, .944, 1.255 + Math.sin(i * 4) * .074], i === 0, phone ? 7 : 11, i % 2 ? BLUE : FLAME);
    }
    for (let j = 0; j < 3; j++) {
      const x = 1.67 + j * .59;
      can(s, [x, .943, 1.14], .272, .28, IRON, 12, INOX);
      bowl(s, [x, 1.19, 1.14], .289, .098, BRASS, BROTH, 12);
      if (j !== 1) {
        turned(s, [x, 1.285, 1.14], [[.287, 0], [.24, .021], [.074, .067], [0, .067]], INOX, 12);
        can(s, [x, 1.347, 1.14], .051, .043, WOOD, 7);
      }
    }
    for (let i = 0; i < 8; i++) {
      const x = 6.24 + .422 * (i % 4), y = i < 4 ? .96 : 1.61, z = i < 4 ? .989 : .276;
      can(s, [x, y, z], .14, .245 + .018 * (i % 3), i % 3 ? CELADON : BLUE, phone ? 6 : 9, WOOD);
      s.box([x - .069, y + .044, z + .13], [x + .069, y + .202, z + .142], i === 5 ? SILK : MILK);
    }
    for (const x of [.17, 2.82, 5.95, 8.81]) {
      s.box([x - .055, 2.95, -.12], [x + .055, 3.154, 2.52], JADE);
      s.tube([[x, 2.41, .097], [x, 3, 1.15]], .052, IRON, 6);
    }
    // Split curtains catch the light on both faces. Shelves and wiring continue around the back.
    for (let i = 0; i < 10; i++) {
      const x = .125 + .885 * i, y = 2.546 - Math.sin(i * 1.58) * .043;
      s.box([x, y, 2.311], [x + .849, 3.16, 2.335], dye(i === 6 ? FLAME : BLUE, .94 + .045 * (i % 3)));
      s.box([x, y + .041, 2.306], [x + .849, y + .079, 2.34], MILK);
      if (i !== 6) s.tube([[x + .43, y + .261, 2.338], [x + .43, y + .261, 2.36]], .127, MILK, 9, true);
    }
    for (const x of [1.08, 7.88]) {
      s.tube([[x, 3.11, 2.15], [x, 2.579, 2.15]], .018, IRON, 6);
      lamp(s, [x, 2.37, 2.15]);
    }
    s.tube([[.15, .11, -.27], [.15, 2.97, -.27], [8.65, 2.97, -.27], [8.65, .046, -.27]], .078, JADE, 7);
    for (let i = 0; i < 9; i++) {
      s.box([i + .21, 2.86, -.373], [i + .319, 3.069, -.17], IRON);
      s.box([i + .13, 3.317, -.32], [i + .191, 3.393, 2.49], JADE);
    }
    s.tube([[4.36, 3.15, 2.21], [4.36, 1.905, 2.21]], .014, FLAME, 6);
    s.tube([[4.21, 1.68, 2.21], [4.36, 1.932, 2.21], [4.51, 1.68, 2.21]], .012, BRASS, 6);
    china(s, [4.36, 1.59, 2.21], false);
    // Deliberately return the water to the drain instead of ending a pipe in the air.
    s.tube([[7.79, .39, 1.53], [7.79, .125, 1.69], [8.31, .125, 1.69], [8.31, .018, 1.69]], .044, IRON, 7);
    for (let i = 0; i < 8; i++) s.box([7.98 + .089 * i, .012, 1.52], [8.034 + .089 * i, .023, 1.97], IRON);
    wire(s, [.12, 2.91, -.29], [8.75, 2.91, -.29], .48, .018, INK);
  });
}
