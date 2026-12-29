// Sills are world positions on the existing street. The wall and the
// matching cut use the same width, depth and measured wall normal.
import { block } from '../../zone/rooms/street/block';

export const street = block('ash-rooms', 'engine-row', 23, 'Engine Row', [19, 20], [
  ['boiler', 'route', 'court', 'last-roof', [-208.08538, 400.2, -143.37778, -90], 3.2, 3.1],
  ['railhead', 'route', 'court', 'last-roof', [-203.06846, 400.2, -146.66667, -90], 3.2, 3.1],
  ['slag', 'route', 'court', 'last-roof', [-203.06846, 400.2, -140.08889, -90], 3.2, 3.1],
  ['scuttle', 'route', 'court', 'last-roof', [-196.37923, 400.2, -140.08889, -90], 3.2, 3.1],
  ['chain-sling', 'home', 'cut', 'wheel-makers', [-211.25543, 405.10001, -116.50492, 89.627], 4.4, 4],
  ['spill', 'home', 'cut', 'wheel-makers', [-211.57294, 405.10001, -110.00688, 89.312], 4.4, 4],
  ['worn-key', 'home', 'cut', 'wheel-makers', [-212.07113, 405.10001, -105.51041, 88.956], 3.2, 3.1],
  ['night-shift', 'teahouse', 'left', 'last-roof', [-187.92, 400.20001, -148.15, -180], 3.2, 3.1],
  ['grease', 'repair', 'rim', 'last-stair', [-217.159, 416.667, -162, -90], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
