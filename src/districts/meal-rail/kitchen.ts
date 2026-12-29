// The scullery is a through counter, facing the grate where the lid comes back.
// A blue thumb stripe and a brass staple identify a bowl, even with the lamps out.
import type { Shape, V3 } from '../../look/parts/shape';
import { ball, bowl, BRASS, can, cloth, dye, hung, INOX, p, plain, turned, wire } from '../../look/things/make';
import { BLUE, BRICK, FLAME, Frame, INK, IRON, JADE, MILK, PLANK, PLASTER, SHEET, SILK, WARM, WOOD } from './kit';
import { HIGH } from './site';

const CELADON = plain([.53, .76, .65], { wet: .85 });
const BROTH = plain([.59, .24, .054], { wet: .96 });
const TILE = p('tile-white', [1, .92, .76], { grime: .83, wet: .78 });
const DISH = plain([.83, .78, .63], { wet: .82 });
const RICE = plain([.94, .86, .61], { wet: .29 });
const SOOT = p('metal-flaking', [.34, .298, .213], { grime: .95 });

/** Cut and glazed window slots. Between them the cook keeps the last few bills on hooks. */
function bills(s: Shape, x: number, i: number, phone: boolean): void {
  s.box([x, 1.58, .061], [x + 2.54, 2.85, .18], WOOD);
  s.box([x + .065, 1.62, .18], [x + 2.475, 2.79, .193], i === 1 ? BLUE : IRON);
  for (let j = 0; j < 6; j++) {
    const a = x + .107 + .396 * j, warm = j % 3 === i;
    const tint = plain(warm ? [.406, .216, .088] : [.095, .089, .079], { glow: warm ? .074 : .017 });
    s.box([a, 1.7, .192], [a + .355, 2.747, .2], tint);
    for (const y of [1.976, 2.566]) s.box([a - .024, y, .201], [a + .382, y + .018, .215], WOOD);
    if (warm && i !== 2 && !(i === 1 && j >= 2 && j < 5)) {
      const paper = j === 3 ? SILK : RICE;
      const bottom = 1.774 + (j % 4) * .041;
      s.tube([[a + .133, 2.565, .21], [a + .133, 2.565, .273], [a + .133, 2.601, .273]], .009, BRASS, 4);
      s.box([a + .04, bottom, .245], [a + .239, 2.582, .255], paper);
      s.box([a + .044, bottom + .02, .255], [a + .104, bottom + .093, .261], j === 3 ? RICE : SILK);
      for (let k = 0; k < (phone ? 4 : 7); k++) {
        const b = 2.439 - k * .064;
        s.box([a + .059, b, .255], [a + .082 + .039 * ((j + k) % 4), b + .019, .262], INK);
      }
    }
  }
  s.box([x - .045, 1.53, .012], [x + 2.595, 1.61, .45], PLANK, { top: BRASS });
  for (const a of [x + .163, x + 2.36]) s.tube([[a, 1.23, .043], [a, 1.534, .37]], .026, IRON, 5);
  if (i === 2) return;
  for (let j = 0; j < (i ? 4 : 2); j++) china(s, [x + .365 + .43 * j, 1.61, .292], false, phone ? 6 : 9);
}

function pot(s: Shape, i: number, phone: boolean): void {
  const x = 6.168 + .448 * (i % 4) + .017 * Math.sin(i), y = i < 4 ? .943 : 1.61;
  const z = i < 4 ? 1.139 + .108 * Math.cos(2 * i) : .319;
  const h = .204 + .039 * (i % 3), r = .116 + .013 * (i % 4);
  const glaze = [CELADON, BLUE, BRICK, DISH][(i + Math.floor(i / 4)) % 4];
  const sides = phone ? 7 : 10;
  turned(s, [x, y, z], [[r * .79, 0], [r, .032], [r, h * .7], [r * .754, h * .9], [r * .809, h], [0, h]], glaze, sides,
    { paints: [WOOD, glaze, glaze, BRASS, WOOD] });
  can(s, [x, y + h, z], r * .3, .034, WOOD, sides);
  // Dark grains, red chilli or a pale slice, for anyone who cannot read the price slips.
  const q = i % 3;
  s.box([x - .059, y + .038, z + r - .014], [x + .059, y + .139, z + r + .003], q === 2 ? BLUE : RICE);
  if (q === 0) {
    for (const u of [-.025, .025]) s.tube([[x + u, y + .089, z + r], [x + u, y + .089, z + r + .008]], .019, INK, 6, true);
  } else s.tube([[x - .032, y + .067, z + r + .009], [x + .012, y + .088, z + r + .009], [x + .022, y + .118, z + r + .009]], .014, q === 1 ? SILK : MILK, 6);
}

function utensils(s: Shape, phone: boolean): void {
  for (let i = 0; i < 6; i++) {
    const x = 1.368 + i * 1.133;
    s.box([x, .076, 1.522], [x + 1.057, .842, 1.552], i === 1 ? SOOT : WOOD);
    for (let j = 0; j < (phone ? 3 : 6); j++) {
      const u = j * (phone ? .326 : .163);
      s.box([x + .047 + u, .143, 1.55], [x + .044 + u + (phone ? .305 : .146), .663, 1.568], i >= 3 ? JADE : PLANK);
    }
    s.tube([[x + .392, .736, 1.536], [x + .392, .736, 1.606], [x + .667, .736, 1.606], [x + .667, .736, 1.536]], .016, BRASS, 5);
  }
  const x = 5.877;
  can(s, [x, .943, 1.201], .104, .209, BLUE, 9, INK);
  for (let i = 0; i < (phone ? 7 : 14); i++) {
    const a = i * 2.432;
    s.tube([[x + .047 * Math.cos(a), 1.092, 1.201 + .047 * Math.sin(a)],
      [x + .123 * Math.cos(a), 1.302 + .043 * Math.sin(2 * a), 1.201 + .127 * Math.sin(a)]], .011, i % 3 ? WOOD : SILK, 5, true);
  }
  // The ladles hook around the rail at each end of the pot rack.
  s.tube([[.43, 1.427, .067], [.43, 1.427, .284], [4.787, 1.427, .284], [4.787, 1.427, .067]], .027, JADE, 6);
  for (const a of [.673, .924, 1.166, 3.698, 4.12, 4.526]) {
    s.tube([[a, 1.372, .239], [a, 1.49, .255], [a, 1.49, .332], [a, 1.153, .354]], .013, WOOD, 5);
    ball(s, [a, 1.125, .362], a < 2 ? .079 : .104, a === 4.12 ? BRASS : INOX, 7, 1.15);
  }
  hung(s, [3.145, 3.614], .945, .412, 1.643, BLUE, { folds: 2, stripes: CELADON, seed: 3, deep: .019, flare: .024 });
  s.box([3.141, .943, 1.321], [3.618, .956, 1.649], BLUE);
}

/** An indigo split curtain. The interrupted bowl stamp and the two brass patches mimic the
 * repaired lip the cook asks the player to find. */
function split(s: Shape, i: number, phone: boolean): void {
  const x = .125 + .885 * i, y = 2.546 - Math.sin(i * 1.58) * .043;
  const at = (u: number, v: number): V3 => [
    x + u * .849 + .024 * v * Math.sin(i + v), 3.16 + (y - 3.16) * v - .022 * Math.sin(u * Math.PI),
    2.318 + .042 * Math.sin(13.5 * u + .86 * v + i) * (.41 + v * .59) + v * v * .042,
  ];
  const count = phone ? 6 : 11;
  cloth(s, at, count, phone ? 3 : 5, dye(i === 6 ? FLAME : BLUE, .94 + .045 * (i % 3)));
  s.tube(Array.from({ length: count + 1 }, (_, j) => at(j / count, .866)), .013, MILK, 4);
  const ink = (u: number, v: number): V3 => {
    const [a, b, c] = at(u, v); return [a, b, c + .012];
  };
  s.tube([ink(.324, .493), ink(.376, .623), ink(.461, .682), ink(.583, .682), ink(.669, .609), ink(.707, .493)], .016, RICE, 5);
  s.tube([ink(.306, .472), ink(.523, .472), ink(.706, .472)], .016, RICE, 5);
  for (const u of [.45, .584]) s.tube([ink(u, .409), ink(u + .033, .33), ink(u, .241)], .012, i === 6 ? BRASS : RICE, 4);
}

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
    for (let i = 0; i < 3; i++) bills(s, .34 + i * 2.9, i, phone);
    // The vanes turn on this spindle, driven by the draft over the pots.
    s.tube([[4.51, 2.267, .201], [4.51, 2.267, .263]], .349, SOOT, 16, true);
    for (let j = -2; j <= 2; j++) {
      const x = 4.51 + .129 * j, h = Math.sqrt(.343 ** 2 - (.129 * j) ** 2);
      s.tube([[x, 2.267 - h, .23], [x, 2.267 - h, .407], [x, 2.267 + h, .407], [x, 2.267 + h, .23]], .011, WOOD, 5);
    }
    utensils(s, phone);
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
      if (j === 0) {
        turned(s, [x, 1.285, 1.14], [[.287, 0], [.24, .021], [.074, .067], [0, .067]], INOX, 12);
        can(s, [x, 1.347, 1.14], .051, .043, WOOD, 7);
      }
    }
    for (let i = 0; i < 8; i++) pot(s, i, phone);
    for (const x of [.17, 2.82, 5.95, 8.81]) {
      s.box([x - .055, 2.95, -.12], [x + .055, 3.154, 2.52], JADE);
      s.tube([[x, 2.41, .097], [x, 3, 1.15]], .052, IRON, 6);
    }
    // Split curtains catch the light on both faces. Shelves and wiring continue around the back.
    s.tube([[.075, 3.133, 2.319], [8.921, 3.133, 2.319]], .039, WOOD, 6);
    for (let i = 0; i < 10; i++) split(s, i, phone);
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
