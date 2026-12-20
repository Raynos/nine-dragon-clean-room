// Qiao's table is on a clear line from the Square. Tall windows pick out a
// second, colder axis across the room. The stair connects the gallery from
// inside. Leave a path behind the cook and room to fight on both sides.
import { SQUARE_Y as F } from '../../ground/atlas';
import type { Build, Face } from '../build';
import { X, Z, foot, line, pendant, piece, pipes, shop, sign, supper, yaw } from './streets';

function windows(b: Build, f: Face, low: number, high: number) {
  const mid = (low + high) / 2;
  b.on(f, 'wood', [low, high], [F, F + 1.1], [.04, .19]);
  b.on(f, 'trim', [low - .07, high + .07], [F + 1.09, F + 1.16], [.05, .49]);
  b.on(f, 'mint', [low, high], [F + 1.16, F + 4.3], [.04, .11], { soft: true });
  b.on(f, 'pale', [low, high], [F + 3.18, F + 4.27], [.11, .13], { soft: true });
  for (let u = low; u < high - .34; u += .22) {
    const h = F + 1.42 + .41 * Math.sin(u * 2.2);
    b.on(f, 'trim', [u, u + .21], [F + 1.15, h + .39], [.115, .132], { soft: true });
  }
  // The upper slats catch stripes of reflected sky, leaving the face in front legible.
  for (let i = 0; i < 6; i++) {
    const y = F + 3.32 + i * .16;
    b.on(f, 'wood', [low, high], [y, y + .046], [.13, .23], { soft: true });
  }
  for (let i = 0; i <= 6; i++) {
    const x = low + (high - low) * i / 6;
    b.on(f, 'dark', [x - .037, x + .037], [F + 1.16, F + 4.3], [.09, .2], { soft: true });
  }
  for (const y of [1.84, 3.18, 3.82, 4.26]) b.on(f, 'dark', [low, high], [F + y, F + y + .05], [.1, .19], { soft: true });
  b.on(f, 'red', [low - .21, high + .21], [F + 4.24, F + 4.6], [.04, .41], { soft: true });
  // Coins on the red cords of the blessing.
  for (const u of [low + .19, high - .19]) {
    b.on(f, 'red', [u - .021, u + .021], [F + 2.84, F + 4.3], [.25, .29], { soft: true });
    b.on(f, 'gold', [u - .09, u + .09], [F + 2.91, F + 3.04], [.25, .29], { soft: true });
  }
  piece(b, 'street-wire', foot(f, mid - .5, 4.64, .1), yaw(f), [2, .1, 0]);
}

function galley(b: Build) {
  const north = X(-65.89, 1), south = X(-54.21, -1);
  b.box('slab', [-10.1, 3.05], [F + 4.38, F + 4.66], [-66, -54]);
  b.box('trim', [-10.2, -9.95], [F + 3.55, F + 4.5], [-66, -54]);
  for (const x of [-9.6, -6.15, -2.62, 1.87]) {
    b.box('metal', [x - .07, x + .07], [F + 3.95, F + 4.4], [-66, -54]);
    for (const z of [-63.41, -57.41]) pendant(b, [x, 3.54, z], 'cool', .46, 21);
  }
  for (const f of [north, south]) {
    pipes(b, f, -9.89, 2.88, 0, 3.62);
    b.on(f, 'mint', [-9.7, 2.86], [F, F + 2.16], [.03, .11], { soft: true });
    b.on(f, 'metal', [-9.3, 2.73], [F + 1.81, F + 1.87], [.1, .49], { soft: true });
    for (let i = 0; i < 28; i++) {
      const x = -9.17 + .4 * i, z = f.at + f.out * .33;
      b.drum(i % 2 ? 'pale' : 'red', x, [F + 1.87, F + 2 + (i % 3) * .06], z, .112, { soft: true });
    }
    b.on(f, 'metal', [-9.36, f === north ? .71 : 2.54], [F, F + .86], [.02, 1.22]);
    b.on(f, 'pale', [-9.46, f === north ? .81 : 2.64], [F + .86, F + .93], [.02, 1.32]);
    for (const x of [-8.7, -7.32, -3.9, -2.59, -.45]) {
      const z = f.at + f.out * .69;
      b.drum('dark', x, [F + .93, F + 1.28], z, .4, { soft: true });
      b.drum('metal', x, [F + 1.24, F + 1.29], z, .426, { soft: true });
      b.drum('ochre', x, [F + 1.29, F + 1.294], z, .37, { soft: true });
    }
  }
  b.box('metal', [-7.37, -2.82], [F, F + .94], [-60.36, -59.55]);
  b.box('wood', [-7.42, -2.79], [F + .94, F + .99], [-60.41, -59.5]);
  for (const x of [-6.82, -4.81, -3.45]) {
    b.drum('wood', x, [F + .99, F + 1.04], -59.98, .31, { soft: true });
    b.drum('plant', x, [F + 1.04, F + 1.2], -59.91, .13, { soft: true });
  }
  // Enamel door at the foot of the two-flight escape.
  const end = Z(2.96, -1);
  for (const z of [-65.93, -62.67]) b.on(end, 'pale', [z - .13, z + .13], [F, F + 3.81], [-.16, .16]);
  b.on(end, 'pale', [-66, -62.56], [F + 3.26, F + 3.81], [-.16, .16]);
  b.on(end, 'jade', [-64.85, -63.74], [F + 3.34, F + 3.7], [.15, .18], { soft: true });
  b.on(end, 'pale', [-62.59, -61.37], [F, F + 3.23], [.01, .13]);
  b.on(end, 'dark', [-62.3, -61.65], [F + 1.43, F + 2.39], [.13, .15], { soft: true });
  sign(b, end, -61.1, 1.97, 'hot-soup', 1.1);
}

export function noodleHouse(b: Build) {
  b.plate('wood', [-42.23, -9.86], F + 7.11, [-72.14, -48], .25, [[[-18.69, -15.31], [-54.8, -48]]]);
  for (const z of [-71.63, -67.27, -62.9, -58.42, -54.12, -49.56]) {
    const clear = z > -55 ? [[-42.16, -18.69], [-15.31, -10]] as const : [[-42.16, -10]] as const;
    for (const span of clear) {
      b.box('red', span, [F + 6.23, F + 6.88], [z - .18, z + .18]);
      b.box('ochre', span, [F + 6.22, F + 6.31], [z - .21, z + .21], { soft: true });
    }
    if (z < -69) continue;
    for (const x of [-38, -31.3, -24.6, -12.55]) pendant(b, [x, 4.19, z], x < -35 ? 'cool' : 'warm', 2.1, 27, 7.6);
  }
  // This side is the only upstairs opening into the gallery.
  b.box('slab', [-42, -18.75], [F + 4.49, F + 6.89], [-48.04, -47.68]);
  b.box('slab', [-15.25, -10], [F + 4.49, F + 6.89], [-48.04, -47.68]);
  for (const side of [[-42, -18.62], [-15.38, -10]] as const) b.box('trim', side, [F + 6.86, F + 9.64], [-48.11, -47.94]);
  b.box('trim', [-18.62, -15.38], [F + 8.8, F + 9.64], [-48.11, -47.94]);
  for (const x of [-35.24, -20.4]) {
    for (const z of [-67.27, -54.12]) {
      b.drum('slab', x, [F, F + .58], z, .45);
      b.drum('red', x, [F + .58, F + 6.5], z, .3);
      b.drum('ochre', x, [F + 4.94, F + 5.41], z, .39, { soft: true });
      sign(b, Z(x, -1), z, 1.59, x < -30 ? 'couplet-a' : 'couplet-b', 3.05);
    }
    b.box('dark', [x - .14, x + .14], [F + 5.75, F + 6.51], [-71.9, -48.1]);
  }
  for (const x of [-38.06, -30.18, -22.3, -14.42]) shop(b, X(-68.31, 1), x, 0, 7.67, x < -35 ? 'tea' : x < -26 ? 'noodles' : x < -19 ? 'produce' : 'tea');
  for (const z of [-71.48, -65.68, -59.91]) windows(b, Z(-41.95, 1), z, z + 5.06);
  windows(b, Z(-10.03, -1), -71.56, -66.49);
  windows(b, Z(-10.03, -1), -53.61, -48.5);
  for (const x of [-39.38, -33.07, -19.53, -13.46]) windows(b, X(-48.04, -1), x - 2.28, x + 2.28);
  for (const x of [-38, -32.77, -27.15, -21.64, -13]) {
    for (const z of [-64.36, -58.2, -54.32]) {
      if (x > -20 && z > -58 || x === -27.15 && z === -54.32) continue;
      if (x === -27.15 && z === -58.2) {
        b.table(x, F, z, .74);
        piece(b, 'street-meal', [x, F, z], 0, [1.5, 1, 1.5]);
      } else supper(b, x, 0, z, .61);
    }
  }
  line(b, [-35.24, 4.78, -54.12], [-20.4, 4.78, -54.12], 6);
  line(b, [-35.24, 4.78, -67.27], [-20.4, 4.78, -67.27], 8);
  b.pot(-41.02, F, -54.67, 1.4);
  b.pot(-22.36, F, -49, 1.15);
  b.pot(-29.62, F, -49, 1.15);
  for (const x of [-27.4, -24.6]) pendant(b, [x, 2.89, -58.42], 'amber', 3.34, 11, 5);
  galley(b);
  // Small lit stations lead up and round the turn.
  for (const [x, y, z] of [[4.7, 1, -64.3], [9.3, 3.4, -64.3], [16.1, 6, -66.4], [10, 8.3, -67.92], [4.5, 11.1, -67.92]]) {
    b.box('metal', [x - .33, x + .33], [F + y + 3.56, F + y + 3.66], [z - 1.49, z + 1.49]);
    pendant(b, [x, y + 3.12, z], 'cool', .44);
  }
}
