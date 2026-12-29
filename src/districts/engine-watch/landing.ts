import { hash2 } from '../../core/rng';
import type { Shape } from '../../look/parts/shape';
import { BRASS, bowl, can, cloth, dye, hung, turned } from '../../look/things/make';
import type { Frame } from '../meal-rail/kit';
import { COPPER, OXIDE, PAPER, PLANK, POST, RED, ROPE, SLATE, STEEL, TEAL, TILE, TIN, ZINC, lamp } from './materials';
import { LOWER, ROOF, SHOP, STAIR } from './site';

/** Stop each course at the actual stair cut. A lip of bleached tile runs along the drain. */
function flags(f: Frame, x0: number, x1: number, z0: number, z1: number, y: number, courses: number): void {
  const { wet } = f, step = (z1 - z0) / courses;
  for (let k = 0; k < courses; k++) {
    const z = z0 + k * step;
    for (let i = 0, x = x0; x < x1; i++) {
      const c = hash2(i + Math.floor(x0), k + 263);
      const to = Math.min(x1, x + 1.18 + c * .79 + (i || k % 2 ? 0 : .48));
      const end = x1 - to < .51 ? x1 : to;
      const face = dye(SLATE, .85 + c * .26);
      wet.box([x, y - .01, z], [end - .006, y + .014, z + step - .006], face,
        { skip: 'xXyzZ', shift: c * 5 });
      x = end;
    }
  }
}

export function landing(f: Frame): void {
  const { s, wet } = f, y = ROOF;
  flags(f, -215.51, -183.53, -128.06, -123.68, y, 5);
  flags(f, -215.51, STAIR.top - .01, -131.86, -128.06, y, 4);
  flags(f, -199.5, -183.53, -131.86, -128.06, y, 4);
  flags(f, STAIR.foot + .02, -183.53, -131.86, -123.69, LOWER, 7);
  for (let j = 0; j < 16; j++) {
    const a = -215.51 + j * 2;
    wet.box([a, y + .014, -124.02], [a + 1.987, y + .032, -123.69], j % 5 === 2 ? ZINC : TILE, { skip: 'y' });
    wet.box([a, y + .014, -124.11], [a + 1.991, y + .023, -124.03], STEEL, { skip: 'y' });
    if (j % 3 === 1) for (let i = 0; i < 6; i++) {
      const x = a + .1 + i * .062;
      s.box([x, y + .016, -124.121], [x + .032, y + .034, -124.01], ZINC, { skip: 'y' });
    }
    // Coping on the existing long parapet, bleached where it faces the sun.
    wet.box([a, y + .891, -123.71], [a + 1.99, y + .924, -123.28], dye(TILE, 1.2 + j % 3 * .07));
    if (j % 4 === 0) {
      s.box([a + .1, y, -123.709], [a + .32, y + .92, -123.67], TIN);
      s.box([a + .1, y + .91, -123.715], [a + .32, y + .94, -123.27], TIN);
    }
  }

  // Replace the worn part of the walk with oak, running into both open doors.
  for (let j = 0; j < 6; j++) {
    const z = -127.99 + j * .262;
    let lo = -199.25 - j % 2 * .3;
    for (let i = 0; i < 4; i++) {
      const hi = lo + 1.89 + hash2(142 + j, i) * .44;
      s.box([lo, y + .014, z], [hi - .008, y + .037, z + .257], dye(PLANK, .81 + hash2(j, i) * .36), { skip: 'y' });
      if (!f.phone) for (const x of [lo + .044, hi - .052]) can(s, [x, y + .036, z + .12], .013, .005, STEEL, 5);
      lo = hi;
    }
  }
  for (const x of [SHOP.east, SHOP.west]) s.box([x - .081, y + .024, -128.15], [x + .081, y + .046, -126.35], BRASS);
  for (const x of [-212.86, -212.47, -186.4, -186.01]) {
    const h = x < -200 ? y : LOWER;
    for (const z of [-131.21, -128.98]) s.box([x, h + .014, z], [x + .152, h + .034, z + .54], x === -212.47 || x === -186.4 ? PAPER : OXIDE);
  }
  // Worn protective noses go on the real 59 treads, including the flight below the shop floor.
  for (let i = 0; i < STAIR.steps; i++) {
    const x = STAIR.foot + (STAIR.top - STAIR.foot) * i / STAIR.steps;
    const h = LOWER + 10 * (i + 1) / STAIR.steps;
    const trim = i % 5 === 3 ? OXIDE : i % 5 === 4 ? PAPER : TIN;
    wet.box([x - .066, h, STAIR.north + .028], [x, h + .015, STAIR.south - .028], trim, { skip: 'y' });
    wet.box([x - .02, h - .14, STAIR.north + .028], [x + .009, h, STAIR.south - .028], trim, { skip: 'xyYzZ' });
  }
  // Three pools down the flight. The highest is seen through the whistle shutter.
  for (const x of [-210.4, -201.85, -191.18]) {
    const h = LOWER + (STAIR.foot - x) * .4, z = -131.77;
    s.tube([[x, h + .18, -131.88], [x, h + .18, z], [x, h + 2.49, z], [x, h + 2.49, -131.19]], .043, STEEL, 7);
    s.tube([[x, h + 2.02, z], [x, h + 2.47, -131.31]], .021, COPPER, 5);
    lamp(s, [x, h + 2.29, -131.19], x > -200, 4.65);
  }
  // Spare hand sheave and a hook for the returned gauntlets at the foot. Keep the next stair clear.
  f.block([-185.78, LOWER, -125.64], [-184.46, LOWER + .86, -124.86], TIN);
  s.box([-185.85, LOWER + .85, -125.704], [-184.39, LOWER + .928, -124.82], PLANK);
  for (const x of [-185.65, -184.55]) s.box([x, LOWER + .9, -125.02], [x + .07, LOWER + 2.36, -124.95], OXIDE);
  s.box([-185.76, LOWER + 2.31, -125.51], [-184.37, LOWER + 2.39, -124.84], TIN);
  lamp(s, [-185.06, LOWER + 2.11, -125.38], true);
  s.box([-185.47, LOWER + .93, -125.57], [-184.91, LOWER + .96, -125.14], TEAL);
  turned(s, [-184.7, LOWER + .93, -125.31], [[.155, 0], [.15, .038], [.115, .05], [.115, .109], [.149, .115], [.15, .15], [0, .15]], BRASS, 11);
}

export function cup(s: Shape, x: number, y: number, z: number): void {
  bowl(s, [x, y, z], .079, .084, TEAL, PAPER, 10);
  can(s, [x, y + .059, z], .069, .005, COPPER, 10);
  can(s, [x + .124, y, z + .065], .071, .016, PAPER, 9, TEAL);
  can(s, [x + .124, y + .016, z + .065], .019, .017, PAPER, 7);
}

/** A quiet table tucked against the south wall. Its canopy leaves the sunset edge in view. */
export function tea(f: Frame): void {
  const { s } = f, y = ROOF;
  const left = -205.84, right = -201.73, lip = -125.7, back = -123.89;
  for (const x of [left + .14, right - .14]) {
    f.block([x - .069, y, back - .07], [x + .069, y + 2.712, back + .07], POST);
    s.tube([[x, y + 1.52, back], [x, y + 2.43, lip + .27]], .055, POST, 6);
    s.tube([[x, y + 2.424, lip], [x, y + 2.643, back]], .055, TIN, 7);
    s.tube([[x, y + 2.66, back], [x, y + 2.732, back - .06], [x, y + 2.48, lip]], .021, ROPE, 6);
  }
  s.tube([[left, y + 2.42, lip], [right, y + 2.42, lip]], .046, OXIDE, 8);
  cloth(s, (u, v) => [left + (right - left) * u,
    y + 2.47 + .218 * v - .21 * v * (1 - v) - .05 * Math.sin(Math.PI * u), lip + (back - lip) * v],
    14, 6, TEAL, { stripes: PAPER });
  hung(s, [left, right], y + 2.422, .185, lip, TEAL, { seed: 7, stripes: PAPER, folds: 9 });
  hung(s, [right - .71, right - .09], y + 2.362, .223, lip - .012, RED, { seed: 2 });
  f.block([-205.35, y, -125.37], [-202.18, y + .78, -124.53], POST, false, false, PLANK);
  for (const x of [-204.93, -204.42, -203.6, -203.04]) cup(s, x, y + .78, -125.14);
  can(s, [-202.52, y + .781, -124.96], .158, .239, TIN, 12, BRASS);
  s.tube([[-202.68, y + .947, -124.96], [-202.68, y + 1.169, -124.96], [-202.36, y + 1.169, -124.96], [-202.36, y + .947, -124.96]], .016, POST, 6);
  s.tube([[-204.17, y + 2.676, back], [-204.17, y + 2.49, lip], [-204.17, y + 2.36, lip]], .027, STEEL, 6);
  lamp(s, [-204.17, y + 2.16, lip]);
}
