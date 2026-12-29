// Sills are world positions on the existing street. The wall and the
// matching cut use the same width, depth and measured wall normal.
import { block } from '../../zone/rooms/street/block';

export const street = block('pressure-hall', 'the-well', 7, 'The Well', [4, 6], [
  ['turbine', 'fight', 'cut', 'the-well', [-3.08121, 100, -42.32455, 5.625], 6.4, 5.6],
  ['shutoff', 'fight', 'cut', 'the-well', [-3.08124, 140, -42.32488, 5.625], 6.4, 5.6],
  ['handle', 'fight', 'cut', 'the-well', [6.04211, 120, -42.42756, -5.625], 6.4, 5.6],
  ['intake', 'fight', 'cut', 'the-well', [6.04208, 140, -42.42723, -5.625], 6.4, 5.6],
  ['seam', 'home', 'cut', 'the-well', [48.32521, 120, -1.08128, -84.375], 4.4, 4],
  ['cistern', 'home', 'cut', 'the-well', [40.15467, 120, 7.61383, -95.63], 4.4, 4],
  ['pipework', 'home', 'cut', 'the-well', [40.10585, 140, 8.10901, -95.63], 4.4, 4],
  ['rust-green', 'home', 'rim', 'the-well', [56, 140, -3.82, 0], 4.4, 4],
  ['meter', 'secret', 'cut', 'the-well', [-44.57388, 120, 6.55652, 95.625], 3.2, 3.1],
  ['floodmark', 'secret', 'cut', 'the-well', [4.55646, 100, -42.57322, -5.625], 3.2, 3.1],
  ['whistle', 'secret', 'cut', 'the-well', [16.72176, 140, -40.23103, -16.875], 3.2, 3.1],
  ['porter', 'secret', 'cut', 'the-well', [31.04842, 140, -21.45007, -50.625], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
