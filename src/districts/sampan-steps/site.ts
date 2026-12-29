import { block } from '../../zone/rooms/street/block';

export const street = block('sampan-steps', 'riverside', 10, 'Riverside', [7, 9], [
  ['chain-ferry', 'route', 'through', 'low-road-east', [-0.935, 64, 84, -90], 3.2, 3.45],
  ['lockmouth', 'route', 'through', 'riverside', [-21.591, 64, 113.5, -90], 3.2, 4.762],
  ['double-oar', 'route', 'through', 'riverside', [-10.9505, 64, 114, -90], 3.2, 3.481],
  ['shoal', 'route', 'through', 'riverside', [-0.9505, 64, 104, -90], 3.2, 3.481],
  ['kickboard', 'fight', 'cut', 'low-road', [-27.925, 64, 60.32974, -81], 6.4, 5.6],
  ['tow-knot', 'fight', 'cut', 'low-road', [-4.9605, 64.02, 66.5, -90], 6.4, 5.6],
  ['chessboard', 'home', 'cut', 'low-road', [8.82831, 64, 64.86881, -81], 4.4, 4],
  ['drying-shelf', 'secret', 'cut', 'low-road', [17.85277, 64.02, 52.51464, 16.875], 3.2, 3.1],
  ['raft', 'secret', 'cut', 'low-road', [-14.7685, 64.02, 52.23685, -16.875], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
