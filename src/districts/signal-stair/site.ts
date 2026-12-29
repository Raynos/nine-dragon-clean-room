import { block } from '../../zone/rooms/street/block';

export const street = block('signal-stair', 'station-road', 24, 'Station Road', [1, 3], [
  ['night-call', 'home', 'cut', 'station-road-north', [112.49423, 250.22, -116.10097, 0.55], 4.4, 4],
  ['brackets', 'hardware', 'cut', 'station-road-north', [116.99382, 250.22, -116.14416, 0.55], 3.2, 3.1],
  ['shade', 'herbs', 'cut', 'station-road-north', [115.88223, 250.22, -101.33871, -81.72], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
