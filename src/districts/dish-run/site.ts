// Sills are world positions on the existing street. The wall and the
// matching cut use the same width, depth and measured wall normal.
import { block } from '../../zone/rooms/street/block';

export const street = block('dish-run', 'night-market', 14, 'Night Market', [1, 3], [
  ['chopsticks', 'route', 'through', 'under-market', [-16.9, 178.02, 108, -90], 3.2, 5.38],
  ['funnel', 'route', 'through', 'under-market', [-6.9, 178.02, 99, -90], 3.2, 5.38],
  ['basket-chain', 'route', 'through', 'under-market', [3.1, 178.02, 99.5, -90], 3.2, 5.38],
  ['western-ice', 'route', 'through', 'under-market', [13.1, 178, 99.5, -90], 3.2, 5.38],
  ['geese', 'route', 'through', 'under-market', [13.1, 178, 108, -90], 3.2, 5.38],
  ['delivery', 'route', 'through', 'under-market', [13.1, 178, 118, -90], 3.2, 5.38],
  ['green-scale', 'fight', 'cut', 'under-market', [11.6, 184, 87, 90], 6.4, 5.6],
  ['thumbprint', 'fight', 'cut', 'night-market', [11.6, 166, 87, 90], 6.4, 5.6],
  ['apron', 'home', 'cut', 'under-market', [-14.5, 178.02, 101.9, 0], 4.4, 4],
]);
export const { card, rooms, work } = street;
