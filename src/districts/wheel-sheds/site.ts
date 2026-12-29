// Sills are world positions on the existing street. The wall and the
// matching cut use the same width, depth and measured wall normal.
import { block } from '../../zone/rooms/street/block';

export const street = block('wheel-sheds', 'engine-row', 23, 'Engine Row', [19, 20], [
  ['pawl', 'fight', 'cut', 'engine-row-last', [-197.53422, 400, -198.51107, 3.831], 6.4, 5.6],
  ['crank', 'fight', 'cut', 'engine-row', [-220.62745, 400, -213.24335, 9.729], 6.4, 5.6],
  ['flywheel', 'fight', 'cut', 'engine-row', [-218.42333, 400, -209.69689, -174.547], 6.4, 5.6],
  ['ratchet', 'fight', 'cut', 'engine-row', [-207.09851, 400, -222.14714, -80.73], 6.4, 5.6],
  ['spring', 'fight', 'cut', 'engine-row', [-202.06396, 400, -212.89187, 9.27], 6.4, 5.6],
  ['hubs', 'home', 'cut', 'engine-row', [-218.03651, 400.07001, -197.21015, 2.943], 4.4, 4],
  ['coalman', 'home', 'rim', 'engine-row', [-166.92647, 400, -175.58784, -175.391], 4.4, 4],
  ['breakfast', 'home', 'cut', 'last-stair', [-180.05527, 396.88, -186.18557, 4.609], 3.2, 3.1],
  ['clamps', 'home', 'cut', 'last-stair', [-179.90169, 396.88, -180.78053, -175.391], 3.2, 3.1],
  ['forge', 'barber', 'cut', 'last-stair', [-202.86207, 400.07001, -187.86186, -173.09], 3.2, 3.1],
  ['lathe', 'hardware', 'cut', 'engine-row', [-212.23025, 400, -241.66333, -78.02], 3.2, 3.1],
  ['round-pot', 'noodles', 'cut', 'engine-row', [-212.9257, 400, -210.2217, -174.547], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
