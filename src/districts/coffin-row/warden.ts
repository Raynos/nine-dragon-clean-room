// Chow in her hall in the rock, behind a doorway of the upper road: along that road from the north, past the travel stop, or from the south, past the climb. (Whoever stands on the lower road
// gets up to it by the climb or by the flights at its ends, and the mark is on the upper one all the while.)
import type { Warden } from '../../zone/wardens';
import { DESK, DOOR, on, UPPER } from './where';

const road = (...all: readonly number[]) => all.map((z) => on('high', z, 0.95, 0.05)), Y = UPPER + 0.05;
const IN = [{ x: DOOR.x + 2.4, y: Y, z: DOOR.z }, { x: -90.4, y: Y, z: DOOR.z }, { ...DESK, y: Y }];
export const warden: Warden = { id: 'chow', name: 'Chow', levels: [8, 10], ways: [[...road(-121, -114, -107, -104), ...IN], [...road(-52, -62, -72, -82, -91, -99), ...IN]] };
