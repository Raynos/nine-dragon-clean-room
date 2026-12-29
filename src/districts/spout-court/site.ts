// Sills are world positions on the existing street. The wall and the
// matching cut use the same width, depth and measured wall normal.
import { block } from '../../zone/rooms/street/block';

export const street = block('spout-court', 'the-well', 7, 'The Well', [4, 6], [
  ['pinwheel', 'fight', 'cut', 'the-well', [15.34815, 140, 48.64771, -163.125], 6.4, 5.6],
  ['downpour', 'fight', 'cut', 'the-well', [-11.80602, 140, 48.50881, 163.125], 6.4, 5.6],
  ['rinse', 'fight', 'cut', 'the-well', [-27.72729, 140, 39.88621, 140.625], 6.4, 5.6],
  ['leak', 'home', 'cut', 'the-well', [16.26401, 100, 48.37032, -163.125], 4.4, 4],
  ['violet', 'home', 'cut', 'the-well', [6.58601, 100, 50.37332, -174.375], 4.4, 4],
  ['hook', 'home', 'cut', 'the-well', [6.58605, 140, 50.37365, -174.375], 4.4, 4],
  ['low-tide', 'home', 'cut', 'the-well', [-19.4631, 140, 45.36641, 151.875], 4.4, 4],
  ['horn', 'home', 'cut', 'the-well', [-34.53444, 100, 32.9386, 129.375], 4.4, 4],
  ['drain', 'noodles', 'cut', 'the-well', [32.43166, 100, 27.76459, -129.375], 3.2, 3.1],
  ['willow', 'barber', 'cut', 'the-well', [32.43166, 120, 27.76459, -129.375], 3.2, 3.1],
  ['sisal', 'grocer', 'cut', 'the-well', [31.04842, 140, 29.45007, -129.375], 3.2, 3.1],
  ['ewer', 'repair', 'cut', 'the-well', [31.7277, 120, 39.88671, -140.625], 3.2, 3.1],
  ['ferry', 'teahouse', 'cut', 'the-well', [14.33249, 120, 40.59608, -163.125], 3.2, 3.1],
  ['float', 'fish', 'cut', 'the-well', [-4.61561, 140, 50.17376, 174.375], 3.2, 3.1],
  ['market', 'herbs', 'cut', 'the-well', [-10.33249, 100, 40.59608, 163.125], 3.2, 3.1],
  ['jars', 'shrine', 'cut', 'the-well', [-23.45007, 100, 33.04842, 140.625], 3.2, 3.1],
  ['taps', 'secret', 'cut', 'the-well', [-43.14869, 120, 15.69678, 106.875], 3.2, 3.1],
  ['first-draw', 'secret', 'cut', 'the-well', [-2.6042, 120, 42.05704, 174.37], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
