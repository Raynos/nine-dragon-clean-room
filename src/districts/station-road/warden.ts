// Tsang in his hall under the road. The open stair goes down from its southern end, so whoever comes from the station walks round its rail first.
import type { Warden } from '../../zone/wardens';

const at = (x: number, y: number, z: number) => ({ x, y: y + 0.05, z }), ROAD = 250.12, HALL = 243.8;
const DOWN = [at(194.5, ROAD, 34.5), at(189.7, HALL, 23.2), at(189, HALL, 21.6), at(187.2, HALL, 22.9), at(185.5, HALL + 0.3, 26.2)];
export const warden: Warden = { id: 'tsang', name: 'Tsang', levels: [3, 3], ways: [[at(144, ROAD, -44), at(157, ROAD, -22), at(171, ROAD, -2), at(180.2, ROAD, 14.6), at(186, ROAD, 31), at(192, ROAD, 36.4), ...DOWN], [at(195, ROAD, 57), at(195, ROAD, 44), ...DOWN]] };
