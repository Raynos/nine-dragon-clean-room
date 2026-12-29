// Sills are world positions on the existing street. The wall and the
// matching cut use the same width, depth and measured wall normal.
import { block } from '../../zone/rooms/street/block';

export const street = block('fire-roofs', 'engine-row', 23, 'Engine Row', [19, 20], [
  ['workmen', 'route', 'court', 'last-roof', [-207.9925, 461.5, -138.937, -90], 3.2, 3.1],
  ['clinker', 'route', 'court', 'last-roof', [-194.6095, 461.5, -147.662, -90], 3.2, 3.1],
  ['ashes', 'route', 'court', 'last-roof', [-199.18, 461.5, -147.674, -180], 3.2, 3.1],
  ['stoke', 'route', 'court', 'last-roof', [-194.6095, 461.5, -142.427, -90], 3.2, 3.1],
  ['smudge', 'route', 'court', 'last-roof', [-199.18, 461.5, -140.77, -180], 3.2, 3.1],
  ['bellow', 'fight', 'rim', 'last-roof', [-208.13, 446.5, -147.5, -90], 6.4, 5.6],
  ['winding', 'fight', 'rim', 'last-roof', [-190.87, 446.5, -147, 90], 6.4, 5.6],
  ['gust', 'home', 'rim', 'last-roof', [-208.13, 446.5, -141.5, -90], 4.4, 4],
  ['whistle', 'home', 'rim', 'last-roof', [-190.87, 446.5, -141, 90], 4.4, 4],
  ['graphite', 'hardware', 'back', 'last-roof', [-193, 461.5, -138.72, -180], 3.2, 3.1],
  ['hot-bread', 'grocer', 'rim', 'last-stair', [-218.492, 438.889, -162, -90], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
