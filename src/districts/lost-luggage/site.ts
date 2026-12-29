import { block } from '../../zone/rooms/street/block';

export const street = block('lost-luggage', 'station-road', 24, 'Station Road', [1, 3], [
  ['claim', 'route', 'court', 'station-road-south', [224.4855, 250.22, 118.40576, 102.65131], 3.2, 3.1],
  ['recut', 'route', 'court', 'station-road-south', [221.82491, 250.22, 113.74861, 102.65131], 3.2, 3.1],
  ['thread', 'home', 'court', 'station-road-south', [213.00744, 250.22, 87.21219, -74.785], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
