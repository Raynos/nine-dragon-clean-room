// The first street runs east through a red frame. The tea balcony and the
// noodle-house opening share the north wall. South is a drop under the train.
import { noodleHouse } from './noodle-house';
import type { Build } from '../build';
import { SQUARE_Y as F, world } from '../../ground/atlas';
import { X, Z, awning, flats, gate, line, piece, pipes, shop, sign, stall, supper, tree } from './streets';

function arrival(b: Build) {
  gate(b, Z(-51.05, 1), -28.5, 0, 5.62, 9.8, 'dragon-gate');
  for (const z of [-35.38, -21.62]) {
    b.mark({ kind: 'stone-dragon', at: world([-49.25, 0, z]), yaw: Math.PI / 2, size: [1.15, 2, 1.15] }, () =>
      b.drum('slab', -49.25, [F, F + 1.12], z, .53));
  }
  // The bulletin wall is visible from Mei's side of the road.
  piece(b, 'bounty-wall', world([-51.58, 0, -37.68]), Math.PI / 2, [4, 2.5, .35]);
  tree(b, -50.57, 0, -40.65, 5);
  flats(b, Z(-52.37, 1), [-42, -33.1], 4.9, ['BCw', 'wPw', 'SwC', 'CwB', 'wPw', 'BTw'], 108);
  flats(b, Z(-52.54, 1), [-23.9, -20.1], 4.7, ['w', 'B', 'S', 'P', 'w', 'C'], 109);
  flats(b, Z(-52.92, 1), [-42, -22], 26.2, ['wCwSwB', 'PwtXwL', 'wSwPBw', 'BwCXwP', 'BBwwCC'], 110);
  // Above the road's opening a wall of flats straddles the two older slabs.
  flats(b, Z(-53, 1), [-33, -24], 10, ['BPC', 'CCw', 'SwB', 'BPw'], 102);
  line(b, [-51.5, 9, -33], [-30, 9, -42], 7);
  line(b, [-50.9, 14, -24], [-30, 14, -42], 1.6, false);
  line(b, [-51, 18, -25], [-16, 18, -42], 2.3, false);
  pipes(b, Z(-51.9, 1), -42, -33.2, 0);
  sign(b, Z(-51.9, 1), -39.15, 3.4, 'kowloon-red', 5);
}
function teaGallery(b: Build) {
  // Shop shells are under the inhabited balcony. The kitchen route passes
  // immediately behind them and is continuous all the way through the table.
  for (const [x, i] of [[-47.8, 0], [-41.7, 1], [-35.6, 2]]) stall(b, X(-41.93, 1), x, 0, i, 5.85);
  sign(b, X(-41.84, 1), -31.1, 2.25, 'wonton', 2.1);
  sign(b, X(-41.79, 1), -21.65, 2.34, 'restaurant', 2);
  gate(b, X(-41.78, 1), -26, 0, 3.51, 7.25, 'south-gate', 'metal');
  // A strip of steam on the ceiling leads through a darker entrance.
  b.box('wood', [-29, -23], [F + 4.14, F + 4.43], [-48, -42.3]);
  for (let z = -43; z > -48; z -= 1.1) {
    b.box('red', [-29, -23], [F + 3.99, F + 4.16], [z - .09, z + .09]);
    b.box('tube', [-27.4, -24.6], [F + 3.83, F + 3.92], [z - .06, z + .06], { soft: true });
  }
  for (const x of [-49.8, -43.6, -37.4, -31.2, -22.7]) {
    b.box('red', [x - .19, x + .19], [F, F + 5.08], [-42, -41.6]);
    b.box('metal', [x - .25, x + .25], [F, F + .6], [-42, -41.55]);
  }
  const arcade = X(-47.8, 1);
  sign(b, X(-42.15, 1), -36.3, 6.43, 'teahouse-neon', 4.2, .42);
  sign(b, X(-42.2, 1), -14, 6.64, 'kowloon-cyan', 3.3);
  for (let i = 0; i < 3; i++) {
    const x = -46 + i * 7.8;
    awning(b, arcade, x, 8.62, 7.5, i + 1, 3.8);
    const [p, q, r] = world([x, 5, -46.75]);
    b.mark({ kind: 'bench', at: [p, q, r], yaw: 0, size: [2.1, .5, .46] }, () =>
      b.box('wood', [x - 1.05, x + 1.05], [F + 5, F + 5.48], [-46.96, -46.53]));
    b.pot(x - 2.5, F + 5, -42.88, .96);
  }
  line(b, [-49, 8.2, -42.22], [-21.5, 8.2, -42.22], 10);
  for (const x of [-48.65, -41.5, -34.3, -27.1, -19.8, -11.4, -3.8]) {
    b.drum('red', x, [F + 5, F + 9.35], -42.23, .12);
    b.drum('metal', x, [F + 5, F + 5.42], -42.23, .18);
  }
  for (const y of [8.77, 9.06, 9.25]) b.box('wood', [-50, -2], [F + y, F + y + .16], [-42.56, -42]);
  b.box('slab', [-50, -2], [F + 9.4, F + 9.85], [-47.93, -41.76]);
  flats(b, X(-44.72, 1), [-50, -27], 9.85, ['BwXwBCw', 'wBwPwCw', 'SwBwSwB', 'BwPwBXw', 'CwXwCwP', 'TwTDTwS'], 310);
  flats(b, X(-43, 1), [-27, -3], 9.85, ['wBwCwBw', 'wCBCPwL', 'BwPtWwB', 'SwBLwCw', 'wBBwwPP', 'wTBDTTw'], 311);
  flats(b, X(-46, 1), [-50, -3], 31.15, ['wXwLBwSwXCwPw', 'wBwCwCBwwCSwP', 'wPwSwPCwCwSwC', 'wCwPwCwLwPPBw'], 312, 3.45);
  pipes(b, X(-42.17, 1), -48, -22, 9.52, 3.25);
  pipes(b, X(-41.72, 1), -23, -3, 9.42, 3);
  line(b, [-48, 18.2, -42.1], [-6, 18.2, -42.4], 1.1, false);
  // Visible landings for players who would rather vault up to the gallery.
  // Keep the eastern landing beyond the metal lintel at x=-21.57.
  for (const [id,x] of [[-42,-42],[-32,-32],[-22,-21]]) {
    const hook = 'gallery-' + id, at = world([x, 6.18, -41.8]);
    b.hook(hook, at, world([x, 5, -44.12]));
    b.mark({kind:'gallery-eye', id:hook, at, yaw:0}, () =>
      b.drum('gold', x, [F + 5.91, F + 6.18], -42.09, .135, { soft: true }));
  }
}
function shrine(b: Build) {
  // A temple over the main stair, with an occupied court on its roof.
  // The temple faces the approaching courier across the paving.
  b.mark({ kind: 'temple', at: world([.48, .51, -29.25]), yaw: -Math.PI / 2, size: [8.4, 5.46, 10] }, () =>
    b.box('red', [-1.95, 5.4], [F, F + 5.72], [-33.94, -25.12]));
  b.box('dark', [1, 1.8], [F, F + 6], [-42, -20]);
  for (const z of [-32.37, -26.15]) piece(b, 'street-lamp', world([-2.27, 3.34, z]), 0, [14, 5, .54], 'amber');
  flats(b, Z(-1.96, -1), [-41.8, -34], .1, ['wP', 'wB'], 350, 2.67);
  flats(b, Z(-1.95, -1), [-25.2, -20.2], .1, ['B', 'D'], 351, 2.67);
  // Steps of red lacquered stone stop short of the paths on either side.
  for (let i = 0; i < 3; i++) b.box('red', [-6.4 + i * .42, -2.01], [F, F + .17 * (i + 1)], [-33 + i * .22, -25.5 - i * .22]);
  for (const z of [-34.38, -24.2]) {
    b.drum('slab', -5.7, [F, F + .58], z, .48);
    b.drum('red', -5.7, [F + .58, F + 5.5], z, .25);
    b.drum('gold', -5.7, [F + 4.7, F + 4.93], z, .29, { soft: true });
  }
  sign(b, Z(-5.73, -1), -34.4, 1.62, 'couplet-a', 3);
  sign(b, Z(-5.73, -1), -24.22, 1.62, 'couplet-b', 3);
  gate(b, Z(-.68, -1), -15, 0, 4.42, 10, 'south-gate', 'slab');
  tree(b, -9.45, 0, -35.69, 5.6);
  tree(b, -8.91, 0, -22.5, 5.2);
  flats(b, Z(9.96, -1), [-39, -20], 12, ['wCLwBC', 'wCPBwP', 'PwSwBt', 'wCBCBw', 'BXwPwC', 'BwPwLC', 'TTwBtB'], 353, 3.8);
  pipes(b, Z(9.86, -1), -38.8, -20.3, 6, 4);
  line(b, [9.4, 11, -38.2], [9.4, 11, -20.8], 7);
  sign(b, Z(9.32, -1), -37, 8.3, 'incense', 3.15);
  tree(b, 8, 6, -22, 5.1);
  for (const [x, z] of [[-40, -32], [-38, -20.4], [-45, -19.9], [-14.8, -19.4]]) supper(b, x, 0, z);
  // The east turn drops into a second shopping street.
  flats(b, X(-21, 1), [1, 14], 13, ['BPwC', 'LBwP', 'wCwS', 'wBBP'], 356);
  flats(b, X(-20.2, 1), [34, 42], 4, ['BC', 'wP', 'Sw', 'TB'], 357);
  stall(b, X(-19.8, 1), 6, 0, 3);
  pipes(b, X(-19.86, 1), 1, 13.5, 0, 4);
  sign(b, X(-19.76, 1), 12.92, 2.42, 'goldsmith');
  // Two-character blade and its projecting frame, just before the turn.
  b.screen([12.815, 13.025], [F + 2.36, F + 5.58], [-19.76, -17.59]);
  line(b, [18, 5.3, -10.12], [18, 5.3, -20.7], 4);
  gate(b, X(-10.3, -1), 13, 0, 5.46, 8.2, 'train-gate', 'metal');
  for (const [x, kind] of [[22, 'radio'], [29.2, 'tea'], [36.4, 'produce']] as const) shop(b, X(-13.68, -1), x, 0, 7.04, kind);
  // Signal clock, repaired one hand at a time.
  b.mark({ kind: 'clock', at: world([24, 0, -34.23]), yaw: 0, size: [2.7, 12, 2.7] }, () =>
    b.box('metal', [22.7, 25.3], [F, F + 10.2], [-35.55, -32.9]));
  flats(b, X(-37.91, 1), [14, 34], 0, ['BCwBLw', 'wPwPwB', 'CwSwwP', 'DCwTBT'], 353);
  sign(b, X(-37.65, 1), 17.5, 2, 'watch', 3.1);
}

export function square(b: Build) {
  arrival(b);
  teaGallery(b);
  shrine(b);
  noodleHouse(b);
}
