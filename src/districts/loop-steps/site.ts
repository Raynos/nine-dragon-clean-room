import { block } from '../../zone/rooms/street/block';

export const street = block('loop-steps', 'station-road', 24, 'Station Road', [1, 3], [
  ['battery', 'repair', 'cut', 'stair-to-red-door', [125.66045, 192.05, -40.96252, -41.43], 3.2, 3.1],
  ['larder', 'grocer', 'cut', 'stair-to-red-door', [125.66045, 230.67, -40.96252, -41.43], 3.2, 3.1],
]);
export const { card, rooms, work } = street;
