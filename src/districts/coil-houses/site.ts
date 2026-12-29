// Sills are world positions on the existing street. The wall and the
// matching cut use the same width, depth and measured wall normal.
import { block } from '../../zone/rooms/street/block';

export const street = block('coil-houses', 'hum-street', 6, 'Hum Street', [4, 6], [
  ['small-hours', 'fight', 'rim', 'hum-street', [63, 148, -135.686, 0], 6.4, 5.6],
  ['reed', 'home', 'cut', 'hum-street', [-3.56141, 141.28999, -166.96645, 7.5], 4.4, 4],
  ['straightedge', 'home', 'cut', 'hum-street', [65.26209, 124, -107.03887, -87.08], 4.4, 4],
  ['two-wheels', 'home', 'cut', 'hum-street', [-22.06158, 133.63, -124.06908, 127.5], 3.2, 3.1],
  ['fan', 'repair', 'cut', 'hum-street', [2.57845, 142.25, -167.09586, -7.5], 3.2, 3.1],
  ['sash', 'tailor', 'cut', 'hum-street', [11.13595, 143.21001, -164.82822, -22.5], 3.2, 3.1],
  ['ferrule', 'hardware', 'rim', 'hum-street', [16.56369, 125, -139.55744, 82.5], 3.2, 3.1],
  ['stall', 'teahouse', 'rim', 'hum-street', [16.56369, 148, -139.55744, 82.5], 3.2, 3.1],
  ['radio', 'grocer', 'rim', 'hum-street', [3.94763, 129.792, -123.89776, 7.5], 3.2, 3.1],
  ['tapping', 'secret', 'rim', 'hum-street', [3.94763, 152.792, -123.89776, 7.5], 3.2, 3.1],
  ['record', 'secret', 'rim', 'hum-street', [-16.11076, 135.542, -136.11707, -82.5], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
