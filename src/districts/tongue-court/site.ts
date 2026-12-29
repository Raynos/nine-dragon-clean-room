// Sills are world positions on the existing street. The wall and the
// matching cut use the same width, depth and measured wall normal.
import { block } from '../../zone/rooms/street/block';

export const street = block('tongue-court', 'dragon-gate', 1, 'Dragon Gate Square', [1, 3], [
  ['cotton', 'fight', 'cut', 'shutter-street', [-5.8, 250.10001, 193.5, 90], 6.4, 5.6],
  ['oilcloth', 'fight', 'cut', 'shutter-street', [-5.8, 250.10001, 203, 90], 6.4, 5.6],
  ['bamboo', 'fight', 'cut', 'shutter-street', [7.8, 250.10001, 203, -90], 6.4, 5.6],
  ['cobbler', 'fight', 'cut', 'shutter-street', [7.8, 250.10001, 212.5, -90], 6.4, 5.6],
  ['rattan', 'fight', 'cut', 'shutter-street', [-5.8, 250.10001, 222, 90], 6.4, 5.6],
  ['amber', 'fight', 'cut', 'shutter-street', [7.8, 250.10001, 222, -90], 6.4, 5.6],
  ['drums', 'fight', 'cut', 'shutter-street', [-5.8, 250.10001, 241.5, 90], 6.4, 5.6],
  ['courier', 'home', 'cut', 'radio-lane', [11, 250.10001, 246.8, 0], 4.4, 4],
  ['silk-purse', 'home', 'cut', 'shutter-street', [7.8, 250.10001, 177, -90], 4.4, 4],
  ['joss-shop', 'home', 'cut', 'shutter-street', [-5.8, 250.10001, 183, 90], 4.4, 4],
  ['jacket', 'home', 'cut', 'shutter-street', [-5.8, 250.10001, 234, 90], 4.4, 4],
  ['stockpot', 'home', 'cut', 'shutter-street', [7.8, 250.10001, 196, -90], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
