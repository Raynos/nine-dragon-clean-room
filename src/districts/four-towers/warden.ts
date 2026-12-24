// Yeung in the long gallery of the garden tower: from the road over the steps into its lift, up by the handle, and past the hall table. Along the road one comes from the south, by the house
// with the round window, or from the north.
import type { Warden } from '../../zone/wardens';
import { ROOM, YEUNG } from './gallery';
import { Y } from './plan';

const road = (...all: readonly (readonly [x: number, z: number])[]) => all.map(([x, z]) => ({ x, y: Y + 0.05, z })), up = (x: number, z: number) => ({ x, y: ROOM.y + 0.05, z });
const IN = [{ x: 133, y: Y + 0.05, z: -146.4 }, { x: 139.35, y: Y + 0.65, z: -146.4 }, up(139.35, -146.4), up(142, -151.9), YEUNG.mark.at];
export const warden: Warden = { id: 'yeung', name: 'Yeung', levels: [16, 18], ways: [[...road([131.8, -112], [131.2, -124], [131.4, -134], [132.6, -141.4]), ...IN], [...road([132.4, -165], [132.4, -155]), ...IN]] };
