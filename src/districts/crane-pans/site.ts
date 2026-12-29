import { block } from '../../zone/rooms/street/block';

export const street = block('crane-pans', 'foundry', 11, 'The Foundry', [10, 12], [
  ['pot-brake', 'route', 'through', 'pot-line', [-112.63468, 64.01, 154.17486, 22.5], 3.2, 3.22],
  ['hook-shoe', 'route', 'through', 'slag-road', [-108.06593, 64.01, 96.43431, -37.5], 3.2, 3.22],
  ['grate', 'noodles', 'cut', 'slag-road', [-91.3702, 65, 58.30631, -80.272], 3.2, 3.1],
  ['buckles', 'repair', 'cut', 'slag-road', [-90.29234, 65, 64.76816, -79.133], 3.2, 3.1],
  ['plum', 'cakes', 'cut', 'slag-road', [-88.88145, 65, 73.23876, -76.854], 3.2, 3.1],
  ['cool-tea', 'teahouse', 'cut', 'pot-line', [-94.87885, 64.01, 124.6476, -97.5], 3.2, 3.1],
  ['trim', 'barber', 'cut', 'pot-line', [-123.3524, 64.01, 153.12115, -172.5], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
